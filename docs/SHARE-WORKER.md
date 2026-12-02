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
