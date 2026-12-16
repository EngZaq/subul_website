# SETUP.md — اللي بتجهّزه إنت قبل ما نبدأ

كل الحسابات **بإيميل سُبُل، مش إيميلك الشخصي**، وعلى كل حساب **تحقق بخطوتين (2FA)**.

## 1) الحسابات (حوالي 30 دقيقة)
- [ ] **GitHub:** منظمة (Organization) باسم سُبُل، وفيها مستودع **خاص (Private)** فاضي. فعّل 2FA.
- [ ] **Supabase:** مشروع جديد داخل منظمة باسم سُبُل، والمنطقة الأقرب للأردن. احفظ كلمة سر قاعدة البيانات بمكان آمن (مدير كلمات سر)، و**ما تبعتها لحدا، ولا لـClaude**.
- [ ] **Cloudflare:** حساب جديد. فعّل 2FA.
- [ ] **Turnstile:** من Cloudflare أنشئ Site جديد، وبيعطيك Site Key وSecret Key. الـSecret بنحطه بإعدادات Supabase بس.
- [ ] **Google Cloud:** مشروع جديد، وعبّي من اليوم الأول قسم Branding (الاسم والشعار) واطلب التحقق، لأنه ممكن ياخد كم يوم عمل. الـClient ID بنعمله سوا لأنه بحتاج رابط من Supabase.
- [ ] **Brevo:** حساب مجاني لإرسال إيميلات تسجيل الدخول (300 إيميل باليوم). إيميلات Supabase المدمجة للتجربة بس.
- [ ] **خط ثمانية:** نزّل ملفاته من الصفحة الرسمية، وما ترفعها بمكان عام للتحميل.

## 2) جهازك (لينكس)
```bash
sudo apt update && sudo apt install -y git curl
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/master/install.sh | bash
# افتح تيرمنال جديد
nvm install 22
curl -fsSL https://claude.ai/install.sh | bash
claude --version
```

## 3) المشروع
```bash
mkdir -p ~/projects && cd ~/projects
unzip ~/Downloads/ramadan-starter.zip -d ramadan && cd ramadan
git init && git add . && git commit -m "Starter kit: docs, schema, rules"
git remote add origin git@github.com:<منظمة-سبل>/<اسم-المستودع>.git
git push -u origin main
claude
```

## 4) أول رسالة لـClaude Code
> اقرأ CLAUDE.md وDESIGN.md وdocs/PRODUCT.md وdocs/BUILD_PLAN.md. بعدها ادخل وضع التخطيط (Plan mode)
> واعرض علي خطة M0 بالتفصيل قبل ما تكتب أي كود.

## 5) ملفات بنحتاجها منك
- [ ] الشعار SVG بأعلى جودة
- [ ] ملفات الخطوط، مع التأكد من رخصة استخدامها على موقع
- [ ] رقم أو اسم المراجع الشرعي اللي بيعتمد قائمة العادات والنصوص
- [ ] الاسم النهائي للمشروع (أو اسم مؤقت)

## 6) مفاتيح M6 للتذكيرات
- [ ] ولّد زوج VAPID بشكل آمن؛ خزّن JSON الخاص به داخل سر Supabase اسمه `VAPID_KEYS_JSON`.
- [ ] ضَع مفتاح التطبيق العام فقط في `VITE_VAPID_PUBLIC_KEY`.
- [ ] ضَع عنوان التواصل في سر `VAPID_CONTACT` بصيغة `mailto:...@subul.org`.
- [ ] فعّل Edge Function باسم `reminders` وسجّل Cron كل 15 دقيقة يستدعيها.
- [ ] خزّن سرًا عشوائيًا طويلًا باسم `REMINDER_CRON_SECRET` في Supabase.
- [ ] اجعل Cron يرسل الترويسة `x-subul-cron-secret` بقيمة هذا السر نفسه. لا تضعه في الواجهة أو Git.

## ممنوعات
- ما بترفع ملف `.env` على GitHub أبدًا.
- ما بتلصق أي مفتاح سري بأي محادثة.
- ما بتعطي صلاحية مسؤول لأي حدا غير الشخص الثاني المتفق عليه.
