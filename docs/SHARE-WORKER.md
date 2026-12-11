# معاينة روابط المشاركة (Cloudflare Worker)

تطبيقات المراسلة تقرأ بطاقة المعاينة من الخادم ولا ترى ما بعد `#`، فلذلك يمر رابط المشاركة بعنوان قصير
`https://s.qatif.link/<المعرّف>/<اسم-الخريطة>` يخدمه Worker صغير (`tools/share-worker/worker.js`):
يقرأ وثيقة المشاركة من Firestore (قراءة عامة تسمح بها القواعد)، ويرد بصفحة فيها اسم الخريطة ووصفها وصورتها المصغرة،
ثم يحوّل الزائر إلى `https://mind.qatif.link/#s/<المعرّف>`. الروابط المحمية بكلمة مرور تظهر ببطاقة عامة 🔒 دون اسم أو صورة.
لا أسرار ولا مفاتيح في الـ Worker.

## النشر (مرة واحدة، من لوحة Cloudflare)
1. dash.cloudflare.com ← **Workers & Pages** ← **Create** ← **Start with Hello World** ← الاسم `mind-share` ← **Deploy**.
2. **Edit code**: احذف الكود كله والصق محتوى `tools/share-worker/worker.js` ← **Deploy**.
3. من صفحة الـ Worker: **Settings** ← **Domains & Routes** ← **Add** ← **Custom domain** ← اكتب `s.qatif.link` ← أضِف.
   (ينشئ Cloudflare سجل DNS وشهادة تلقائياً.)
4. بعد أن يرد `https://s.qatif.link/abcdefghij` بصفحة، يُضبط ثابت `SHARE_HOST` في `src/zakerati.html` إلى `https://s.qatif.link`.

## الاختبار
`node tests/share_worker.mjs` (يحاكي Firestore). وتحقق يدوي: ألصق رابط مشاركة في آيمسج أو واتساب وانتظر ظهور البطاقة
(التطبيقات تحتفظ بالمعاينة القديمة؛ جرّب رابطاً جديداً).

## مسارا معاينة الروابط (بطاقة الويب داخل العقدة)
نفس الـ Worker يخدم مسارين إضافيين يستعملهما التطبيق لجلب معاينة أي موقع (العنوان والوصف والصورة):
- `GET /p?u=<رابط>` ← JSON: `{t,d,i,h}`.
- `GET /pi?u=<رابط صورة>` ← بايتات الصورة (لتصغيرها داخل التطبيق).

يقبلان الطلبات فقط من `https://mind.qatif.link` (و`http://localhost:8080` للتجربة)، ويرفضان العناوين الداخلية (IP، localhost، .local…).
`node tests/link_preview_worker.mjs` يختبرهما.

### تعليمات للجلسة التي تنشر الـ Worker (متصفح سحابي)
1. يسجّل المستخدم دخوله إلى Cloudflare بنفسه (لا تُرسل كلمات مرور أو رموز في المحادثة).
2. نفّذ خطوات «النشر» أعلاه حرفياً (الـ Worker `mind-share`، لصق `tools/share-worker/worker.js` كاملاً، دومين مخصص `s.qatif.link`).
3. تحقق: `https://s.qatif.link/abcdefghij` يرد بصفحة، و`curl -H "Origin: https://mind.qatif.link" "https://s.qatif.link/p?u=https://adhan.qatif.link/"` يرد JSON فيه `t` و`i`، وبدون Origin يرد 403.
4. أعد للمطوّر عنوان الـ Worker الفعلي ليُضبط `SHARE_HOST` في `src/zakerati.html`.

## الحالة
- نُشر الـ Worker `mind-share` على `https://s.qatif.link` (2026-12-11)، وضُبط `SHARE_HOST` في التطبيق. الاحتياطي: `https://mind-share.ilovesaudi2030.workers.dev`.
- لم يُجرَّب بعد برابط مشاركة حقيقي (البطاقة والصورة المصغرة والخريطة المحمية).

## YouTube (تحديث 2026-12-11)
صفحات يوتيوب ترفض الطلبات من الخوادم، فصار الـ Worker يقرأ روابط `youtube.com` / `youtu.be` عبر oEmbed (العنوان واسم القناة وصورة الفيديو). **يلزم إعادة نشر الـ Worker** (`worker.js`) ليظهر العنوان. بدون ذلك يعمل التطبيق بصورة الفيديو فقط (تُؤخذ من معرّف الفيديو).
