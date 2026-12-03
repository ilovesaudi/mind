"""واجهة ويب لـ live_check — تعمل على live.qatif.link"""
import time
from flask import Flask, jsonify, render_template_string, request

from live_check import get_live_info

app = Flask(__name__)
_cache = {}          # key -> (time, result)
CACHE_SECONDS = 60

PAGE = """<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>فاحص البث المباشر</title>
<style>
body{font-family:system-ui,Tahoma,sans-serif;background:#0f1115;color:#eee;max-width:640px;margin:0 auto;padding:24px 16px}
form{display:flex;gap:8px}input{flex:1;padding:12px;border-radius:8px;border:1px solid #333;background:#1a1d24;color:#eee;font-size:16px}
button{padding:12px 20px;border:0;border-radius:8px;background:#e11d48;color:#fff;font-size:16px;cursor:pointer}
.card{margin-top:24px;background:#1a1d24;border-radius:12px;overflow:hidden}.card .b{padding:16px}
.card img{width:100%;display:block}.none,.err{margin-top:24px;padding:16px;border-radius:12px;background:#1a1d24;text-align:center}
.err{color:#fca5a5}a{color:#60a5fa;word-break:break-all}.live{color:#f43f5e;font-weight:bold}
</style></head><body>
<h2>🔴 فاحص البث المباشر</h2>
<form method="get"><input name="channel" value="{{ q or '' }}" placeholder="@aljazeera أو رابط القناة" required><button>فحص</button></form>
{% if err %}<div class="err">❌ {{ err }}</div>
{% elif searched and not info %}<div class="none">📴 لا يوجد بث حاليا</div>
{% elif info %}<div class="card"><img src="{{ info.thumbnail }}" alt="">
<div class="b"><div class="live">● بث مباشر</div><h3>{{ info.channel or info.uploader }}</h3><p>{{ info.title }}</p>
<a href="{{ info.webpage_url }}" target="_blank" rel="noopener">{{ info.webpage_url }}</a></div></div>{% endif %}
</body></html>"""


def lookup(channel):
    """يرجع (info_dict | None, error | None) مع كاش قصير."""
    key = channel.strip().lower()
    hit = _cache.get(key)
    if hit and time.time() - hit[0] < CACHE_SECONDS:
        return hit[1]
    try:
        info = get_live_info(channel)
        result = ({"channel": info.get("channel") or info.get("uploader"),
                   "title": info.get("title"),
                   "webpage_url": info.get("webpage_url"),
                   "thumbnail": info.get("thumbnail"),
                   "viewers": info.get("concurrent_view_count")} if info else None, None)
    except SystemExit as e:
        result = (None, str(e).lstrip("❌ ") or "حدث خطأ")
    _cache[key] = (time.time(), result)
    return result


@app.get("/")
def index():
    q = request.args.get("channel", "").strip()
    info = err = None
    if q:
        info, err = lookup(q)
    return render_template_string(PAGE, q=q, info=info, err=err, searched=bool(q))


@app.get("/api/live")
def api():
    q = request.args.get("channel", "").strip()
    if not q:
        return jsonify(error="channel مطلوب"), 400
    info, err = lookup(q)
    if err:
        return jsonify(error=err), 404
    if not info:
        return jsonify(live=False, message="لا يوجد بث حاليا")
    return jsonify(live=True, **info)
