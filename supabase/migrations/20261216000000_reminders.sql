-- M6: private web-push delivery state.
alter table public.push_subscriptions
  add column if not exists enabled boolean not null default true,
  add column if not exists last_sent_at timestamptz;

create table public.reminder_deliveries (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.push_subscriptions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('daily', 'quiet')),
  sent_at timestamptz not null default now()
);

alter table public.reminder_deliveries enable row level security;

-- This table is server-only: no authenticated or anon grants/policies.
revoke all on table public.reminder_deliveries from anon, authenticated;
