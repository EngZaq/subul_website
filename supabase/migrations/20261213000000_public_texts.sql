-- Short texts the app shows by key, including to signed-out visitors (the welcome page).
-- Written by admins, shown only once approved by the reviewer. Unapproved rows are invisible,
-- and the screen simply leaves that block out.
-- body_m / body_f: masculine and feminine forms; body_f is null when the text does not address the person.
create table public.public_texts (
  key text primary key check (key ~ '^[a-z_]{2,40}$'),
  body_m text not null check (char_length(body_m) <= 1200),
  body_f text check (char_length(body_f) <= 1200),
  source text check (char_length(source) <= 200),
  approved boolean not null default false
);
alter table public.public_texts enable row level security;

-- Visitors: approved rows only. (anon cannot execute is_admin(), so it gets its own policy.)
create policy public_texts_anon_select on public.public_texts for select to anon
  using (approved);
create policy public_texts_select on public.public_texts for select to authenticated
  using (approved or (select public.is_admin()));
create policy public_texts_admin_write on public.public_texts for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select on public.public_texts to anon;
grant select, insert, update, delete on public.public_texts to authenticated;
