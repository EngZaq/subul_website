-- Security tests for the schema. Every block must pass; any failure stops the script.
-- Run locally:  ./db-tests/run.sh
\set A  '''aaaaaaaa-0000-0000-0000-000000000001'''
\set B  '''bbbbbbbb-0000-0000-0000-000000000002'''
\set M  '''cccccccc-0000-0000-0000-000000000003'''
\set F  '''dddddddd-0000-0000-0000-000000000004'''
\set AD '''eeeeeeee-0000-0000-0000-000000000005'''
\set W  '''ffffffff-0000-0000-0000-000000000001'''

delete from public.ward_completions where ward_id = 'ward-local-preview';
insert into public.wards (slug, title, description, ward_date, video_url, published) values (
  'ward-local-preview', 'ورد تجريبي محلي', 'هذا مثال تجريبي محلي لاختبار الصفحة فقط.',
  (now() at time zone 'Asia/Amman')::date, 'https://example.com/ward-preview', true
)
on conflict (slug) do update set
  title = excluded.title,
  description = excluded.description,
  ward_date = excluded.ward_date,
  video_url = excluded.video_url,
  published = excluded.published;
insert into auth.users (id) values (:A), (:B), (:M), (:F), (:AD), (:W);
insert into auth.users (id)
select ('a0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid
from generate_series(1, 11) as i;

create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', u::text, false);
  execute 'set role authenticated';
end $$;

create or replace function pg_temp.expect_fail(sql text, label text) returns void language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    raise notice 'PASS (blocked as expected): % -> %', label, sqlerrm;
    return;
  end;
  raise exception 'FAIL: % was allowed', label;
end $$;

create or replace function pg_temp.expect_count(sql text, n integer, label text) returns void language plpgsql as $$
declare got integer;
begin
  execute 'select count(*) from (' || sql || ') s' into got;
  if got <> n then raise exception 'FAIL: % returned % rows, expected %', label, got, n; end if;
  raise notice 'PASS: % (% rows)', label, got;
end $$;

-- 1) Everyone creates their own profile; nobody can create someone else's or make themselves admin.
select pg_temp.as_user(:A);
insert into public.profiles (id, display_name, gender, whatsapp) values (:A, 'أحمد', 'male', '0791234567');
select pg_temp.expect_fail($$insert into public.profiles (id, display_name, gender, whatsapp) values ('bbbbbbbb-0000-0000-0000-000000000002', 'دخيل', 'male', '0791111111')$$, 'create a profile for another user');
select pg_temp.expect_fail($$update public.profiles set role = 'admin' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, 'participant promotes self to admin');
select pg_temp.expect_fail($$update public.profiles set group_id = gen_random_uuid() where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, 'participant moves self to a group');
reset role;
select pg_temp.as_user(:B);  select pg_temp.expect_fail($$insert into public.profiles (id, display_name, gender) values ('bbbbbbbb-0000-0000-0000-000000000002', 'بلال', 'male')$$, 'sign up without a WhatsApp number'); insert into public.profiles (id, display_name, gender, whatsapp, whatsapp_visible_to_mentor) values (:B, 'بلال', 'male', '0797654321', true); reset role;
select pg_temp.as_user(:M);  insert into public.profiles (id, display_name, gender, whatsapp) values (:M, 'مشرف', 'male', '0790000001'); reset role;
select pg_temp.as_user(:F);  insert into public.profiles (id, display_name, gender, whatsapp) values (:F, 'فاطمة', 'female', '0790000002'); reset role;
select pg_temp.as_user(:AD); insert into public.profiles (id, display_name, gender, whatsapp) values (:AD, 'مسؤول', 'male', '0790000003'); reset role;

-- Bootstrap the first admin from the dashboard (service role), never from the app.
update public.profiles set role = 'admin' where id = :AD;

-- 2) Admin builds a men's group led by M with A and B. A woman cannot be put in it.
select pg_temp.as_user(:AD);
insert into public.wards (slug, title, description, ward_date, video_url, published) values
  ('ward-past-test', 'ورد سابق للاختبار', 'وصف تجريبي.', (now() at time zone 'Asia/Amman')::date - 1, 'https://example.com/past', true),
  ('ward-draft-test', 'مسودة للاختبار', 'وصف تجريبي.', (now() at time zone 'Asia/Amman')::date, 'https://example.com/draft', false);
insert into public.wards (slug, title, description, ward_date, video_url, published) values
  ('ward-future-test', 'ورد للمستقبل', 'وصف تجريبي.', (now() at time zone 'Asia/Amman')::date + 1, 'https://example.com/future', true);
insert into public.wards (slug, title, description, ward_date, video_url, published) values
  ('ward-admin-test', 'إنشاء إداري للاختبار', 'وصف تجريبي.', (now() at time zone 'Asia/Amman')::date + 2, 'https://example.com/admin', false);
select pg_temp.expect_fail($$insert into public.wards (slug, title, description, ward_date, video_url, published) values (repeat('a', 41), 'ورد طويل', 'وصف تجريبي.', (now() at time zone 'Asia/Amman')::date + 3, 'https://example.com/long-slug', false)$$, 'reject a slug longer than 40 characters');
select pg_temp.expect_fail($$insert into public.wards (slug, title, description, ward_date, video_url, published) values ('ab', 'ورد قصير', 'وصف تجريبي.', (now() at time zone 'Asia/Amman')::date + 3, 'https://example.com/short-slug', false)$$, 'reject a slug shorter than 3 characters');
select pg_temp.expect_count($$select 1 from public.wards where slug = 'ward-admin-test'$$, 1, 'admin creates an unpublished ward');
update public.wards set published = true where slug = 'ward-admin-test';
select pg_temp.expect_count($$select 1 from public.wards where slug = 'ward-admin-test' and published$$, 1, 'admin publishes a ward');
select pg_temp.expect_count($$select 1 from public.wards where slug = 'ward-future-test' and published$$, 1, 'admin can read a published future ward');
insert into public.habits (id, name_ar, approved) values ('quran', 'القرآن', true), ('leave_habit', 'عادة أتركها', true) on conflict (id) do update set approved = true;
update public.habits set is_private = true where id = 'leave_habit';
insert into public.groups (id, name, gender) values ('11111111-0000-0000-0000-000000000001', 'مجموعة الفجر', 'male');
select public.admin_set_member(:M, '11111111-0000-0000-0000-000000000001', 'mentor');
select public.admin_set_member(:A, '11111111-0000-0000-0000-000000000001', 'participant');
select public.admin_set_member(:B, '11111111-0000-0000-0000-000000000001', 'participant');
select pg_temp.expect_fail($$select public.admin_set_member('dddddddd-0000-0000-0000-000000000004', '11111111-0000-0000-0000-000000000001', 'participant')$$, 'put a sister in a brothers group');
insert into public.collective_goals (id, title_ar, unit_ar, target, daily_cap) values ('khatma', 'ختمة جماعية', 'صفحة', 100000, 40) on conflict (id) do update set active = true;
reset role;

-- Shared wards: anonymous access is limited to published content and final, privacy-safe stats.
insert into public.ward_completions (ward_id, user_id, university)
select 'ward-past-test', ('a0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid,
       case when i <= 10 then 'جامعة عمان الأهلية' else 'جامعة جرش' end
from generate_series(1, 11) as i;
insert into public.ward_completions (ward_id, user_id, university)
values ('ward-local-preview', :B, 'الجامعة الأردنية');

select set_config('request.jwt.claim.sub', '', false);
set role anon;
select pg_temp.expect_count($$select 1 from public.wards where slug = 'ward-local-preview'$$, 1, 'anon reads a published ward');
select pg_temp.expect_count($$select 1 from public.wards where slug = 'ward-past-test'$$, 1, 'anon reads a published past ward');
select pg_temp.expect_count($$select 1 from public.wards where slug = 'ward-draft-test'$$, 0, 'anon cannot read a draft ward');
select pg_temp.expect_count($$select 1 from public.wards where slug = 'ward-future-test'$$, 0, 'anon cannot read a published ward dated tomorrow');
select pg_temp.expect_count($$select * from public.ward_stats('ward-local-preview')$$, 0, 'anon cannot see same-day stats before completing');
select pg_temp.expect_count($$select * from public.ward_stats('ward-past-test')$$, 1, 'anon sees final stats after the ward day');
select pg_temp.expect_count($$select 1 from public.ward_stats('ward-past-test') where total = 11$$, 1, 'total includes completions from hidden university groups');
select pg_temp.expect_count($$select 1 from public.ward_stats('ward-past-test') where jsonb_array_length(universities) = 1$$, 1, 'university groups under ten are hidden');
select pg_temp.expect_count($$select 1 from public.ward_stats('ward-past-test') where (universities->0->>'count')::int = 10$$, 1, 'eligible university group is shown');
select pg_temp.expect_fail($$insert into public.ward_completions (ward_id, user_id, university) values ('ward-local-preview', 'bbbbbbbb-0000-0000-0000-000000000002', 'الجامعة الأردنية')$$, 'anon cannot complete a ward');
reset role;

-- A signed-in user without a profile can complete; only their own completion row is readable.
select pg_temp.as_user(:W);
select pg_temp.expect_count($$select * from public.ward_completions where ward_id = 'ward-local-preview'$$, 0, 'new user cannot read another completion');
select pg_temp.expect_count($$select * from public.wards where slug = 'ward-future-test'$$, 0, 'participant cannot read a published future ward');
select pg_temp.expect_count($$select * from public.ward_stats('ward-local-preview')$$, 0, 'incomplete user cannot see today ward stats');
select pg_temp.expect_fail($$insert into public.ward_completions (ward_id, user_id, university) values ('ward-local-preview', 'ffffffff-0000-0000-0000-000000000001', 'جامعة الأردن')$$, 'reject university outside the allowlist');
insert into public.ward_completions (ward_id, user_id, university) values ('ward-local-preview', :W, null);
select pg_temp.expect_count($$select 1 from public.ward_completions where ward_id = 'ward-local-preview' and user_id = 'ffffffff-0000-0000-0000-000000000001' and university is null$$, 1, 'NULL university is accepted');
select pg_temp.expect_count($$select * from public.ward_completions where ward_id = 'ward-local-preview'$$, 1, 'new user reads own completion only');
select pg_temp.expect_count($$select 1 from public.ward_stats('ward-local-preview') where total = 2$$, 1, 'completer sees same-day total');
select pg_temp.expect_fail($$insert into public.ward_completions (ward_id, user_id, university) values ('ward-local-preview', 'bbbbbbbb-0000-0000-0000-000000000002', 'الجامعة الأردنية')$$, 'user cannot complete on behalf of another');
select pg_temp.expect_fail($$insert into public.ward_completions (ward_id, user_id, university) values ('ward-past-test', 'ffffffff-0000-0000-0000-000000000001', 'الجامعة الأردنية')$$, 'user cannot complete after the ward day');
select pg_temp.expect_fail($$update public.ward_completions set university = 'جامعة اليرموك' where ward_id = 'ward-local-preview'$$, 'user cannot change a completion');
reset role;

-- 3) A logs today. Writing a week ago is refused. A cannot see B's logs.
select pg_temp.as_user(:A);
insert into public.prayer_logs (user_id, day, prayer, status) values (:A, public.local_today(:A), 'fajr', 'on_time');
insert into public.prayer_logs (user_id, day, prayer, status) values (:A, public.local_today(:A) - 1, 'isha', 'late');
insert into public.user_habits (user_id, habit_id, level) values (:A, 'quran', 1), (:A, 'leave_habit', 0);
insert into public.habit_logs (user_id, day, habit_id, level_done) values (:A, public.local_today(:A), 'quran', 1);
insert into public.journal_entries (user_id, kind, body) values (:A, 'secret_deed', 'صدقة لا يعلمها أحد');
select pg_temp.expect_fail($$insert into public.prayer_logs (user_id, day, prayer, status) values ('aaaaaaaa-0000-0000-0000-000000000001', current_date - 7, 'asr', 'on_time')$$, 'back-fill a week ago');
select pg_temp.expect_fail($$insert into public.prayer_logs (user_id, day, prayer, status) values ('bbbbbbbb-0000-0000-0000-000000000002', current_date, 'asr', 'missed')$$, 'write a log for someone else');
select pg_temp.expect_fail($$insert into public.goal_contributions (user_id, goal_id, day, amount) values ('aaaaaaaa-0000-0000-0000-000000000001', 'khatma', public.local_today('aaaaaaaa-0000-0000-0000-000000000001'), 5000)$$, 'inflate the collective counter');
insert into public.goal_contributions (user_id, goal_id, day, amount) values (:A, 'khatma', public.local_today(:A), 20);
select pg_temp.expect_count($$select 1 from public.day_logs where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, 2, 'logs mark the day as active');
select pg_temp.expect_fail($$insert into public.prayer_logs (user_id, day, prayer, status) values ('aaaaaaaa-0000-0000-0000-000000000001', public.local_today('aaaaaaaa-0000-0000-0000-000000000001'), 'asr', 'excused')$$, 'brother marks excused');
select pg_temp.expect_fail($$insert into public.user_habits (user_id, habit_id) values ('aaaaaaaa-0000-0000-0000-000000000001', 'qiyam')$$, 'add a habit the reviewer has not approved');
insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values (:A, 'https://fcm.googleapis.com/fcm/send/abc', 'k', 'a');
reset role;

select pg_temp.as_user(:B);
select pg_temp.expect_count($$select * from public.prayer_logs$$, 0, 'B sees none of A''s prayers');
select pg_temp.expect_count($$select * from public.journal_entries$$, 0, 'B sees none of A''s journal');
select pg_temp.expect_count($$select * from public.push_subscriptions$$, 0, 'B sees none of A''s push subscriptions');
select pg_temp.expect_count($$select * from public.profiles$$, 1, 'B sees only own profile');
select pg_temp.expect_count($$select * from public.mentor_group_summary()$$, 0, 'B is not a mentor, summary empty');
select pg_temp.expect_fail($$select public.admin_set_member('bbbbbbbb-0000-0000-0000-000000000002', null, 'admin')$$, 'participant calls admin function');
reset role;

-- 4) The mentor sees a summary of his group only: no prayers, no journals, no private habit, and
--    a WhatsApp number only for members who agreed to share it.
select pg_temp.as_user(:M);
select pg_temp.expect_count($$select * from public.prayer_logs$$, 0, 'mentor cannot read raw prayer logs');
select pg_temp.expect_count($$select * from public.journal_entries$$, 0, 'mentor cannot read journals');
select pg_temp.expect_count($$select * from public.mentor_group_summary()$$, 2, 'mentor summary lists his two members');
select pg_temp.expect_count($$select * from public.mentor_group_summary() where whatsapp is not null$$, 1, 'only the member who agreed shows a number');
select pg_temp.expect_count($$select * from public.mentor_group_summary() where active_habits::text like '%أتركها%'$$, 0, 'private habit hidden from mentor');
reset role;

-- 5) The sister sees nothing from the brothers' group, including the group race.
select pg_temp.as_user(:F);
select pg_temp.expect_count($$select * from public.groups$$, 0, 'sister cannot see brothers group');
select pg_temp.expect_fail($$insert into public.prayer_logs (user_id, day, prayer, status) values ('dddddddd-0000-0000-0000-000000000004', public.local_today('dddddddd-0000-0000-0000-000000000004'), 'fajr', 'jamaah')$$, 'sister marks jamaah');
insert into public.prayer_logs (user_id, day, prayer, status) values (:F, public.local_today(:F), 'fajr', 'excused');
select pg_temp.expect_count($$select * from public.group_race(current_date - 6)$$, 0, 'group race shows same-gender groups only');
reset role;

-- 6) Anonymous visitors get nothing.
set role anon;
select pg_temp.expect_fail($$select * from public.profiles$$, 'anon reads profiles');
select pg_temp.expect_fail($$select * from public.daily_messages$$, 'anon reads messages');
select pg_temp.expect_fail($$select public.goal_total('khatma')$$, 'anon calls a function');
select pg_temp.expect_fail($$select * from public.mentor_group_summary()$$, 'anon calls the mentor summary');
reset role;
-- ...except approved public texts, which the welcome page shows to visitors.
update public.public_texts set approved = (key = 'welcome_principle');
set role anon;
select pg_temp.expect_count($$select 1 from public.public_texts where key = 'welcome_principle'$$, 1, 'anon reads an approved public text');
select pg_temp.expect_count($$select 1 from public.public_texts$$, 1, 'anon reads approved public texts only');
select pg_temp.expect_fail($$insert into public.public_texts (key, body_m, approved) values ('spam', 'x', true)$$, 'anon writes a public text');
reset role;
select pg_temp.as_user(:B);
select pg_temp.expect_count($$select 1 from public.public_texts$$, 1, 'participant reads approved public texts only');
select pg_temp.expect_fail($$insert into public.public_texts (key, body_m, approved) values ('spam', 'x', true)$$, 'participant writes a public text');
update public.public_texts set approved = true where key = 'subul_letter'; -- RLS: matches no row
reset role;
select pg_temp.expect_count($$select 1 from public.public_texts where key = 'subul_letter' and not approved$$, 1, 'participant approves a public text');
select pg_temp.as_user(:AD);
update public.public_texts set source = 'checked' where key = 'subul_letter';
reset role;
select pg_temp.expect_count($$select 1 from public.public_texts where key = 'subul_letter' and source = 'checked'$$, 1, 'admin edits a pending public text');

-- «إذا تعثّرت»: like public texts, approved rows only, and only admins write.
update public.stumble_messages set approved = (topic = 'fatigue');
set role anon;
select pg_temp.expect_count($$select 1 from public.stumble_messages$$, 1, 'anon reads approved stumble messages only');
reset role;
select pg_temp.as_user(:B);
select pg_temp.expect_count($$select 1 from public.stumble_messages where topic = 'fatigue'$$, 1, 'participant reads approved stumble messages only');
select pg_temp.expect_fail($$insert into public.stumble_messages (topic, body_m, body_f, approved) values ('fajr', 'x', 'x', true)$$, 'participant writes a stumble message');
update public.stumble_messages set approved = true where topic = 'return'; -- RLS: matches no row
reset role;
select pg_temp.expect_count($$select 1 from public.stumble_messages where approved$$, 1, 'participant approves a stumble message');
select pg_temp.as_user(:AD);
update public.stumble_messages set approved = true where topic = 'return';
reset role;
select pg_temp.expect_count($$select 1 from public.stumble_messages where approved$$, 2, 'admin approves a stumble message');

-- 7) Small crowds stay anonymous: the Fajr share is hidden under 30 people.
select pg_temp.as_user(:A);
do $$ begin
  if public.fajr_ahead_share(public.local_today('aaaaaaaa-0000-0000-0000-000000000001')) is not null then
    raise exception 'FAIL: fajr share shown with fewer than 30 people';
  end if;
  raise notice 'PASS: fajr share hidden under 30 people';
end $$;
select pg_temp.expect_count($$select public.goal_total('khatma') where public.goal_total('khatma') = 20$$, 1, 'collective total sums contributions');

reset role;
-- The curriculum: only approved rows are readable, and the «عملته» mark is private.
update public.curriculum_weeks set approved = (week_no = 1);
update public.kahf_verses set approved = (verse_number <= 3);
select pg_temp.as_user(:B);
select pg_temp.expect_count($$select 1 from public.curriculum_weeks$$, 1, 'participant reads approved curriculum weeks only');
select pg_temp.expect_count($$select 1 from public.kahf_verses$$, 3, 'participant reads approved verses only');
update public.curriculum_weeks set approved = true where week_no = 1;
select pg_temp.expect_fail($$insert into public.kahf_verses (verse_number, text_uthmani) values (1, 'x')$$, 'participant writes a verse');
update public.curriculum_weeks set approved = true where week_no = 2;
update public.kahf_verses set approved = true where verse_number = 4;
reset role;
select pg_temp.expect_count($$select 1 from public.curriculum_weeks where approved$$, 1, 'participant approves a curriculum week');
select pg_temp.expect_count($$select 1 from public.kahf_verses where approved$$, 3, 'participant approves a verse');
select pg_temp.as_user(:AD);
update public.curriculum_weeks set approved = true where week_no = 2;
select pg_temp.expect_fail($$update public.kahf_verses set text_uthmani = 'x' where verse_number = 1$$, 'admin edits verse text');
reset role;
select pg_temp.expect_count($$select 1 from public.curriculum_weeks where approved$$, 2, 'admin approves a curriculum week');
select pg_temp.as_user(:A);
insert into public.curriculum_done (user_id, week_no) values ('aaaaaaaa-0000-0000-0000-000000000001', 1);
select pg_temp.expect_count($$select 1 from public.curriculum_done$$, 1, 'owner reads own week mark');
reset role;
select pg_temp.as_user(:B);
select pg_temp.expect_count($$select 1 from public.curriculum_done$$, 0, 'another person reads a week mark');
select pg_temp.expect_fail($$insert into public.curriculum_done (user_id, week_no) values ('aaaaaaaa-0000-0000-0000-000000000001', 2)$$, 'mark a week for someone else');
reset role;

select pg_temp.as_user(:A);
-- 8) Deleting my account removes everything I own.
select public.delete_my_account();
reset role;
select pg_temp.expect_count($$select 1 from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.prayer_logs where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.journal_entries where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.push_subscriptions where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.reminder_deliveries where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.curriculum_done where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.khatma_plans where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.last_ten_nights where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.ward_completions where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, 0, 'account deletion removes all personal rows');

-- 9) Every table in public has RLS on.
do $$ declare t text; begin
  for t in select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity loop
    raise exception 'FAIL: RLS is off on %', t;
  end loop;
  raise notice 'PASS: RLS is on for every public table';
end $$;

-- The shared tree exposes a safe snapshot only; direct stage reads remain blocked.
set role anon;
select pg_temp.expect_fail($$select * from public.tree_stages$$, 'anon reads tree stages');
select pg_temp.expect_count($$select * from public.subul_tree()$$, 1, 'anon reads a safe tree snapshot');
select pg_temp.expect_count($$select 1 from public.subul_tree() where my_drops_today = 0$$, 1, 'anon has no personal tree contributions');
reset role;

select pg_temp.as_user(:B);
select pg_temp.expect_fail($$select * from public.tree_stages$$, 'participant reads tree stages');
select pg_temp.expect_fail($$insert into public.tree_stages (stage, threshold, name_ar) values (13, 8000, 'اختبار')$$, 'participant writes tree stages');
reset role;
select pg_temp.as_user(:AD);
update public.tree_stages set name_ar = 'مؤقت';
reset role;
update public.tree_stages
set name_ar = case stage
  when 1 then 'بذرة'
  when 2 then 'ورقتين'
  when 3 then 'شتلة'
  when 4 then 'ساق'
  when 5 then 'أول غصن'
  when 6 then 'أغصان'
  when 7 then 'أول زهرة'
  when 8 then 'زهر'
  when 9 then 'أول ثمرة'
  when 10 then 'ثمر'
  when 11 then 'شجرة بظل'
  when 12 then 'فوانيس رمضان'
end;
