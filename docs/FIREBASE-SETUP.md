# إعداد الحسابات والمزامنة (Firebase + دخول Google)

الكود جاهز ومجرّب على محاكي Firebase. يُفعَّل بوضع إعداد المشروع في `src/firebase-config.json` ثم `python3 build_site.py` (وبناء الحزمة `cd tools/fb && npm i && node build.js` عند تغيير المحوّل) ثم commit وpush.

## خطوات مشروع Firebase (يجريها مالك الحساب)
1. https://console.firebase.google.com ثم **Add project**، اسم مثل `mind-qatif`، وعطّل Google Analytics، ثم Create.
2. **Build ثم Authentication ثم Get started ثم Sign-in method ثم Google ثم Enable**، واختر بريد الدعم ثم Save.
3. **Authentication ثم Settings ثم Authorized domains ثم Add domain** وأضف `mind.qatif.link`.
4. **Build ثم Firestore Database ثم Create database**، الموقع الأقرب (مثل me-central2)، وضع **Production**.
5. **Firestore ثم Rules**: الصق محتوى `firestore.rules` من هذا المستودع ثم **Publish**.
6. **Project settings (الترس) ثم General ثم Your apps ثم Web (</>)**: سجّل تطبيقاً باسم `mind` دون Hosting، وانسخ كائن `firebaseConfig` وأرسله (قيم عامة وليست أسراراً).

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
