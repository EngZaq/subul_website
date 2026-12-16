create table public.wards (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(btrim(title)) between 2 and 120),
  description text not null check (char_length(btrim(description)) between 1 and 2000),
  ward_date date not null,
  video_url text not null check (video_url ~ '^https://[^[:space:]]+$'),
  published boolean not null default false
);

create unique index wards_one_published_per_day on public.wards (ward_date) where published;

create table public.ward_completions (
  ward_id text not null references public.wards(slug) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  university text check (
    university is null
    or (university = btrim(university) and char_length(university) between 2 and 80)
  ),
  completed_at timestamptz not null default now(),
  primary key (ward_id, user_id)
);

alter table public.wards enable row level security;
alter table public.ward_completions enable row level security;

revoke all on public.wards, public.ward_completions from anon, authenticated;

create policy wards_public_read on public.wards for select to anon
  using (published);
create policy wards_authenticated_read on public.wards for select to authenticated
  using (published or (select public.is_admin()));
create policy wards_admin_write on public.wards for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
grant select on public.wards to anon;
grant select, insert, update, delete on public.wards to authenticated;

create policy ward_completions_own_read on public.ward_completions for select to authenticated
  using (user_id = (select auth.uid()));
create policy ward_completions_own_insert on public.ward_completions for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.wards w
      where w.slug = ward_id
        and w.published
        and w.ward_date = (now() at time zone 'Asia/Amman')::date
    )
  );
grant select on public.ward_completions to authenticated;
grant insert (ward_id, user_id, university) on public.ward_completions to authenticated;

create or replace function public.ward_stats(p_slug text)
returns table (total bigint, universities jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  ward_day date;
begin
  select w.ward_date
    into ward_day
    from public.wards w
   where w.slug = p_slug
     and (w.published or (select public.is_admin()));

  if not found then
    return;
  end if;

  if ward_day >= (now() at time zone 'Asia/Amman')::date
     and not (select public.is_admin())
     and not exists (
       select 1
         from public.ward_completions c
        where c.ward_id = p_slug
          and c.user_id = (select auth.uid())
     )
  then
    return;
  end if;

  return query
    select (
             select count(*)::bigint
               from public.ward_completions c
              where c.ward_id = p_slug
           ),
           coalesce(
             jsonb_agg(
               jsonb_build_object('university', grouped.university, 'count', grouped.count)
               order by grouped.university
             ),
             '[]'::jsonb
           )
      from (
        select c.university, count(*)::bigint as count
          from public.ward_completions c
         where c.ward_id = p_slug
           and c.university is not null
         group by c.university
        having count(*) >= 10
      ) grouped;
end
$$;

revoke execute on function public.ward_stats(text) from public, anon, authenticated;
grant execute on function public.ward_stats(text) to anon, authenticated;
