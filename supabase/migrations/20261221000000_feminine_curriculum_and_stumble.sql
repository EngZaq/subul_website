-- Feminine forms of the weekly challenges and review question, and the «إذا تعثّرت» messages.
-- Every text here is a DRAFT pending the reviewer: a curriculum week shows only once its row is approved
-- (both forms together), and a stumble message only once its own row is approved.

-- 1) Feminine forms, drafted from the masculine text with the smallest change («اكتب» → «اكتبي»).
alter table public.curriculum_weeks
  add column challenge_regular_f text check (char_length(challenge_regular_f) <= 300),
  add column challenge_advanced_f text check (char_length(challenge_advanced_f) <= 300),
  add column review_question_f text check (char_length(review_question_f) <= 300);

update public.curriculum_weeks w
set challenge_regular_f = f.cr, challenge_advanced_f = f.ca, review_question_f = f.rq
from (values
  (1, 'اكتبي نيتك من الرحلة بسطر', 'جدّدي نيتك قبل 3 عبادات كل يوم', 'ليش بدك تتغيري هالمرة؟'),
  (2, 'ركعتين نافلة كل يوم', 'السنن الرواتب كاملة', 'أي نافلة حسيتي إنها قربتك أكثر؟'),
  (3, 'وردك بوقت ثابت كل يوم', 'وقيام ليلتين بالأسبوع', 'شو أكثر اشي بيهز ثباتك؟'),
  (4, 'ادعي لصاحبة بظهر الغيب كل يوم', 'وصِلي حدا انقطعتي عنه', 'مين الصاحبة اللي بتقرّبك من الله؟'),
  (5, 'اكتبي نعمة وحدة كل يوم', 'وصدقة خفية', 'وين ممكن تغترّي بنعمة عندك؟'),
  (6, '100 تسبيحة كل يوم', 'وصيام اثنين أو خميس', 'شو اللي «بيضل» من يومك؟'),
  (7, 'اتركي شغلة وحدة بتبعدك عن الله', 'وصيام يومين من شعبان', 'شو الشي اللي لازم ترجعي عنه قبل رمضان؟'),
  (8, 'صفحة تفسير كل يوم', 'وجزء قرآن كل يوم', 'شو تعلمتي هالأسبوع وغيّر فيكِ؟'),
  (9, 'يوم كامل بدون شكوى', 'وقيام كل ليلة', 'موقف ما فهمتيه، وطلع خير؟'),
  (10, 'عمل خير خفي كل يوم', 'وتفطير صائم', 'كيف استعملتي قوتك أو وقتك للخير؟'),
  (11, 'دعاء العشر الأواخر كل ليلة', 'وقيام العشر كاملة', 'شو بدك تكمّلي فيه بعد رمضان؟')
) as f (week_no, cr, ca, rq)
where w.week_no = f.week_no;

alter table public.curriculum_weeks
  alter column challenge_regular_f set not null,
  alter column challenge_advanced_f set not null,
  alter column review_question_f set not null;

-- 2) «إذا تعثّرت»: six short, calm messages by topic. Shown on /stumble, and first when someone taps
-- «اليوم صعب» (fatigue) or comes back after two or more days without logging (return).
-- Same visibility as public_texts: approved rows only, admins write.
create table public.stumble_messages (
  topic text primary key
    check (topic in ('fatigue', 'guilt', 'quran_break', 'fajr', 'return', 'after_ramadan')),
  body_m text not null check (char_length(body_m) <= 1200),
  body_f text not null check (char_length(body_f) <= 1200),
  approved boolean not null default false
);
alter table public.stumble_messages enable row level security;
revoke all on public.stumble_messages from anon, authenticated;

create policy stumble_messages_anon_select on public.stumble_messages for select to anon
  using (approved);
create policy stumble_messages_select on public.stumble_messages for select to authenticated
  using (approved or (select public.is_admin()));
create policy stumble_messages_admin_write on public.stumble_messages for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select on public.stumble_messages to anon;
grant select, insert, update, delete on public.stumble_messages to authenticated;

-- Drafted from the team's plan, «إذا تعثّرت: الرسائل الست» (idea + one small step each; «الرجوع بعد غياب»
-- is the plan's full example). The verse or hadith for each is chosen by the reviewer and is not here.
insert into public.stumble_messages (topic, body_m, body_f) values
  ('fatigue',
   'الفتور جزء من الطريق، مش نهايته. كل اللي ماشيين بيمرّوا بأيام تقيلة، وهاد طبيعي.
خطوة وحدة بس اليوم: ارجع للحد الأدنى من عاداتك، وبس. وبكرا بنشوف.',
   'الفتور جزء من الطريق، مش نهايته. كل اللي ماشيين بيمرّوا بأيام تقيلة، وهاد طبيعي.
خطوة وحدة بس اليوم: ارجعي للحد الأدنى من عاداتك، وبس. وبكرا بنشوف.'),
  ('guilt',
   'الذنب بيرجّعك لله، مش بيبعدك عنه. ما تخلّي هالشعور يوقفك عن الطريق.
خطوة وحدة هلّأ: توبة بسيطة، وركعتين.',
   'الذنب بيرجّعك لله، مش بيبعدك عنه. ما تخلّي هالشعور يوقفك عن الطريق.
خطوة وحدة هلّأ: توبة بسيطة، وركعتين.'),
  ('quran_break',
   'ما في انقطاع بينسيك الطريق. مهما طالت المدة، الرجعة أسهل مما بتتخيّل.
خطوة وحدة بس اليوم: صفحة وحدة، أو آيات الأسبوع.',
   'ما في انقطاع بينسيكِ الطريق. مهما طالت المدة، الرجعة أسهل مما بتتخيّلي.
خطوة وحدة بس اليوم: صفحة وحدة، أو آيات الأسبوع.'),
  ('fajr',
   'المحاولة نفسها عبادة، حتى لو ما زبطت كل يوم. الفجر صعب على كتير ناس، وإنت مش لحالك.
خطوة صغيرة الليلة: حط المنبّه بعيد عن السرير، ونام أبكر بنص ساعة.',
   'المحاولة نفسها عبادة، حتى لو ما زبطت كل يوم. الفجر صعب على كتير ناس، وإنتِ مش لحالك.
خطوة صغيرة الليلة: حطي المنبّه بعيد عن السرير، ونامي أبكر بنص ساعة.'),
  ('return',
   'رجعت، وهاد أهم من كل اللي فاتك.
ما رح نحكي عن الأيام اللي راحت. اللي زرعته لسا هون، والعدّاد ما رجع صفر.
خطوة وحدة بس اليوم: صلاتك بوقتها، وصفحة قرآن. وبكرا بنشوف.',
   'رجعتي، وهاد أهم من كل اللي فاتك.
ما رح نحكي عن الأيام اللي راحت. اللي زرعتيه لسا هون، والعدّاد ما رجع صفر.
خطوة وحدة بس اليوم: صلاتك بوقتها، وصفحة قرآن. وبكرا بنشوف.'),
  ('after_ramadan',
   'الخير اللي اتعودت عليه ما بيروح بيوم. رمضان خلص، بس الطريق مكمّل.
خطوة وحدة: خلّي معك عادة وحدة بس، وصيام الست.',
   'الخير اللي اتعودتي عليه ما بيروح بيوم. رمضان خلص، بس الطريق مكمّل.
خطوة وحدة: خلّي معكِ عادة وحدة بس، وصيام الست.')
on conflict (topic) do nothing;
