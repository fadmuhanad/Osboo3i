# أُسبوعي

مخطط أسبوعي عربي: مهام الأسبوع كاملة قدامك، أوقات الأذان والإقامة، التاريخ الهجري، والأيام الفاضلة.
بدون build: ملفات HTML/CSS/JS عادية تشتغل مباشرة على GitHub Pages.

## 1) النشر على GitHub Pages
1. أنشئ Repository جديد وارفع محتويات هذا المجلد في جذره.
2. Settings ← Pages ← Source: Deploy from a branch ← main / (root).
3. الرابط يكون: `https://USERNAME.github.io/REPO/`

## 2) تفعيل المزامنة (Firebase)
1. console.firebase.google.com ← Add project.
2. Build ← Authentication ← Sign-in method ← فعّل **Google**.
3. Authentication ← Settings ← Authorized domains ← أضف `USERNAME.github.io`.
4. Build ← Firestore Database ← Create database (Production mode).
5. Firestore ← Rules ← الصق محتوى `firestore.rules` ← Publish.
6. Project settings ← Your apps ← أضف Web app ← انسخ الإعدادات للملف `firebase-config.js`.

بدون الخطوة 6 التطبيق يشتغل عادي ويحفظ على الجهاز فقط.

## 3) تثبيته كتطبيق
- آيفون: Safari ← مشاركة ← Add to Home Screen.
- أندرويد: Chrome ← Install app.

## ملاحظات
- تعديل ملفات الكاش: غيّر `usbooei-v1` في `sw.js` إلى v2 كل ما حدّثت الملفات، عشان يوصل التحديث للمستخدمين.
- البيانات كلها في مستند واحد لكل مستخدم (حد Firestore 1MB للمستند)؛ يكفي لسنوات، ولو كبرت نقسمها شهرياً.
- المزامنة آخر تعديل يفوز على مستوى الحساب كامل.
- أوقات الصلاة محسوبة داخل التطبيق بطريقة أم القرى، وفواصل الإقامة تقريبية.
