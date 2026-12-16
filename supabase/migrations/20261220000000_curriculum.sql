-- M10: the 11-week Al-Kahf curriculum, its verses, and each person's «عملته» mark.
create table public.curriculum_weeks (
  week_no smallint primary key check (week_no between 1 and 11),
  starts_on date not null unique,
  ayah_from smallint not null check (ayah_from between 1 and 110),
  ayah_to smallint not null check (ayah_to between 1 and 110),
  theme text not null check (char_length(theme) <= 200),
  hadith_ref text not null check (char_length(hadith_ref) <= 200),
  hadith_text text not null check (char_length(hadith_text) <= 2000),
  challenge_regular text not null check (char_length(challenge_regular) <= 300),
  challenge_advanced text not null check (char_length(challenge_advanced) <= 300),
  review_question text not null check (char_length(review_question) <= 300),
  approved boolean not null default false,
  check (ayah_from <= ayah_to)
);

create table public.kahf_verses (
  verse_number smallint primary key check (verse_number between 1 and 110),
  text_uthmani text not null,
  approved boolean not null default false
);

create table public.curriculum_done (
  user_id uuid not null references public.profiles (id) on delete cascade,
  week_no smallint not null references public.curriculum_weeks (week_no),
  done_at timestamptz not null default now(),
  primary key (user_id, week_no)
);

alter table public.curriculum_weeks enable row level security;
alter table public.kahf_verses enable row level security;
alter table public.curriculum_done enable row level security;
revoke all on public.curriculum_weeks, public.kahf_verses, public.curriculum_done from anon, authenticated;

create policy curriculum_weeks_select on public.curriculum_weeks for select to authenticated
  using (approved or (select public.is_admin()));
create policy curriculum_weeks_admin_write on public.curriculum_weeks for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select, insert, update, delete on public.curriculum_weeks to authenticated;

-- The verse text is never edited from the app: admins may only flip `approved`.
create policy kahf_verses_select on public.kahf_verses for select to authenticated
  using (approved or (select public.is_admin()));
create policy kahf_verses_admin_approve on public.kahf_verses for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select, update (approved) on public.kahf_verses to authenticated;

create policy curriculum_done_own on public.curriculum_done for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.curriculum_done to authenticated;

-- Seeded from the team's plan, «جدول المنهج». All pending the reviewer.
insert into public.curriculum_weeks
  (week_no, starts_on, ayah_from, ayah_to, theme, hadith_ref, hadith_text,
   challenge_regular, challenge_advanced, review_question)
values
  (1, '2026-12-24', 1, 8, 'الدنيا زينة واختبار', 'الأربعين النووية، الحديث 1',
   'إنما الأعمال بالنيات', 'اكتب نيتك من الرحلة بسطر', 'جدّد نيتك قبل 3 عبادات كل يوم',
   'ليش بدك تتغير هالمرة؟'),
  (2, '2026-12-31', 9, 16, 'فتية آمنوا وزدناهم هدى', 'الأربعين النووية، الحديث 38',
   'وما يزال عبدي يتقرب إليّ بالنوافل', 'ركعتين نافلة كل يوم', 'السنن الرواتب كاملة',
   'أي نافلة حسيت إنها قربتك أكثر؟'),
  (3, '2027-01-07', 17, 22, 'الثبات، والله بيحفظ اللي لجأله', 'الأربعين النووية، الحديث 21',
   'قل آمنت بالله ثم استقم', 'وردك بوقت ثابت كل يوم', 'وقيام ليلتين بالأسبوع',
   'شو أكثر اشي بيهز ثباتك؟'),
  (4, '2027-01-14', 23, 31, '«إلا أن يشاء الله» والصحبة الصالحة', 'الأربعين النووية، الحديث 13',
   'حتى يحب لأخيه ما يحب لنفسه', 'ادعُ لصاحب بظهر الغيب كل يوم', 'وصِل حدا انقطعت عنه',
   'مين الصاحب اللي بيقرّبك من الله؟'),
  (5, '2027-01-21', 32, 44, 'صاحب الجنتين: النعمة والغرور', 'الأربعين النووية، الحديث 31',
   'ازهد في الدنيا يحبك الله', 'اكتب نعمة وحدة كل يوم', 'وصدقة خفية',
   'وين ممكن تغترّ بنعمة عندك؟'),
  (6, '2027-01-28', 45, 49, 'مثل الدنيا كالنبات، والباقيات الصالحات', 'الأربعين النووية، الحديث 23',
   'الطهور شطر الإيمان', '100 تسبيحة كل يوم', 'وصيام اثنين أو خميس',
   'شو اللي «بيضل» من يومك؟'),
  (7, '2027-02-04', 50, 59, 'الرجوع قبل ما يفوت الوقت', 'الأربعين النووية، الحديث 18',
   'وأتبع السيئة الحسنة تمحها', 'اترك شغلة وحدة بتبعدك عن الله', 'وصيام يومين من شعبان',
   'شو الشي اللي لازم ترجع عنه قبل رمضان؟'),
  (8, '2027-02-11', 60, 70, 'موسى بيطلب العلم', 'الأربعين النووية، الحديث 36',
   'من سلك طريقًا يلتمس فيه علمًا', 'صفحة تفسير كل يوم', 'وجزء قرآن كل يوم',
   'شو تعلمت هالأسبوع وغيّر فيك؟'),
  (9, '2027-02-18', 71, 82, 'حكمة الأقدار اللي ما بنفهمها', 'الأربعين النووية، الحديث 19',
   'احفظ الله يحفظك', 'يوم كامل بدون شكوى', 'وقيام كل ليلة',
   'موقف ما فهمته، وطلع خير؟'),
  (10, '2027-02-25', 83, 98, 'ذو القرنين: القوة بخدمة الخير', 'الأربعين النووية، الحديث 17',
   'إن الله كتب الإحسان على كل شيء', 'عمل خير خفي كل يوم', 'وتفطير صائم',
   'كيف استعملت قوتك أو وقتك للخير؟'),
  (11, '2027-03-04', 99, 110, 'الخاتمة: العمل الصالح والإخلاص', 'الأربعين النووية، الحديث 42',
   'يا ابن آدم إنك ما دعوتني ورجوتني', 'دعاء العشر الأواخر كل ليلة', 'وقيام العشر كاملة',
   'شو بدك تكمل فيه بعد رمضان؟')
on conflict (week_no) do nothing;
