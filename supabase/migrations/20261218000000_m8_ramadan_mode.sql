-- M8: owner-only Ramadan planning and last-ten-nights check-ins.
create table public.khatma_plans (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  current_page smallint not null default 0 check (current_page between 0 and 604),
  pages_per_day smallint not null check (pages_per_day between 1 and 604),
  target_date date not null,
  updated_at timestamptz not null default now()
);

create table public.last_ten_nights (
  user_id uuid not null references public.profiles(id) on delete cascade,
  night smallint not null check (night in (21, 23, 25, 27, 29)),
  checked boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, night)
);

alter table public.khatma_plans enable row level security;
alter table public.last_ten_nights enable row level security;

create policy khatma_plans_own on public.khatma_plans for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy last_ten_nights_own on public.last_ten_nights for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.khatma_plans, public.last_ten_nights to authenticated;
