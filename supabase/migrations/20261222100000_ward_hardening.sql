update public.ward_completions
set university = null
where university is not null
  and university not in (
    'الجامعة الأردنية',
    'جامعة اليرموك',
    'جامعة مؤتة',
    'جامعة العلوم والتكنولوجيا الأردنية',
    'الجامعة الهاشمية',
    'جامعة آل البيت',
    'جامعة البلقاء التطبيقية',
    'جامعة الطفيلة التقنية',
    'جامعة الحسين بن طلال',
    'الجامعة الألمانية الأردنية',
    'جامعة العلوم الإسلامية العالمية',
    'جامعة الأميرة سمية للتكنولوجيا',
    'جامعة عمان الأهلية',
    'جامعة العلوم التطبيقية الخاصة',
    'جامعة فيلادلفيا',
    'جامعة البترا',
    'جامعة الزيتونة الأردنية',
    'جامعة عمان العربية',
    'جامعة الشرق الأوسط',
    'جامعة الإسراء',
    'جامعة الزرقاء',
    'جامعة إربد الأهلية',
    'جامعة جرش',
    'جامعة جدارا',
    'جامعة عجلون الوطنية',
    'الجامعة الأمريكية في مادبا',
    'الجامعة العربية المفتوحة - الأردن',
    'جامعة الحسين التقنية',
    'جامعة العقبة للتكنولوجيا',
    'جامعة ابن سينا للعلوم الطبية'
  );

alter table public.ward_completions
  add constraint ward_completions_university_allowlist_check
  check (
    university is null
    or university in (
      'الجامعة الأردنية',
      'جامعة اليرموك',
      'جامعة مؤتة',
      'جامعة العلوم والتكنولوجيا الأردنية',
      'الجامعة الهاشمية',
      'جامعة آل البيت',
      'جامعة البلقاء التطبيقية',
      'جامعة الطفيلة التقنية',
      'جامعة الحسين بن طلال',
      'الجامعة الألمانية الأردنية',
      'جامعة العلوم الإسلامية العالمية',
      'جامعة الأميرة سمية للتكنولوجيا',
      'جامعة عمان الأهلية',
      'جامعة العلوم التطبيقية الخاصة',
      'جامعة فيلادلفيا',
      'جامعة البترا',
      'جامعة الزيتونة الأردنية',
      'جامعة عمان العربية',
      'جامعة الشرق الأوسط',
      'جامعة الإسراء',
      'جامعة الزرقاء',
      'جامعة إربد الأهلية',
      'جامعة جرش',
      'جامعة جدارا',
      'جامعة عجلون الوطنية',
      'الجامعة الأمريكية في مادبا',
      'الجامعة العربية المفتوحة - الأردن',
      'جامعة الحسين التقنية',
      'جامعة العقبة للتكنولوجيا',
      'جامعة ابن سينا للعلوم الطبية'
    )
  );

alter table public.wards
  add constraint wards_slug_length_check
  check (char_length(slug) between 3 and 40);

drop policy wards_public_read on public.wards;
create policy wards_public_read on public.wards for select to anon
  using (
    published
    and ward_date <= (now() at time zone 'Asia/Amman')::date
  );

drop policy wards_authenticated_read on public.wards;
create policy wards_authenticated_read on public.wards for select to authenticated
  using (
    (select public.is_admin())
    or (
      published
      and ward_date <= (now() at time zone 'Asia/Amman')::date
    )
  );
