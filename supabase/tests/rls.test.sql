-- pgTAP port of db-tests/rls_test.sql: the same users (A, B, M, F, AD), plus ward test accounts.
-- Run with: npx supabase test db
-- If you add a case here, add it to db-tests/rls_test.sql too (CI runs both until db-tests/ is retired).
begin;
create extension if not exists pgtap with schema extensions;
select plan(94);

-- Self-contained: the case "add a habit the reviewer has not approved" needs qiyam unapproved,
-- whatever the local seed did.
update public.habits set approved = false where id = 'qiyam';
-- Likewise one public text approved and one pending, whatever the local seed did.
update public.public_texts set approved = (key = 'welcome_principle');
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

insert into auth.users (id) values
  ('aaaaaaaa-0000-0000-0000-000000000001'), ('bbbbbbbb-0000-0000-0000-000000000002'),
  ('cccccccc-0000-0000-0000-000000000003'), ('dddddddd-0000-0000-0000-000000000004'),
  ('eeeeeeee-0000-0000-0000-000000000005'), ('ffffffff-0000-0000-0000-000000000001');
insert into auth.users (id)
select ('a0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid
from generate_series(1, 11) as i;

create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

-- 1) Everyone creates their own profile; nobody can create someone else's or make themselves admin.
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
insert into public.profiles (id, display_name, gender, whatsapp) values ('aaaaaaaa-0000-0000-0000-000000000001', 'أحمد', 'male', '0791234567');
select throws_ok($$insert into public.profiles (id, display_name, gender, whatsapp) values ('bbbbbbbb-0000-0000-0000-000000000002', 'دخيل', 'male', '0791111111')$$, null, null, 'create a profile for another user');
select throws_ok($$update public.profiles set role = 'admin' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, null, null, 'participant promotes self to admin');
select throws_ok($$update public.profiles set group_id = gen_random_uuid() where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, null, null, 'participant moves self to a group');
reset role;
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select throws_ok($$insert into public.profiles (id, display_name, gender) values ('bbbbbbbb-0000-0000-0000-000000000002', 'بلال', 'male')$$, null, null, 'sign up without a WhatsApp number');
insert into public.profiles (id, display_name, gender, whatsapp, whatsapp_visible_to_mentor) values ('bbbbbbbb-0000-0000-0000-000000000002', 'بلال', 'male', '0797654321', true);
reset role;
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
insert into public.profiles (id, display_name, gender, whatsapp) values ('cccccccc-0000-0000-0000-000000000003', 'مشرف', 'male', '0790000001');
reset role;
select pg_temp.as_user('dddddddd-0000-0000-0000-000000000004');
insert into public.profiles (id, display_name, gender, whatsapp) values ('dddddddd-0000-0000-0000-000000000004', 'فاطمة', 'female', '0790000002');
reset role;
select pg_temp.as_user('eeeeeeee-0000-0000-0000-000000000005');
insert into public.profiles (id, display_name, gender, whatsapp) values ('eeeeeeee-0000-0000-0000-000000000005', 'مسؤول', 'male', '0790000003');
reset role;

-- Bootstrap the first admin from the dashboard (service role), never from the app.
update public.profiles set role = 'admin' where id = 'eeeeeeee-0000-0000-0000-000000000005';

-- 2) Admin builds a men's group led by M with A and B. A woman cannot be put in it.
select pg_temp.as_user('eeeeeeee-0000-0000-0000-000000000005');
insert into public.wards (slug, title, description, ward_date, video_url, published) values
  ('ward-past-test', 'ورد سابق للاختبار', 'وصف تجريبي.', (now() at time zone 'Asia/Amman')::date - 1, 'https://example.com/past', true),
  ('ward-draft-test', 'مسودة للاختبار', 'وصف تجريبي.', (now() at time zone 'Asia/Amman')::date, 'https://example.com/draft', false);
insert into public.wards (slug, title, description, ward_date, video_url, published) values
  ('ward-future-test', 'ورد للمستقبل', 'وصف تجريبي.', (now() at time zone 'Asia/Amman')::date + 1, 'https://example.com/future', true);
insert into public.wards (slug, title, description, ward_date, video_url, published) values
  ('ward-admin-test', 'إنشاء إداري للاختبار', 'وصف تجريبي.', (now() at time zone 'Asia/Amman')::date + 2, 'https://example.com/admin', false);
select throws_ok($$insert into public.wards (slug, title, description, ward_date, video_url, published) values (repeat('a', 41), 'ورد طويل', 'وصف تجريبي.', (now() at time zone 'Asia/Amman')::date + 3, 'https://example.com/long-slug', false)$$, '23514', null, 'ward slug longer than 40 characters is rejected');
select throws_ok($$insert into public.wards (slug, title, description, ward_date, video_url, published) values ('ab', 'ورد قصير', 'وصف تجريبي.', (now() at time zone 'Asia/Amman')::date + 3, 'https://example.com/short-slug', false)$$, '23514', null, 'ward slug shorter than 3 characters is rejected');
select is((select count(*)::int from public.wards where slug = 'ward-admin-test'), 1, 'admin creates an unpublished ward');
update public.wards set published = true where slug = 'ward-admin-test';
select is((select published from public.wards where slug = 'ward-admin-test'), true, 'admin publishes a ward');
select is((select count(*)::int from public.wards where slug = 'ward-future-test' and published), 1, 'admin can read a published future ward');
insert into public.habits (id, name_ar, approved) values ('quran', 'القرآن', true), ('leave_habit', 'عادة أتركها', true)
  on conflict (id) do update set approved = true;
update public.habits set is_private = true where id = 'leave_habit';
insert into public.groups (id, name, gender) values ('11111111-0000-0000-0000-000000000001', 'مجموعة الفجر', 'male');
select public.admin_set_member('cccccccc-0000-0000-0000-000000000003', '11111111-0000-0000-0000-000000000001', 'mentor');
select public.admin_set_member('aaaaaaaa-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'participant');
select public.admin_set_member('bbbbbbbb-0000-0000-0000-000000000002', '11111111-0000-0000-0000-000000000001', 'participant');
select throws_ok($$select public.admin_set_member('dddddddd-0000-0000-0000-000000000004', '11111111-0000-0000-0000-000000000001', 'participant')$$, null, null, 'put a sister in a brothers group');
insert into public.collective_goals (id, title_ar, unit_ar, target, daily_cap) values ('khatma', 'ختمة جماعية', 'صفحة', 100000, 40)
  on conflict (id) do update set active = true;
reset role;

-- Shared wards: anonymous access is limited to published content and final, privacy-safe stats.
insert into public.ward_completions (ward_id, user_id, university)
select 'ward-past-test', ('a0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid,
       case when i <= 10 then 'جامعة عمان الأهلية' else 'جامعة جرش' end
from generate_series(1, 11) as i;
insert into public.ward_completions (ward_id, user_id, university)
values ('ward-local-preview', 'bbbbbbbb-0000-0000-0000-000000000002', 'الجامعة الأردنية');

select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is((select count(*)::int from public.wards where slug = 'ward-local-preview'), 1, 'anon reads a published ward');
select is((select count(*)::int from public.wards where slug = 'ward-past-test'), 1, 'anon reads a published past ward');
select is((select count(*)::int from public.wards where slug = 'ward-draft-test'), 0, 'anon cannot read a draft ward');
select is((select count(*)::int from public.wards where slug = 'ward-future-test'), 0, 'anon cannot read a published ward dated tomorrow');
select is((select count(*)::int from public.ward_stats('ward-local-preview')), 0, 'anon cannot see same-day stats before completing');
select is((select count(*)::int from public.ward_stats('ward-past-test')), 1, 'anon sees final stats after the ward day');
select is((select total::int from public.ward_stats('ward-past-test')), 11, 'total includes completions from hidden university groups');
select is((select jsonb_array_length(universities) from public.ward_stats('ward-past-test')), 1, 'university groups under ten are hidden');
select is((select (universities->0->>'count')::int from public.ward_stats('ward-past-test')), 10, 'eligible university group is shown');
select throws_ok($$insert into public.ward_completions (ward_id, user_id, university) values ('ward-local-preview', 'bbbbbbbb-0000-0000-0000-000000000002', 'الجامعة الأردنية')$$, null, null, 'anon cannot complete a ward');
reset role;

-- A signed-in user without a profile can complete; only their own completion row is readable.
select pg_temp.as_user('ffffffff-0000-0000-0000-000000000001');
select is((select count(*)::int from public.ward_completions where ward_id = 'ward-local-preview'), 0, 'new user cannot read another completion');
select is((select count(*)::int from public.wards where slug = 'ward-future-test'), 0, 'participant cannot read a published future ward');
select is((select count(*)::int from public.ward_stats('ward-local-preview')), 0, 'incomplete user cannot see today ward stats');
select throws_ok($$insert into public.ward_completions (ward_id, user_id, university) values ('ward-local-preview', 'ffffffff-0000-0000-0000-000000000001', 'جامعة الأردن')$$, '23514', null, 'university outside the allowlist is rejected');
insert into public.ward_completions (ward_id, user_id, university)
values ('ward-local-preview', 'ffffffff-0000-0000-0000-000000000001', null);
select is((select count(*)::int from public.ward_completions where ward_id = 'ward-local-preview' and user_id = 'ffffffff-0000-0000-0000-000000000001' and university is null), 1, 'NULL university is accepted');
select is((select count(*)::int from public.ward_completions where ward_id = 'ward-local-preview'), 1, 'new user reads own completion only');
select is((select total::int from public.ward_stats('ward-local-preview')), 2, 'completer sees same-day total');
select throws_ok($$insert into public.ward_completions (ward_id, user_id, university) values ('ward-local-preview', 'bbbbbbbb-0000-0000-0000-000000000002', 'الجامعة الأردنية')$$, null, null, 'user cannot complete on behalf of another');
select throws_ok($$insert into public.ward_completions (ward_id, user_id, university) values ('ward-past-test', 'ffffffff-0000-0000-0000-000000000001', 'الجامعة الأردنية')$$, null, null, 'user cannot complete after the ward day');
select throws_ok($$update public.ward_completions set university = 'جامعة اليرموك' where ward_id = 'ward-local-preview'$$, null, null, 'user cannot change a completion');
reset role;

-- 3) A logs today. Writing a week ago is refused. A cannot see B's logs.
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
insert into public.prayer_logs (user_id, day, prayer, status) values ('aaaaaaaa-0000-0000-0000-000000000001', public.local_today('aaaaaaaa-0000-0000-0000-000000000001'), 'fajr', 'on_time');
insert into public.prayer_logs (user_id, day, prayer, status) values ('aaaaaaaa-0000-0000-0000-000000000001', public.local_today('aaaaaaaa-0000-0000-0000-000000000001') - 1, 'isha', 'late');
insert into public.user_habits (user_id, habit_id, level) values ('aaaaaaaa-0000-0000-0000-000000000001', 'quran', 1), ('aaaaaaaa-0000-0000-0000-000000000001', 'leave_habit', 0);
insert into public.habit_logs (user_id, day, habit_id, level_done) values ('aaaaaaaa-0000-0000-0000-000000000001', public.local_today('aaaaaaaa-0000-0000-0000-000000000001'), 'quran', 1);
insert into public.journal_entries (user_id, kind, body) values ('aaaaaaaa-0000-0000-0000-000000000001', 'secret_deed', 'صدقة لا يعلمها أحد');
select throws_ok($$insert into public.prayer_logs (user_id, day, prayer, status) values ('aaaaaaaa-0000-0000-0000-000000000001', current_date - 7, 'asr', 'on_time')$$, null, null, 'back-fill a week ago');
select throws_ok($$insert into public.prayer_logs (user_id, day, prayer, status) values ('bbbbbbbb-0000-0000-0000-000000000002', current_date, 'asr', 'missed')$$, null, null, 'write a log for someone else');
select throws_ok($$insert into public.goal_contributions (user_id, goal_id, day, amount) values ('aaaaaaaa-0000-0000-0000-000000000001', 'khatma', public.local_today('aaaaaaaa-0000-0000-0000-000000000001'), 5000)$$, null, null, 'inflate the collective counter');
insert into public.goal_contributions (user_id, goal_id, day, amount) values ('aaaaaaaa-0000-0000-0000-000000000001', 'khatma', public.local_today('aaaaaaaa-0000-0000-0000-000000000001'), 20);
select is((select count(*)::int from public.day_logs where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 2, 'logs mark the day as active');
select throws_ok($$insert into public.prayer_logs (user_id, day, prayer, status) values ('aaaaaaaa-0000-0000-0000-000000000001', public.local_today('aaaaaaaa-0000-0000-0000-000000000001'), 'asr', 'excused')$$, null, null, 'brother marks excused');
select throws_ok($$insert into public.user_habits (user_id, habit_id) values ('aaaaaaaa-0000-0000-0000-000000000001', 'qiyam')$$, null, null, 'add a habit the reviewer has not approved');
insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values ('aaaaaaaa-0000-0000-0000-000000000001', 'https://fcm.googleapis.com/fcm/send/abc', 'k', 'a');
reset role;

select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is_empty($$select * from public.prayer_logs$$, 'B sees none of A''s prayers');
select is_empty($$select * from public.journal_entries$$, 'B sees none of A''s journal');
select is_empty($$select * from public.push_subscriptions$$, 'B sees none of A''s push subscriptions');
select is((select count(*)::int from public.profiles), 1, 'B sees only own profile');
select is_empty($$select * from public.mentor_group_summary()$$, 'B is not a mentor, summary empty');
select throws_ok($$select public.admin_set_member('bbbbbbbb-0000-0000-0000-000000000002', null, 'admin')$$, null, null, 'participant calls admin function');
reset role;

-- 4) The mentor sees a summary of his group only: no prayers, no journals, no private habit, and
--    a WhatsApp number only for members who agreed to share it.
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select is_empty($$select * from public.prayer_logs$$, 'mentor cannot read raw prayer logs');
select is_empty($$select * from public.journal_entries$$, 'mentor cannot read journals');
select is((select count(*)::int from public.mentor_group_summary()), 2, 'mentor summary lists his two members');
select is((select count(*)::int from public.mentor_group_summary() where whatsapp is not null), 1, 'only the member who agreed shows a number');
select is((select count(*)::int from public.mentor_group_summary() where active_habits::text like '%أتركها%'), 0, 'private habit hidden from mentor');
reset role;

-- 5) The sister sees nothing from the brothers' group, including the group race.
select pg_temp.as_user('dddddddd-0000-0000-0000-000000000004');
select is_empty($$select * from public.groups$$, 'sister cannot see brothers group');
select throws_ok($$insert into public.prayer_logs (user_id, day, prayer, status) values ('dddddddd-0000-0000-0000-000000000004', public.local_today('dddddddd-0000-0000-0000-000000000004'), 'fajr', 'jamaah')$$, null, null, 'sister marks jamaah');
insert into public.prayer_logs (user_id, day, prayer, status) values ('dddddddd-0000-0000-0000-000000000004', public.local_today('dddddddd-0000-0000-0000-000000000004'), 'fajr', 'excused');
select is_empty($$select * from public.group_race(current_date - 6)$$, 'group race shows same-gender groups only');
reset role;

-- 6) Anonymous visitors get nothing.
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select throws_ok($$select * from public.profiles$$, null, null, 'anon reads profiles');
select throws_ok($$select * from public.daily_messages$$, null, null, 'anon reads messages');
select throws_ok($$select public.goal_total('khatma')$$, null, null, 'anon calls a function');
select throws_ok($$select * from public.mentor_group_summary()$$, null, null, 'anon calls the mentor summary');
-- ...except approved public texts, which the welcome page shows to visitors.
select is((select array_agg(key) from public.public_texts), array['welcome_principle'], 'anon reads approved public texts only');
select throws_ok($$insert into public.public_texts (key, body_m, approved) values ('spam', 'x', true)$$, null, null, 'anon writes a public text');
reset role;
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is((select count(*) from public.public_texts)::int, 1, 'participant reads approved public texts only');
select throws_ok($$insert into public.public_texts (key, body_m, approved) values ('spam', 'x', true)$$, null, null, 'participant writes a public text');
update public.public_texts set approved = true where key = 'subul_letter'; -- RLS: matches no row
reset role;
select is((select approved from public.public_texts where key = 'subul_letter'), false, 'participant approves a public text');
select pg_temp.as_user('eeeeeeee-0000-0000-0000-000000000005');
update public.public_texts set source = 'checked' where key = 'subul_letter';
reset role;
select is((select source from public.public_texts where key = 'subul_letter'), 'checked', 'admin edits a pending public text');

-- «إذا تعثّرت»: like public texts, approved rows only, and only admins write.
update public.stumble_messages set approved = (topic = 'fatigue');
set local role anon;
select is((select array_agg(topic) from public.stumble_messages), array['fatigue'], 'anon reads approved stumble messages only');
reset role;
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is((select count(*) from public.stumble_messages)::int, 1, 'participant reads approved stumble messages only');
select throws_ok($$insert into public.stumble_messages (topic, body_m, body_f, approved) values ('fajr', 'x', 'x', true)$$, null, null, 'participant writes a stumble message');
update public.stumble_messages set approved = true where topic = 'return'; -- RLS: matches no row
reset role;
select is((select approved from public.stumble_messages where topic = 'return'), false, 'participant approves a stumble message');
select pg_temp.as_user('eeeeeeee-0000-0000-0000-000000000005');
update public.stumble_messages set approved = true where topic = 'return';
reset role;
select is((select count(*) from public.stumble_messages where approved)::int, 2, 'admin approves a stumble message');

-- 7) Small crowds stay anonymous: the Fajr share is hidden under 30 people.
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(public.fajr_ahead_share(public.local_today('aaaaaaaa-0000-0000-0000-000000000001')), null, 'fajr share hidden under 30 people');
select is(public.goal_total('khatma'), 20::bigint, 'collective total sums contributions');

reset role;
-- The curriculum: only approved rows are readable, and the «عملته» mark is private.
update public.curriculum_weeks set approved = (week_no = 1);
update public.kahf_verses set approved = (verse_number <= 3);
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is((select count(*)::integer from (select 1 from public.curriculum_weeks) s), 1, 'participant reads approved curriculum weeks only');
select is((select count(*)::integer from (select 1 from public.kahf_verses) s), 3, 'participant reads approved verses only');
update public.curriculum_weeks set approved = true where week_no = 1;
select throws_ok($$insert into public.kahf_verses (verse_number, text_uthmani) values (1, 'x')$$, null, null, 'participant writes a verse');
update public.curriculum_weeks set approved = true where week_no = 2;
update public.kahf_verses set approved = true where verse_number = 4;
reset role;
select is((select count(*)::integer from (select 1 from public.curriculum_weeks where approved) s), 1, 'participant approves a curriculum week');
select is((select count(*)::integer from (select 1 from public.kahf_verses where approved) s), 3, 'participant approves a verse');
select pg_temp.as_user('eeeeeeee-0000-0000-0000-000000000005');
update public.curriculum_weeks set approved = true where week_no = 2;
select throws_ok($$update public.kahf_verses set text_uthmani = 'x' where verse_number = 1$$, null, null, 'admin edits verse text');
reset role;
select is((select count(*)::integer from (select 1 from public.curriculum_weeks where approved) s), 2, 'admin approves a curriculum week');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
insert into public.curriculum_done (user_id, week_no) values ('aaaaaaaa-0000-0000-0000-000000000001', 1);
select is((select count(*)::integer from (select 1 from public.curriculum_done) s), 1, 'owner reads own week mark');
reset role;
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is((select count(*)::integer from (select 1 from public.curriculum_done) s), 0, 'another person reads a week mark');
select throws_ok($$insert into public.curriculum_done (user_id, week_no) values ('aaaaaaaa-0000-0000-0000-000000000001', 2)$$, null, null, 'mark a week for someone else');
reset role;

select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
-- 8) Deleting my account removes everything I own.
select public.delete_my_account();
reset role;
select is_empty($$select 1 from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.prayer_logs where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.journal_entries where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.push_subscriptions where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.reminder_deliveries where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.curriculum_done where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.khatma_plans where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.last_ten_nights where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  union all select 1 from public.ward_completions where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'account deletion removes all personal rows');

-- 9) The shared tree exposes only its privacy-safe snapshot, never stage thresholds or raw activity.
delete from public.day_logs;
delete from public.ward_completions;
insert into public.day_logs (user_id, day) values
  ('bbbbbbbb-0000-0000-0000-000000000002', public.local_today('bbbbbbbb-0000-0000-0000-000000000002')),
  ('cccccccc-0000-0000-0000-000000000003', public.local_today('cccccccc-0000-0000-0000-000000000003')),
  ('dddddddd-0000-0000-0000-000000000004', public.local_today('dddddddd-0000-0000-0000-000000000004'));
insert into public.ward_completions (ward_id, user_id, university)
values ('ward-local-preview', 'ffffffff-0000-0000-0000-000000000001', null);

select set_config('request.jwt.claim.sub', '', false);
set role anon;
select throws_ok($$select * from public.tree_stages$$, '42501', null, 'anon cannot read tree stages');
select is((select count(*)::integer from public.subul_tree()), 1, 'anon reads one safe tree snapshot');
select is((select my_drops_today from public.subul_tree()), 0, 'anon has no personal tree contributions');
select is(public.my_tree_contributed_last_7_days(), false, 'anon has no personal recent-contribution flag');
reset role;

select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select throws_ok($$select * from public.tree_stages$$, '42501', null, 'participant cannot read tree stages');
select throws_ok($$insert into public.tree_stages (stage, threshold, name_ar) values (13, 8000, 'اختبار')$$,
  '42501', null, 'participant cannot write tree stages');
select is(
  (select array_agg(k order by k)
   from public.subul_tree() tree
   cross join lateral jsonb_object_keys(to_jsonb(tree)) as keys(k)),
  array['my_drops_today', 'name_ar', 'near', 'progress', 'stage']::text[],
  'tree snapshot has no totals or thresholds'
);
select is((select stage from public.subul_tree()), 1::smallint, 'tree stage follows saved activity');
select is((select progress from public.subul_tree()), 0.05::numeric, 'tree progress rounds down to the nearest twentieth');
select is((select my_drops_today from public.subul_tree()), 1, 'tree snapshot counts only my saved day');
select is(public.my_tree_contributed_last_7_days(), true, 'recent contribution flag is caller-only');
reset role;

select pg_temp.as_user('eeeeeeee-0000-0000-0000-000000000005');
select throws_ok($$select * from public.tree_stages$$, '42501', null, 'admin cannot read tree stages directly');
select throws_ok($$insert into public.tree_stages (stage, threshold, name_ar) values (13, 8000, 'اختبار')$$,
  '23514', null, 'admin tree write reaches the table constraint');
reset role;

update public.tree_stages
set threshold = case
  when stage = 1 then 0
  when stage = 12 then 4
  else 1000 + stage
end;
create or replace function public.local_today(p_user uuid)
returns date language sql stable set search_path = '' as $$ select date '2027-02-07' $$;
set role anon;
select is((select stage from public.subul_tree()), 1::smallint, 'stage twelve stays locked before Ramadan');
reset role;
create or replace function public.local_today(p_user uuid)
returns date language sql stable set search_path = '' as $$ select date '2027-02-08' $$;
set role anon;
select is((select stage from public.subul_tree()), 12::smallint, 'stage twelve unlocks during Ramadan');
reset role;

-- 9) Every table in public has RLS on.
select is_empty($$select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity$$, 'RLS is on for every public table');

select * from finish();
rollback;
