# اختبارات (Playwright)

تشغيل من داخل هذا المجلد: `cd tests` ثم `node <ملف>.js`

الإعداد مرة واحدة: `npm i playwright` ثم `npx playwright install chromium`، وأنشئ المجلدات: `mkdir shots out imp svgout`

| الملف | ماذا يختبر |
|---|---|
| `sync.js` | مزامنة جهازين (يحاكي db وuser) |
| `imp.js`, `xm.js` | الاستيراد: ملف ذاكرتي وXMind وFreeMind وOPML وملفات خبيثة |
| `exp3.js`, `svgt.js` | التصدير: PNG وPDF وMarkdown وCSV وJSON وSVG |
| `rich.js`, `n13.js`, `pro.js`, `fold.js`, `rel.js` | محتوى العقد والبحث والمجلدات والعلاقات |
| `deep.js`, `nest.js`, `newt.js`, `sum.js`, `fin.js` | القوالب، والمستويات العميقة، والملخصات |

بعد أي تعديل على `src/zakerati.html`: استخرج السكربت وتحقق من الصياغة بـ `node --check` (درس تعلمناه: تعليق `//` داخل سطر قد يبتلع الكود).
