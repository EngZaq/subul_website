-- Admin assignment must keep the mentor link and gender separation consistent.
create or replace function public.admin_set_member(p_user uuid, p_group uuid, p_role public.app_role)
returns void language plpgsql security definer set search_path = '' as $$
declare
  target_gender public.gender;
  group_gender public.gender;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;

  select p.gender into target_gender
  from public.profiles p
  where p.id = p_user;
  if target_gender is null then raise exception 'member not found'; end if;

  if p_role = 'mentor' or p_role = 'participant' then
    if p_group is null then raise exception 'group required'; end if;
    select g.gender into group_gender
    from public.groups g
    where g.id = p_group;
    if group_gender is null then raise exception 'group not found'; end if;
    if group_gender <> target_gender then raise exception 'gender mismatch'; end if;
  elsif p_role = 'admin' then
    p_group := null;
  else
    raise exception 'invalid role';
  end if;

  update public.groups set mentor_id = null
  where mentor_id = p_user;

  update public.profiles
  set group_id = p_group, role = p_role
  where id = p_user;

  if p_role = 'mentor' then
    update public.groups set mentor_id = p_user
    where id = p_group;
  end if;
end
$$;
