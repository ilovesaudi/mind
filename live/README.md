# live.qatif.link

فاحص البث المباشر لقنوات يوتيوب (واجهة + `/api/live?channel=@name`).

## التشغيل
    cd live
    docker build -t qatif-live .
    docker run -d --restart=always -p 127.0.0.1:8000:8000 qatif-live

## الدومين
1. أضف سجل DNS: `A  live  <IP الخادم>` (أو CNAME إلى الخادم).
2. انسخ `nginx-live.qatif.link.conf` إلى nginx ثم `certbot --nginx -d live.qatif.link`.

## إذا ظهر "Sign in to confirm you're not a bot"
يوتيوب يحظر أحيانا عناوين الخوادم. صدّر cookies.txt من متصفحك وشغّل:
    docker run -d -p 127.0.0.1:8000:8000 -v $PWD/cookies.txt:/cookies.txt -e YT_COOKIES=/cookies.txt qatif-live

## النشر على خادم studio (Traefik) — دون لمس mind.qatif.link
1. Cloudflare → DNS: أضف سجل `A` باسم `live` يشير إلى `191.215.44.31` (سجل جديد فقط، لا تعدّل الموجود).
2. على الخادم، في مجلد جديد منفصل (مثل `/opt/qatif-live`): انسخ محتويات `live/` ثم شغّل `docker compose up -d --build`.
3. إن اختلفت أسماء الشبكة/نقطة الدخول/مُصدر الشهادة عن `docker-compose.yml` فعدّلها.
لا تلمس `/opt/mind` ولا `Dockerfile` أو `nginx.conf` أو `site/` في الجذر، ولا تدمج هذا الفرع في `main` (النشر التلقائي للموقع القديم يعتمد عليه).
