-- =====================================================================
-- Ramadan journey: initial schema
-- Rules that every table here follows (see CLAUDE.md, "Security"):
--   1. RLS is enabled on every table, with no exceptions.
--   2. The anon role gets nothing. Every policy is written for `authenticated`.
--   3. Mentors never read raw logs. They call mentor_group_summary().
--   4. SECURITY DEFINER functions set search_path = '' and qualify every name.
--   5. Roles and group membership are changed by admins only.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- Types ----------
create type public.gender as enum ('male', 'female');
create type public.app_role as enum ('participant', 'mentor', 'admin');
create type public.prayer as enum ('fajr', 'dhuhr', 'asr', 'maghrib', 'isha');
create type public.prayer_status as enum ('on_time', 'late', 'missed', 'jamaah', 'excused');
create type public.review_decision as enum ('up', 'stay', 'down');

-- ---------- Profiles ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 40),
  gender public.gender not null,
  role public.app_role not null default 'participant',
  group_id uuid,
  whatsapp text not null check (whatsapp ~ '^\+?[0-9]{8,15}$'),
  whatsapp_visible_to_mentor boolean not null default false,
  reminder_after public.prayer not null default 'isha',
  timezone text not null default 'Asia/Amman' check (char_length(timezone) <= 64),
  reward_text text check (reward_text is null or char_length(reward_text) <= 200),
  created_at timestamptz not null default now()
);

-- ---------- Groups ----------
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  gender public.gender not null,
  mentor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.profiles
  add constraint profiles_group_fk foreign key (group_id) references public.groups (id) on delete set null;

-- A mentor must lead a group of their own gender. Enforced on every write to groups.
create or replace function public.check_group_mentor_gender()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.mentor_id is not null and
     (select p.gender from public.profiles p where p.id = new.mentor_id) is distinct from new.gender then
    raise exception 'mentor gender must match group gender';
  end if;
  return new;
end $$;
create trigger groups_mentor_gender before insert or update on public.groups
  for each row execute function public.check_group_mentor_gender();

-- A participant can only join a group of their own gender.
create or replace function public.check_profile_group_gender()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.group_id is not null and
     (select g.gender from public.groups g where g.id = new.group_id) is distinct from new.gender then
    raise exception 'group gender must match participant gender';
  end if;
  return new;
end $$;
create trigger profiles_group_gender before insert or update on public.profiles
  for each row execute function public.check_profile_group_gender();

-- ---------- Habit catalog (admin-managed, approved by the sharia reviewer) ----------
create table public.habits (
  id text primary key check (id ~ '^[a-z_]{2,30}$'),
  name_ar text not null,
  sort smallint not null default 0,
  is_private boolean not null default false,  -- e.g. "a habit I am leaving": never summarised for mentors
  approved boolean not null default false
);

create table public.habit_levels (
  habit_id text not null references public.habits (id) on delete cascade,
  level smallint not null check (level between 0 and 3),  -- 0 = the daily minimum
  label_ar text not null,
  primary key (habit_id, level)
);

-- ---------- What each person is working on ----------
create table public.user_habits (
  user_id uuid not null references public.profiles (id) on delete cascade,
  habit_id text not null references public.habits (id),
  level smallint not null default 0 check (level between 0 and 3),
  active boolean not null default true,
  started_on date not null default current_date,
  primary key (user_id, habit_id)
);

-- Hard cap as a safety net. The monthly caps (3 / 5 / open) live in the app's rules.
create or replace function public.check_active_habit_cap()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.active and (select count(*) from public.user_habits u
                     where u.user_id = new.user_id and u.active and u.habit_id <> new.habit_id) >= 8 then
    raise exception 'too many active habits';
  end if;
  return new;
end $$;
create trigger user_habits_cap before insert or update on public.user_habits
  for each row execute function public.check_active_habit_cap();

-- ---------- Daily logs ----------
-- A person may write today and yesterday only (the app limits yesterday to before noon).
create or replace function public.local_today(p_user uuid)
returns date language sql stable set search_path = '' as $$
  select (now() at time zone coalesce((select p.timezone from public.profiles p where p.id = p_user), 'Asia/Amman'))::date
$$;

create table public.day_logs (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  hard_day boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table public.prayer_logs (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  prayer public.prayer not null,
  status public.prayer_status not null,
  primary key (user_id, day, prayer)
);

-- "excused" is for sisters only, "jamaah" for brothers only.
create or replace function public.check_prayer_status_gender()
returns trigger language plpgsql set search_path = '' as $$
declare g public.gender;
begin
  select p.gender into g from public.profiles p where p.id = new.user_id;
  if new.status = 'excused' and g <> 'female' then raise exception 'excused is for sisters only'; end if;
  if new.status = 'jamaah' and g <> 'male' then raise exception 'jamaah is for brothers only'; end if;
  return new;
end $$;
create trigger prayer_logs_gender before insert or update on public.prayer_logs
  for each row execute function public.check_prayer_status_gender();

create table public.habit_logs (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  habit_id text not null references public.habits (id),
  level_done smallint not null check (level_done between 0 and 3),
  primary key (user_id, day, habit_id)
);

-- Any prayer or habit log marks the day as logged, so mentors see activity without seeing details.
create or replace function public.touch_day_log()
returns trigger language plpgsql set search_path = '' as $$
begin
  insert into public.day_logs (user_id, day) values (new.user_id, new.day)
  on conflict (user_id, day) do update set updated_at = now();
  return new;
end $$;
create trigger prayer_logs_touch after insert or update on public.prayer_logs
  for each row execute function public.touch_day_log();
create trigger habit_logs_touch after insert or update on public.habit_logs
  for each row execute function public.touch_day_log();

-- Private notes and the "secret deed" box. Readable by their owner only.
create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  kind text not null default 'note' check (kind in ('note', 'reflection', 'secret_deed', 'letter_to_self')),
  body text not null check (char_length(body) between 1 and 4000)
);

create table public.weekly_reviews (
  user_id uuid not null references public.profiles (id) on delete cascade,
  week_start date not null,
  habit_id text not null references public.habits (id),
  days_at_level smallint not null check (days_at_level between 0 and 7),
  days_kept smallint not null check (days_kept between 0 and 7),
  decision public.review_decision not null,
  decided_at timestamptz not null default now(),
  primary key (user_id, week_start, habit_id)
);

-- ---------- Web push subscriptions (read by the reminder Edge Function with the service role) ----------
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);

-- ---------- Content (admin-written, reviewer-approved) ----------
create table public.daily_messages (
  day_index smallint primary key check (day_index between 1 and 120),
  body text not null check (char_length(body) <= 1200),
  source text,
  approved boolean not null default false
);

-- ---------- Collective goals ----------
create table public.collective_goals (
  id text primary key check (id ~ '^[a-z_]{2,30}$'),
  title_ar text not null,
  unit_ar text not null,
  target bigint not null check (target > 0),
  daily_cap integer not null check (daily_cap > 0),  -- stops one person inflating the counter
  active boolean not null default true
);

create table public.goal_contributions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  goal_id text not null references public.collective_goals (id) on delete cascade,
  day date not null,
  amount integer not null check (amount >= 0),
  primary key (user_id, goal_id, day)
);

create or replace function public.check_contribution_cap()
returns trigger language plpgsql set search_path = '' as $$
declare cap integer;
begin
  select g.daily_cap into cap from public.collective_goals g where g.id = new.goal_id and g.active;
  if cap is null then raise exception 'goal is not active'; end if;
  if new.amount > cap then raise exception 'amount above daily cap'; end if;
  return new;
end $$;
create trigger goal_contributions_cap before insert or update on public.goal_contributions
  for each row execute function public.check_contribution_cap();

-- ---------- Helper predicates (SECURITY DEFINER so policies can use them without recursion) ----------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
$$;

create or replace function public.my_group_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select p.group_id from public.profiles p where p.id = (select auth.uid())
$$;

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.habits enable row level security;
alter table public.habit_levels enable row level security;
alter table public.user_habits enable row level security;
alter table public.day_logs enable row level security;
alter table public.prayer_logs enable row level security;
alter table public.habit_logs enable row level security;
alter table public.journal_entries enable row level security;
alter table public.weekly_reviews enable row level security;
alter table public.daily_messages enable row level security;
alter table public.collective_goals enable row level security;
alter table public.goal_contributions enable row level security;
alter table public.push_subscriptions enable row level security;

-- Start from nothing, then grant exactly what each role needs.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, public;

-- profiles: a person reads and edits their own row. Only safe columns are editable.
create policy profiles_select_own on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy profiles_insert_own on public.profiles for insert to authenticated
  with check (id = (select auth.uid()) and role = 'participant' and group_id is null);
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_admin_update on public.profiles for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select on public.profiles to authenticated;
grant insert (id, display_name, gender, whatsapp, whatsapp_visible_to_mentor, reminder_after, timezone, reward_text)
  on public.profiles to authenticated;
grant update (display_name, whatsapp, whatsapp_visible_to_mentor, reminder_after, timezone, reward_text)
  on public.profiles to authenticated;
-- role and group_id are changed through admin_set_member(), never by a direct update.

-- groups: members see their own group; admins manage all.
create policy groups_select on public.groups for select to authenticated
  using (id = (select public.my_group_id()) or mentor_id = (select auth.uid()) or (select public.is_admin()));
create policy groups_admin_write on public.groups for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select, insert, update, delete on public.groups to authenticated;

-- habit catalog: everyone signed in reads approved habits; admins write.
create policy habits_select on public.habits for select to authenticated
  using (approved or (select public.is_admin()));
create policy habits_admin_write on public.habits for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy habit_levels_select on public.habit_levels for select to authenticated using (true);
create policy habit_levels_admin_write on public.habit_levels for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select, insert, update, delete on public.habits, public.habit_levels to authenticated;

-- personal tables: owner only, for every operation.
create policy user_habits_own on public.user_habits for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid())
              and exists (select 1 from public.habits h where h.id = habit_id and h.approved));
create policy journal_own on public.journal_entries for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy reviews_own on public.weekly_reviews for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.user_habits, public.journal_entries, public.weekly_reviews to authenticated;

-- logs: owner only, and writes limited to today and yesterday.
create policy day_logs_read on public.day_logs for select to authenticated using (user_id = (select auth.uid()));
create policy day_logs_write on public.day_logs for insert to authenticated
  with check (user_id = (select auth.uid()) and day between public.local_today(user_id) - 1 and public.local_today(user_id));
create policy day_logs_update on public.day_logs for update to authenticated
  using (user_id = (select auth.uid()) and day >= public.local_today(user_id) - 1)
  with check (user_id = (select auth.uid()) and day between public.local_today(user_id) - 1 and public.local_today(user_id));

create policy prayer_logs_read on public.prayer_logs for select to authenticated using (user_id = (select auth.uid()));
create policy prayer_logs_write on public.prayer_logs for insert to authenticated
  with check (user_id = (select auth.uid()) and day between public.local_today(user_id) - 1 and public.local_today(user_id));
create policy prayer_logs_update on public.prayer_logs for update to authenticated
  using (user_id = (select auth.uid()) and day >= public.local_today(user_id) - 1)
  with check (user_id = (select auth.uid()) and day between public.local_today(user_id) - 1 and public.local_today(user_id));
create policy prayer_logs_delete on public.prayer_logs for delete to authenticated
  using (user_id = (select auth.uid()) and day >= public.local_today(user_id) - 1);

create policy habit_logs_read on public.habit_logs for select to authenticated using (user_id = (select auth.uid()));
create policy habit_logs_write on public.habit_logs for insert to authenticated
  with check (user_id = (select auth.uid()) and day between public.local_today(user_id) - 1 and public.local_today(user_id));
create policy habit_logs_update on public.habit_logs for update to authenticated
  using (user_id = (select auth.uid()) and day >= public.local_today(user_id) - 1)
  with check (user_id = (select auth.uid()) and day between public.local_today(user_id) - 1 and public.local_today(user_id));
create policy habit_logs_delete on public.habit_logs for delete to authenticated
  using (user_id = (select auth.uid()) and day >= public.local_today(user_id) - 1);

grant select, insert, update on public.day_logs to authenticated;
grant select, insert, update, delete on public.prayer_logs, public.habit_logs to authenticated;

-- content: approved messages for everyone signed in; admins write.
create policy messages_select on public.daily_messages for select to authenticated
  using (approved or (select public.is_admin()));
create policy messages_admin_write on public.daily_messages for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select, insert, update, delete on public.daily_messages to authenticated;

-- collective goals: everyone reads goals; contributions are own-only, today only.
create policy goals_select on public.collective_goals for select to authenticated using (true);
create policy goals_admin_write on public.collective_goals for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy contributions_own_read on public.goal_contributions for select to authenticated
  using (user_id = (select auth.uid()));
create policy contributions_own_write on public.goal_contributions for insert to authenticated
  with check (user_id = (select auth.uid()) and day = public.local_today(user_id));
create policy contributions_own_update on public.goal_contributions for update to authenticated
  using (user_id = (select auth.uid()) and day = public.local_today(user_id))
  with check (user_id = (select auth.uid()) and day = public.local_today(user_id));
grant select, insert, update, delete on public.collective_goals to authenticated;
grant select, insert, update on public.goal_contributions to authenticated;
create policy push_own on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, delete on public.push_subscriptions to authenticated;

-- ---------- Functions the app calls ----------

-- Mentor view: a summary of their own group's members only. No prayer detail, no private habits.
create or replace function public.mentor_group_summary()
returns table (
  user_id uuid,
  display_name text,
  whatsapp text,
  last_log_day date,
  days_since_log integer,
  days_logged_last_14 integer,
  active_habits jsonb
)
language sql stable security definer set search_path = '' as $$
  select p.id,
         p.display_name,
         case when p.whatsapp_visible_to_mentor then p.whatsapp end,
         max(d.day),
         (public.local_today(p.id) - max(d.day))::integer,
         count(d.day) filter (where d.day > public.local_today(p.id) - 14)::integer,
         coalesce((select jsonb_agg(jsonb_build_object('habit', h.name_ar, 'level', uh.level) order by h.sort)
                   from public.user_habits uh join public.habits h on h.id = uh.habit_id
                   where uh.user_id = p.id and uh.active and not h.is_private), '[]'::jsonb)
  from public.groups g
  join public.profiles p on p.group_id = g.id and p.id <> g.mentor_id
  left join public.day_logs d on d.user_id = p.id
  where g.mentor_id = (select auth.uid())
  group by p.id, p.display_name, p.whatsapp, p.whatsapp_visible_to_mentor
  order by 5 desc nulls first
$$;

-- Admin: put a person in a group and/or change their role.
create or replace function public.admin_set_member(p_user uuid, p_group uuid, p_role public.app_role)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.profiles set group_id = p_group, role = p_role where id = p_user;
end $$;

-- "سبق المفرّدون": if I prayed Fajr on time, the share of that day's participants who did not.
-- Returns null when fewer than 30 people logged Fajr that day, so nobody can be singled out.
create or replace function public.fajr_ahead_share(p_day date)
returns integer language sql stable security definer set search_path = '' as $$
  with day_pop as (
    select count(*) as n from public.prayer_logs where day = p_day and prayer = 'fajr'
  ),
  me as (
    select status from public.prayer_logs
    where user_id = (select auth.uid()) and day = p_day and prayer = 'fajr'
  )
  select case
    when (select n from day_pop) < 30 then null
    when (select status from me) in ('on_time', 'jamaah') then
      (100 * (select count(*) from public.prayer_logs
              where day = p_day and prayer = 'fajr' and status not in ('on_time', 'jamaah'))
           / (select n from day_pop))::integer
    else null
  end
$$;

-- Collective goal total (everyone sees the sum, nobody sees who gave what).
create or replace function public.goal_total(p_goal text)
returns bigint language sql stable security definer set search_path = '' as $$
  select coalesce(sum(amount), 0)::bigint from public.goal_contributions where goal_id = p_goal
$$;

-- Group race: share of kept days per group this week, groups of the caller's gender only, no names of people.
create or replace function public.group_race(p_week_start date)
returns table (group_id uuid, group_name text, kept_share integer, is_mine boolean)
language sql stable security definer set search_path = '' as $$
  select g.id, g.name,
         (100 * count(d.day)::numeric / nullif(count(distinct p.id) * 7, 0))::integer,
         g.id = public.my_group_id()
  from public.groups g
  join public.profiles p on p.group_id = g.id
  left join public.day_logs d on d.user_id = p.id and d.day >= p_week_start and d.day < p_week_start + 7
  where g.gender = (select me.gender from public.profiles me where me.id = (select auth.uid()))
  group by g.id, g.name
  order by 3 desc nulls last
$$;

-- Delete my account and everything with it (profiles cascade to every personal table).
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.users where id = (select auth.uid());
end $$;

-- Supabase grants EXECUTE on new functions to anon by default. Take it back from everyone, then grant per function.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.mentor_group_summary(), public.admin_set_member(uuid, uuid, public.app_role),
  public.fajr_ahead_share(date), public.goal_total(text), public.group_race(date),
  public.delete_my_account(), public.is_admin(), public.my_group_id(), public.local_today(uuid)
  to authenticated;
