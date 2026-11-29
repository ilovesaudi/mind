# ذاكرتي — mind.qatif.link

تطبيق خرائط ذهنية عربي (صفحة واحدة، بلا اعتماديات تشغيل).

## البنية
- `src/zakerati.html`: مصدر التطبيق الكامل (يُعدَّل هنا).
- `build_site.py`: يبني النسخة المستقلة إلى `site/` (index.html وملف التثبيت وخدمة العمل وصفحات الخصوصية).
- `icons.js`: يولّد أيقونات PNG (يتطلب Playwright)؛ الأيقونات الحالية مرفوعة في `site/`.
- `Dockerfile` و`nginx.conf` و`security.conf`: صورة nginx التي تقدّم `site/` مع ترويسات الأمان.

## النشر
Coolify يبني `Dockerfile` عند كل push على `main` ويقدّم الموقع على المنفذ 80.

## التحديث
```
python3 build_site.py
git add -A && git commit -m "..." && git push
```
