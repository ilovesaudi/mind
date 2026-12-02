# إعداد الحسابات والمزامنة (Firebase + دخول Google)

الكود جاهز ومجرّب على محاكي Firebase. يُفعَّل بوضع إعداد المشروع في `src/firebase-config.json` ثم `python3 build_site.py` (وبناء الحزمة `cd tools/fb && npm i && node build.js` عند تغيير المحوّل) ثم commit وpush.

## خطوات مشروع Firebase (يجريها مالك الحساب)
1. https://console.firebase.google.com ثم **Add project**، اسم مثل `mind-qatif`، وعطّل Google Analytics، ثم Create.
2. **Build ثم Authentication ثم Get started ثم Sign-in method ثم Google ثم Enable**، واختر بريد الدعم ثم Save.
3. **Authentication ثم Settings ثم Authorized domains ثم Add domain** وأضف `mind.qatif.link`.
4. **Build ثم Firestore Database ثم Create database**، الموقع الأقرب (مثل me-central2)، وضع **Production**.
5. **Firestore ثم Rules**: الصق محتوى `firestore.rules` من هذا المستودع ثم **Publish**.
6. **Project settings (الترس) ثم General ثم Your apps ثم Web (</>)**: سجّل تطبيقاً باسم `mind` دون Hosting، وانسخ كائن `firebaseConfig` وأرسله (قيم عامة وليست أسراراً).

## للاستخدام الشخصي: قصر الدخول على حسابك فقط
بدّل قاعدة الخرائط في الخطوة 5 بهذه (ضع بريد Gmail الذي ستدخل به، ويمكن إضافة أكثر من بريد):
```
match /users/{uid}/maps/{mapId} {
  allow read, write: if request.auth != null && request.auth.uid == uid
    && request.auth.token.email in ['YOUR-EMAIL@gmail.com'];
}
```
بهذا لا يستطيع أي حساب آخر تخزين أو قراءة أي بيانات حتى لو سجّل الدخول.

## بعد التفعيل (اختياري، يُنصح به)
في Google Cloud Console ثم APIs & Services ثم Credentials: قيّد مفتاح الويب بمرجع HTTP هو `https://mind.qatif.link/*`.

## هيكل البيانات
`users/{uid}/maps/{mapId}` حقول الوثيقة: title وtemplate وpalette وfolder وtags وtree (نص JSON) وupdatedAt، ووثيقة `_meta` للمجلدات. القواعد تسمح لكل مستخدم بخرائطه فقط.

## اختبار المحاكي
```
cd /tmp && npm i firebase-tools   # مرة واحدة
firebase emulators:start --only auth,firestore --project demo-mind   # مع firebase.json يشير إلى firestore.rules
SITE_OUT=/tmp/testsite FB_CONFIG=test-config.json python3 build_site.py && cp site/fb.js /tmp/testsite/
node tests/serve.js /tmp/testsite 8098 --emu &
cd tests && node fbsync.js
```

## نسخة احتياطية إلى Google Drive (مرة واحدة)
الزر «نسخة احتياطية إلى Google Drive» (القائمة، والرئيسية، وشريط المجلد) يرفع ملف zip إلى مجلد باسم «ذاكرتي - نسخ احتياطية» في Drive الخاص بك، بصلاحية `drive.file` فقط (يرى الموقع الملفات التي ينشئها هو فقط، لا بقية ملفاتك).
1. https://console.cloud.google.com ثم اختر مشروع Firebase نفسه (`mind-qatif`).
2. **APIs & Services ثم Library ثم Google Drive API ثم Enable**.
3. عند أول ضغطة تظهر نافذة Google تطلب الإذن؛ وافق. (إن ظهر تحذير «تطبيق غير موثّق» فمن «Advanced» اختر المتابعة، لأن الصلاحية محدودة بملفات التطبيق.)
4. إن كانت شاشة الموافقة OAuth consent screen في وضع Testing فأضف بريدك ضمن Test users.

## مشاركة الخرائط برابط (مرة واحدة)
ميزة «مشاركة بالرابط» تحتاج قاعدة جديدة في Firestore. في Firebase Console ← Firestore Database ← Rules، انسخ محتوى ملف `firestore.rules` كاملاً (أو أضف الكتلة التالية قبل قاعدة المنع العامة) ثم اضغط Publish:

```
match /shares/{sid} {
  allow get: if resource.data.exp == 0 || resource.data.exp > request.time.toMillis();
  allow list: if false;
  allow create: if request.auth != null && request.resource.data.owner == request.auth.uid;
  allow update: if request.auth != null && resource.data.owner == request.auth.uid && request.resource.data.owner == request.auth.uid;
  allow delete: if request.auth != null && resource.data.owner == request.auth.uid;
}
```
- كل رابط وثيقة `shares/<معرّف عشوائي 16 حرفاً>`؛ من يملك المعرّف فقط يقرؤها، ولا يمكن سرد الوثائق.
- مع كلمة المرور يُرفع نص مشفّر فقط. بدونها يكون المحتوى مقروءاً لكل من يملك الرابط (وللمشرف على Firestore).
- حجم الوثيقة الأقصى نحو 1MB، فالخرائط الكبيرة بالصور تحتاج إخفاء الصور.
