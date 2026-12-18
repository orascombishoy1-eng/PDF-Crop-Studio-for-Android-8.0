# PDF Crop Studio — قَصّ ستوديو PDF

عارض ملفات PDF احترافي ونظام قص دقيق متعدد الأدوات، مُجهّز بالكامل للرفع على **GitHub** والبناء التلقائي لتطبيق **Android APK** يعمل على **أجهزة التابلت بنظام Android 8.0 (API 26) بدون الحاجة لأي تحديثات من Google أو متجر Google Play**.

## أهم التعديلات لدعم Android 8.0 بدون تحديثات Google
- **توافق كامل مع WebView 60/61**:
  - بناء JavaScript بنسختين عبر `@vitejs/plugin-legacy` (`targets: Android >= 6, Chrome >= 60`) بالإضافة إلى `build.target: chrome60` لضمان عمل التطبيق على أي إصدار WebView مدمج من Android 8.0.
  - استبدال `pdfjs-dist` v6 بإصدار **PDF.js Legacy 2.16.105** مع Worker كلاسيكي غير-module (`/pdf.worker.min.js`).
  - استخدام **Tailwind CSS 3.4** مع Autoprefixer وإضافات PostCSS تلقائية لإضافة بدائل `vh` قبل `dvh` و`overflow: hidden` قبل `overflow: clip` و`grid-gap` قبل `gap` وخصائص RTL/LTR التقليدية لمتصفح Chrome 60.
  - Polyfills مدمجة في `src/polyfills/legacyPolyfills.ts` لـ `AbortController` و`Blob.arrayBuffer`/`Blob.text` و`Promise.finally`/`allSettled`/`withResolvers` و`Object.hasOwn` و`replaceAll` و`globalThis`.
- **العمل بالكامل بدون خدمات Google**:
  - جميع ملفات التطبيق وPDF.js مدمجة داخل ملف الـ APK للعمل **Offline** بدون إنترنت.
  - تهيئة Google Drive / Firebase محمية بـ `try/catch` بحيث لا تتعطل الشاشة أو تتوقف عند عدم وجود خدمات Google.
  - تعطيل Service Worker داخل تطبيق الأندرويد لأن الملفات محلية بالفعل داخل الـ APK.
- **تهيئة Android 8.0 (API 26) الأصلية**:
  - `minSdkVersion = 24` و `minWebViewVersion = 55` في `capacitor.config.ts` حتى لا يرفض التطبيق الفتح على WebView قديم.
  - تفعيل `android:largeHeap="true"` و`android:hardwareAccelerated="true"` لتفادي نفاد الذاكرة عند قص الصفحات بدقة عالية.
  - حفظ الملفات المصدّرة مباشرة داخل `Downloads/PDF Crop Studio` على Android 8.0 (مع إذن التخزين `WRITE_EXTERNAL_STORAGE` حتى API 28)، مع بديل تلقائي عبر `FileProvider` ومشاركة النظام في حال عدم منح الإذن.
  - تعطيل `SafeBrowsing` داخل WebView على Android 8.0 لمنع محاولات الاتصال الإجبارية بخدمات Google.

## طريقة الرفع على GitHub وبناء الـ APK تلقائياً

1. **رفع المشروع على GitHub** (أو استخدام زر GitHub المباشر في AI Studio):
   ```bash
   git init
   git add .
   git commit -m "Prepare PDF Crop Studio for GitHub and Android 8.0 APK"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
   git push -u origin main
   ```
2. **تحميل ملف APK**:
   - افتح مستودعك على GitHub ثم اذهب إلى تبويب **Actions**.
   - ستجد سير العمل **Build Android 8.0+ APK** يعمل تلقائياً (أو اضغط **Run workflow**).
   - بعد اكتمال البناء، نزّل الملف `PDF-Crop-Studio-Android-8-APK` وفك الضغط لتحصل على `app-debug.apk`.
3. **التثبيت على تابلت Android 8.0**:
   - انقل ملف `app-debug.apk` للتابلت (USB أو ذاكرة خارجية).
   - افتح الملف واضغط **الإعدادات ← السماح من هذا المصدر** (Install unknown apps).
   - اضغط **تثبيت**. لا يحتاج التطبيق إلى Google Play أو أي تحديثات.

## الأوامر المحلية
```bash
npm install --legacy-peer-deps   # تثبيت الحزم
npm run dev                      # تشغيل بيئة التطوير
npm test                         # تشغيل اختبارات الوحدة
npm run lint                     # فحص TypeScript
npm run android:sync             # بناء الويب ومزامنة مشروع Android
```

للبناء المحلي عبر Android Studio أو الطرفية (JDK 21 + Android SDK):
```bash
cd android
./gradlew assembleDebug
```
سيظهر الملف في: `android/app/build/outputs/apk/debug/app-debug.apk`.
