# إطلاق الإنتاج

امشِ بالخطوات بالترتيب. ما تعمل deploy قبل ما تعدّي فحوصات ما قبل الإطلاق.

1. **تأكد من الحساب والربط**

   ```sh
   npx wrangler whoami
   npx supabase link --project-ref "<PRODUCTION_PROJECT_REF>"
   cat supabase/.temp/project-ref
   ```

   تأكد إن حساب Wrangler هو `subulteam` وإن الـ ref الظاهر هو مشروع الإنتاج، مش المعاينة.

2. **راجع الهجرات وطبّقها**

   ```sh
   npx supabase migration list --remote
   npx supabase db push --remote
   ```

   راجع القائمة قبل الدفع؛ لا تكمل إذا في هجرة مش متوقعة.

3. **طابق إعدادات Auth مع staging**

   من لوحة Supabase للإنتاج، انسخ إعدادات SMTP نفسها من staging، وخلي بيانات الدخول داخل لوحة التحكم فقط. حدّث قوالب البريد من الملفات المعتمدة في `supabase/templates/`، ومنها `magic_link.html`. اضبط OTP على 6 أرقام وصلاحية 3600 ثانية، وSite URL على `https://<REAL_DOMAIN>`، والـ redirect المسموح على `https://<REAL_DOMAIN>/start`. فعّل Turnstile وضع الـ secret key في إعداداته داخل لوحة Supabase، واضبط حدّ رسائل البريد على 100 بالساعة.

4. **اربط الدومين بعد شرائه**

   إذا صار الدومين جاهز، فكّ التعليق عن `routes` في `wrangler.jsonc` وحط الدومين الحقيقي بدل `<REAL_DOMAIN>`، بدون `https://`. أضف الدومين لقائمة Hostnames في Turnstile، واضبط Supabase Site URL والـ redirect المسموح على `https://<REAL_DOMAIN>` و`https://<REAL_DOMAIN>/start`. إذا ما انشرى الدومين، خلّي الإعداد معلّق.

5. **أدخل كتالوج الإنتاج**

   قبل التنفيذ، تأكد من اسم المشروع في لوحة Supabase إنه مشروع الإنتاج. افتح SQL Editor وانسخ من `supabase/seed.sql` الأسطر 1–43 فقط ثم نفّذها. لا تنفّذ أي شيء بعد السطر 43؛ اللي بعده fixture محلي للأوراد.

6. **اعتمد المحتوى اللي وافق عليه المراجع فقط**

   نفّذ SQL من Supabase SQL Editor، ولكل صف وافق عليه المراجع بدّل القيمة بمفتاح ذلك الصف وحده. لا تشغّل تحديثًا بلا شرط `where`، ولا تعتمد كل الصفوف دفعة وحدة.

   ```sql
   -- مثال لعادة واحدة وافق عليها المراجع:
   update public.habits
   set approved = true
   where id = '<REVIEWER_APPROVED_HABIT_ID>'
     and approved = false;
   ```

   لباقي الجداول استخدم مفتاح الصف المحدد: `daily_messages.day_index` أو `public_texts.key` أو `curriculum_weeks.week_no` أو `kahf_verses.verse_number` أو `stumble_messages.topic`.

7. **عيّن أول admin**

   من Supabase SQL Editor، وبعد التأكد إن الحساب موجود وإن الـ UUID صحيح:

   ```sql
   update public.profiles
   set role = 'admin'
   where id = '<FIRST_ADMIN_AUTH_USER_UUID>'::uuid
     and role = 'participant'
   returning id;
   ```

8. **جهّز القيم وانشر**

   أضف الأسماء التالية إلى `.env.production`، وحط القيم محليًا بدون إرسالها أو حفظها في Git:

   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `VITE_TURNSTILE_SITE_KEY`
   - `VITE_CF_BEACON_TOKEN`
   - `VITE_VAPID_PUBLIC_KEY`
   - `VITE_GOOGLE_SIGN_IN`

   ابنِ الإنتاج وافحصه قبل النشر. أمر النشر نفسه يشغّل فحص الإنتاج قبل `wrangler deploy`:

   ```sh
   npm run build:production
   npm run preflight -- --mode production
   npm run deploy:production
   ```

   أمر الفحص يستخدم ref الموجود في `supabase/.temp/project-ref`. ولتشغيله مع ref صريح:

   ```sh
   npm run preflight -- --ref "<PRODUCTION_PROJECT_REF>" --mode production
   ```

9. **جرّب بعد النشر**

   - سجّل دخول بحساب تجريبي.
   - كمّل onboarding.
   - افتح `/today` وتأكد إن تسجيل اليوم شغال.
   - جرّب الورد وإتمامه.
   - افتح بطاقة القصة وجرّب تنزيلها أو مشاركتها.

   إذا ظهر خلل، ارجع عن آخر deployment:

   ```sh
   npx wrangler rollback
   ```
