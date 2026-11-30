# النيل جورمية — منيو إلكتروني

موقع React + Vite سريع. المنتجات والصور تُدار **من داخل الموقع** عبر لوحة التحكم، بدون لمس الكود.

## الملفات
```
src/App.jsx     واجهة الزبائن
src/Admin.jsx   لوحة التحكم (تُحمَّل فقط عند فتحها)
src/api.js      الاتصال بقاعدة البيانات
src/data.js     إعدادات المطعم (رقم واتساب، العنوان، الأسعار...)
src/menu.json   المنيو الافتراضي
supabase.sql    إعداد قاعدة البيانات
```

## الإعداد (مرة واحدة - حوالي ٥ دقائق)
1. أنشئ مشروعاً مجانياً على https://supabase.com
2. من **SQL Editor** الصق محتوى `supabase.sql` ثم **Run**.
3. من **Authentication → Users → Add user** أنشئ حساب المسؤول (بريد + كلمة سر).
   ثم من **Authentication → Sign In / Providers** عطّل **Allow new users to sign up** (مهم للأمان).
4. من **Project Settings → API** انسخ `Project URL` و `anon public key`.
5. (المفاتيح مضمّنة مسبقاً في المشروع - هذه الخطوة اختيارية) محلياً: انسخ `.env.example` إلى `.env` وضع القيمتين.
   على GitHub: Settings → Secrets and variables → Actions → **Variables** → أضف
   `VITE_SUPABASE_URL` و `VITE_SUPABASE_ANON_KEY`، ثم أعد النشر.
   (على Vercel/Netlify: أضفهما في Environment Variables.)

## الاستخدام
- افتح الموقع → صفحة «معلومات» → «لوحة تحكم المطعم» (أو اضغط ٥ مرات على الشعار).
- **المنتجات:** إضافة / تعديل / حذف، رفع صورة من الموبايل، السعر، الأحجام، متاح/غير متاح.
- **صور الموقع:** تغيير الغلاف والشعار.
- **أدوات:** زر «ابدأ التحسين» ينقل الصور القديمة لتخزينك ويصغّرها (مرة واحدة، يسرّع الموقع كثيراً).

## التشغيل محلياً
```
npm install
npm run dev
```
