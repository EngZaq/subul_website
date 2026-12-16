-- Harden the same-gender group race against small-cohort activity inference.
create or replace function public.group_race(p_week_start date)
returns table (group_id uuid, group_name text, kept_share integer, is_mine boolean)
language sql stable security definer set search_path = '' as $$
  select g.id,
         g.name,
         (100 * count(d.day)::numeric / nullif(count(distinct p.id) * 7, 0))::integer,
         g.id = public.my_group_id()
  from public.groups g
  join public.profiles p on p.group_id = g.id
  left join public.day_logs d
    on d.user_id = p.id
   and d.day >= p_week_start
   and d.day < p_week_start + 7
  where g.gender = (select me.gender from public.profiles me where me.id = (select auth.uid()))
    and p_week_start >= public.local_today((select auth.uid())) - 28
    and p_week_start <= public.local_today((select auth.uid()))
  group by g.id, g.name
  having count(distinct p.id) >= 30
  order by 3 desc nulls last
$$;
