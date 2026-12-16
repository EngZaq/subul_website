-- DRAFT habit catalog from the concept doc. Every habit stays `approved = false` (hidden from
-- participants) until the sharia reviewer approves it. Approve with:
--   update public.habits set approved = true where id = '...';
insert into public.habits (id, name_ar, sort, is_private) values
  ('quran',       'القرآن',            1, false),
  ('adhkar',      'الأذكار',           2, false),
  ('sunan',       'السنن',             3, false),
  ('qiyam',       'القيام',            4, false),
  ('fasting',     'الصيام',            5, false),
  ('dua',         'الدعاء',            6, false),
  ('ilm',         'العلم',             7, false),
  ('sadaqa',      'الصدقة',            8, false),
  ('birr',        'بر الوالدين',       9, false),
  ('leave_habit', 'عادة بدي أتركها',  10, true)
on conflict (id) do nothing;

insert into public.habit_levels (habit_id, level, label_ar) values
  ('quran', 0, 'آية واحدة بتدبّر'), ('quran', 1, 'صفحة يوميًا'), ('quran', 2, '5 صفحات'), ('quran', 3, 'جزء (20 صفحة)'),
  ('adhkar', 0, 'ذكر واحد بعد صلاة واحدة'), ('adhkar', 1, 'أذكار بعد كل الصلوات'), ('adhkar', 2, '+ أذكار الصباح والمساء'), ('adhkar', 3, '+ أذكار النوم و100 استغفار'),
  ('sunan', 0, 'ركعتا الفجر'), ('sunan', 1, '+ الوتر'), ('sunan', 2, 'السنن الرواتب الـ12'), ('sunan', 3, '+ الضحى'),
  ('qiyam', 0, 'ركعتان قبل النوم'), ('qiyam', 1, '4 ركعات'), ('qiyam', 2, 'ركعتان في الثلث الأخير'), ('qiyam', 3, '8 ركعات'),
  ('fasting', 0, 'يوم كل أسبوعين'), ('fasting', 1, 'يوم بالأسبوع'), ('fasting', 2, 'الاثنين والخميس'), ('fasting', 3, '+ الأيام البيض'),
  ('dua', 0, 'دعاء واحد بحضور قلب'), ('dua', 1, 'وقت ثابت يوميًا'), ('dua', 2, '+ بين الأذان والإقامة'), ('dua', 3, '+ دعاء لغيرك بظهر الغيب'),
  ('ilm', 0, '5 دقائق استماع'), ('ilm', 1, 'درس قصير يوميًا'), ('ilm', 2, '+ كتاب صغير بالشهر'), ('ilm', 3, '+ حلقة أسبوعية'),
  ('sadaqa', 0, 'أي مبلغ بالأسبوع'), ('sadaqa', 1, 'يومية ولو قليلة'), ('sadaqa', 2, '+ صدقة خفية بالشهر'), ('sadaqa', 3, '+ كفالة مشتركة'),
  ('birr', 0, 'كلمة طيبة يوميًا'), ('birr', 1, 'خدمة يومية'), ('birr', 2, '+ وقت خاص أسبوعيًا'), ('birr', 3, '+ دعاء يومي لهما'),
  ('leave_habit', 0, 'يوم بدونها')
on conflict (habit_id, level) do nothing;

insert into public.collective_goals (id, title_ar, unit_ar, target, daily_cap, active) values
  ('khatma', 'ختمة جماعية قبل رمضان', 'صفحة', 604000, 40, false)
on conflict (id) do nothing;

-- Public texts (welcome page, letter from Subul). Pending review: the reviewer approves these with
--   update public.public_texts set approved = true where key = '...';
insert into public.public_texts (key, body_m, body_f, source) values
  ('welcome_principle', 'أحبُّ الأعمالِ إلى اللهِ أدومُها وإن قلّ', null, 'متفق عليه'),
  ('subul_letter',
   'أهلًا فيك. هالرحلة مش امتحان، ومش مطلوب منك تصير شخص ثاني بيوم. خطوة صغيرة كل يوم، وبنبلش من مكانك إنت.',
   'أهلًا فيكِ. هالرحلة مش امتحان، ومش مطلوب منكِ تصيري شخص ثاني بيوم. خطوة صغيرة كل يوم، وبنبلش من مكانك إنتِ.',
   null)
on conflict (key) do nothing;

-- Local-only, non-religious fixture for the shared-ward page and E2E flow.
insert into public.wards (slug, title, description, ward_date, video_url, published) values (
   'ward-local-preview',
   'ورد تجريبي محلي',
   'هذا مثال تجريبي محلي لاختبار الصفحة فقط.',
   (now() at time zone 'Asia/Amman')::date,
   'https://example.com/ward-preview',
   true
)
on conflict (slug) do update set
   title = excluded.title,
   description = excluded.description,
   ward_date = excluded.ward_date,
   video_url = excluded.video_url,
   published = excluded.published;
