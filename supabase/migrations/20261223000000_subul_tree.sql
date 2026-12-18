create table public.tree_stages (
  stage smallint primary key check (stage between 1 and 12),
  threshold bigint not null check (threshold >= 0),
  name_ar text not null,
  unique (threshold)
);

insert into public.tree_stages (stage, threshold, name_ar) values
  (1, 0, 'بذرة'),
  (2, 50, 'ورقتين'),
  (3, 150, 'شتلة'),
  (4, 300, 'ساق'),
  (5, 500, 'أول غصن'),
  (6, 800, 'أغصان'),
  (7, 1200, 'أول زهرة'),
  (8, 1800, 'زهر'),
  (9, 2600, 'أول ثمرة'),
  (10, 3600, 'ثمر'),
  (11, 5000, 'شجرة بظل'),
  (12, 7000, 'فوانيس رمضان');

alter table public.tree_stages enable row level security;
revoke all on public.tree_stages from public, anon, authenticated;

create policy tree_stages_admin_insert on public.tree_stages for insert to authenticated
  with check ((select public.is_admin()));
create policy tree_stages_admin_update on public.tree_stages for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy tree_stages_admin_delete on public.tree_stages for delete to authenticated
  using ((select public.is_admin()));
grant insert, update, delete on public.tree_stages to authenticated;

create or replace function public.subul_tree()
returns table (
  stage smallint,
  name_ar text,
  progress numeric,
  near boolean,
  my_drops_today integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_today date;
  v_timezone text := 'Asia/Amman';
  v_in_ramadan boolean;
  v_total bigint;
  v_current public.tree_stages%rowtype;
  v_next_threshold bigint;
  v_progress numeric;
  v_my_drops_today integer := 0;
begin
  v_today := public.local_today(v_user_id);

  if v_user_id is not null then
    select p.timezone into v_timezone
    from public.profiles p
    where p.id = v_user_id;
    v_timezone := coalesce(v_timezone, 'Asia/Amman');
  end if;

  -- Keep these dates aligned with SEASON.ramadan and SEASON.shawwal in src/lib/journey.ts.
  v_in_ramadan := v_today >= date '2027-02-08' and v_today < date '2027-03-10';

  select
    (select count(*) from public.day_logs)
    + (select count(*) from public.ward_completions)
  into v_total;

  select s.* into v_current
  from public.tree_stages s
  where s.threshold <= v_total
    and (s.stage < 12 or v_in_ramadan)
  order by s.stage desc
  limit 1;

  if not found then
    raise exception 'Subul tree stages are not configured';
  end if;

  if v_current.stage = 12 then
    v_progress := 1;
  else
    select s.threshold into v_next_threshold
    from public.tree_stages s
    where s.stage = v_current.stage + 1;

    if v_next_threshold is null or v_next_threshold <= v_current.threshold then
      raise exception 'Subul tree stages are not configured';
    end if;

    v_progress := floor(
      least(
        1::numeric,
        greatest(
          0::numeric,
          (v_total - v_current.threshold)::numeric
            / (v_next_threshold - v_current.threshold)::numeric
        )
      ) * 20
    ) / 20;
  end if;

  if v_user_id is not null then
    select (
      (select count(*) from public.day_logs d where d.user_id = v_user_id and d.day = v_today)
      + (
        select count(*)
        from public.ward_completions w
        where w.user_id = v_user_id
          and (w.completed_at at time zone v_timezone)::date = v_today
      )
    )::integer
    into v_my_drops_today;
  end if;

  return query
  select v_current.stage, v_current.name_ar, v_progress, v_progress >= 0.8, v_my_drops_today;
end
$$;

create or replace function public.my_tree_contributed_last_7_days()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with caller as (
    select
      auth.uid() as user_id,
      public.local_today(auth.uid()) as today,
      coalesce(
        (select p.timezone from public.profiles p where p.id = auth.uid()),
        'Asia/Amman'
      ) as timezone
  )
  select case
    when c.user_id is null then false
    else
      exists (
        select 1
        from public.day_logs d
        where d.user_id = c.user_id
          and d.day between c.today - 6 and c.today
      )
      or exists (
        select 1
        from public.ward_completions w
        where w.user_id = c.user_id
          and w.completed_at >= ((c.today - 6)::timestamp at time zone c.timezone)
          and w.completed_at < ((c.today + 1)::timestamp at time zone c.timezone)
      )
  end
  from caller c
$$;

revoke execute on function public.subul_tree() from public, anon, authenticated;
revoke execute on function public.my_tree_contributed_last_7_days() from public, anon, authenticated;
grant execute on function public.subul_tree() to anon, authenticated;
grant execute on function public.my_tree_contributed_last_7_days() to anon, authenticated;
