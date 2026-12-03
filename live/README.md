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
