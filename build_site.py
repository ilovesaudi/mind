#!/usr/bin/env python3
"""Builds the standalone (own-domain) version of the app from zakerati.html into site_build/."""
import hashlib, json, os, re, sys
SRC = 'src/zakerati.html'; OUT = os.environ.get('SITE_OUT', 'site')
DOMAIN = os.environ.get('SITE_URL', 'https://mind.qatif.link')
try: CFG = json.load(open(os.environ.get('FB_CONFIG', 'src/firebase-config.json'), encoding='utf-8'))
except Exception: CFG = {}
FB = bool(CFG.get('apiKey') and CFG.get('projectId'))  # Google sign-in + cloud sync switched on
s = open(SRC, encoding='utf-8').read()
i = s.index('<div class="app"')
head, body = s[:i], s[i:]

SHIM = """<script>
/* standalone build: the page runs on its own domain, so downloads use a plain file download and there is no account yet (maps stay on this device) */
(function(){ if (window.claude) return; var mime = { json: 'application/json', md: 'text/markdown;charset=utf-8', csv: 'text/csv;charset=utf-8', svg: 'image/svg+xml', png: 'image/png', pdf: 'application/pdf' };
window.claude = { use: async function(n){ if (n !== 'downloads') return null; return { save: async function(o){
  var ext = String(o.filename).split('.').pop().toLowerCase(), b = o.data instanceof Blob ? o.data : new Blob([o.data], { type: mime[ext] || 'text/plain;charset=utf-8' });
  var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = o.filename; a.style.display = 'none'; document.body.append(a); a.click();
  setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 6000); } }; } };
})();
</script>"""
HEAD = f"""<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#0F1115">
<meta name="app-build" content="@@BUILD@@">
<meta name="app-built" content="@@BUILT@@">
<meta name="app-version" content="@@VER@@">
<meta name="description" content="ذاكرتي: تطبيق عربي للخرائط الذهنية بأكثر من 50 قالباً، يعمل على الآيباد والجوال والحاسوب، ويستورد ملفات XMind.">
<meta property="og:title" content="ذاكرتي — خرائط ذهنية">
<meta property="og:description" content="خرائط ذهنية عربية بقوالب كثيرة، تعمل على الآيباد والجوال والحاسوب.">
<meta property="og:type" content="website">
<meta property="og:url" content="{DOMAIN}/">
<meta property="og:image" content="{DOMAIN}/icon-512.png?v=2">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="ذاكرتي">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icon.svg?v=2" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icon-180.png?v=2">
<link rel="stylesheet" href="/fonts/fonts.css">
""" + SHIM + "\n" + ('<script src="/fb.js"></script>\n' if FB else "")
# `head` starts with <title>…<style>…</style><style>…</style>
TAIL = """
<script>
(function(){
  var m = document.getElementById('menu'); if (m) { var b = document.createElement('button'); b.id = 'mAbout'; b.setAttribute('role', 'menuitem'); b.textContent = 'الخصوصية والشروط'; b.onclick = function(){ window.open('/privacy.html', '_blank', 'noopener'); }; m.append(b); }
  if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') window.addEventListener('load', function(){ navigator.serviceWorker.register('/sw.js').catch(function(){}); });
})();
</script>
</body>
</html>
"""
OLD = "محفوظة على هذا الجهاز فقط. افتح الصفحة من حسابك في claude.ai لتتزامن خرائطك بين أجهزتك."
assert OLD in body
body = body.replace(OLD, "محفوظة على هذا الجهاز فقط. سجّل الدخول بحساب Google لتتزامن خرائطك بين أجهزتك." if FB else "محفوظة على هذا الجهاز فقط. احتفظ بنسخة احتياطية من قائمة التصدير (ملف «ذاكرتي»).")
index = HEAD + head + "</head>\n<body>\n" + body.rstrip() + "\n" + TAIL
BUILD = hashlib.sha256(index.replace('@@BUILD@@', '').replace('@@BUILT@@', '').replace('@@VER@@', '').encode()).hexdigest()[:8]  # id of this build, visible in the page head
import subprocess, datetime
try: BUILT = subprocess.run(['git', 'log', '-1', '--format=%cs'], capture_output=True, text=True, timeout=10).stdout.strip() or datetime.date.today().isoformat()
except Exception: BUILT = datetime.date.today().isoformat()
# readable release number: VERSION holds "N hash" of the last committed build; a build whose content differs from it is release N+1
def _ver():
    try:
        r = subprocess.run(['git', 'show', 'HEAD:VERSION'], capture_output=True, text=True, timeout=10)
        base = r.stdout.strip() if r.returncode == 0 else (open('VERSION').read().strip() if os.path.exists('VERSION') else '')
        n, h = (base.split() + ['', ''])[:2]; n = int(n) if n.isdigit() else 59
    except Exception: n, h = 59, ''
    return n if h == BUILD else n + 1
VER = _ver()
open('VERSION', 'w').write(f'{VER} {BUILD}\n') if os.environ.get('SITE_OUT') is None else None
index = index.replace('@@BUILD@@', BUILD).replace('@@BUILT@@', BUILT).replace('@@VER@@', str(VER))
os.makedirs(OUT, exist_ok=True)
w = lambda n, t: open(os.path.join(OUT, n), 'w', encoding='utf-8').write(t)
w('index.html', index)
import shutil  # Google fonts (self-hosted, loaded only when a map uses them) — see tools/fonts/fetch_fonts.py
FCSS = ''
if os.path.isdir('src/fonts'):
    shutil.rmtree(os.path.join(OUT, 'fonts'), ignore_errors=True); shutil.copytree('src/fonts', os.path.join(OUT, 'fonts'))
    FCSS = open('src/fonts/fonts.css', encoding='utf-8').read()
if os.path.isdir('src/stickers'):  # node stickers (Fluent Emoji, MIT): small svg files loaded on demand
    shutil.rmtree(os.path.join(OUT, 'stickers'), ignore_errors=True); shutil.copytree('src/stickers', os.path.join(OUT, 'stickers'))

ver = hashlib.sha256((index + FCSS + (open('site/fb.js', 'rb').read().hex()[:2000] if FB and os.path.exists('site/fb.js') else '')).encode()).hexdigest()[:10]
FB_ASSET = ", '/fb.js'" if FB else ''
w('sw.js', f"""/* ذاكرتي service worker: offline copy of the app. New versions are picked up when online. */
const V = 'zakerati-{ver}', ASSETS = ['/', '/manifest.webmanifest', '/icon.svg?v=2', '/icon-192.png?v=2', '/icon-512.png?v=2', '/icon-180.png?v=2', '/privacy.html', '/fonts/fonts.css'{FB_ASSET}];
self.addEventListener('install', e => {{ e.waitUntil(caches.open(V).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); }});
self.addEventListener('activate', e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); }});
self.addEventListener('fetch', e => {{
  const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (r.mode === 'navigate') {{ e.respondWith(fetch(r).then(res => {{ const cp = res.clone(); caches.open(V).then(c => c.put(r.url === location.origin + '/' ? '/' : r, cp)); return res; }}).catch(() => caches.match(r).then(m => m || caches.match('/')))); return; }}
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {{ if (res.ok) {{ const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }} return res; }})));
}});
""")
w('manifest.webmanifest', json.dumps({
  "name": "ذاكرتي — خرائط ذهنية", "short_name": "ذاكرتي", "description": "تطبيق عربي للخرائط الذهنية بأكثر من 50 قالباً",
  "lang": "ar", "dir": "rtl", "id": "/", "start_url": "/", "scope": "/", "display": "standalone", "orientation": "any",
  "background_color": "#F6F7F9", "theme_color": "#0F1115", "categories": ["productivity", "education"],
  "icons": [
    {"src": "/icon-192.png?v=2", "sizes": "192x192", "type": "image/png", "purpose": "any"},
    {"src": "/icon-512.png?v=2", "sizes": "512x512", "type": "image/png", "purpose": "any"},
    {"src": "/icon-maskable-512.png?v=2", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
    {"src": "/icon.svg?v=2", "sizes": "any", "type": "image/svg+xml", "purpose": "any"}
  ]}, ensure_ascii=False, indent=2))
w('icon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="24" fill="#0F1115"/><g transform="translate(50 50) scale(1) translate(-50 -50)"><path d="M50 50L50 15" stroke="#EA5F25" stroke-width="5.5" stroke-linecap="round"/><circle cx="50" cy="15" r="8.5" fill="#EA5F25"/><path d="M50 50L85 38" stroke="#F5A80B" stroke-width="5.5" stroke-linecap="round"/><circle cx="85" cy="38" r="8.5" fill="#F5A80B"/><path d="M50 50L72 82" stroke="#13A3A5" stroke-width="5.5" stroke-linecap="round"/><circle cx="72" cy="82" r="8.5" fill="#13A3A5"/><path d="M50 50L28 82" stroke="#5B8CFF" stroke-width="5.5" stroke-linecap="round"/><circle cx="28" cy="82" r="8.5" fill="#5B8CFF"/><path d="M50 50L15 38" stroke="#D93C79" stroke-width="5.5" stroke-linecap="round"/><circle cx="15" cy="38" r="8.5" fill="#D93C79"/><circle cx="50" cy="50" r="23" fill="#fff"/><path d="M39 59V41L50 53L61 41V59" stroke="#0F1115" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g></svg>\n')
w('robots.txt', f"User-agent: *\nAllow: /\nSitemap: {DOMAIN}/sitemap.xml\n")
w('sitemap.xml', f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>{DOMAIN}/</loc></url><url><loc>{DOMAIN}/privacy.html</loc></url><url><loc>{DOMAIN}/terms.html</loc></url></urlset>\n')
# Cloudflare Pages headers (nginx ignores this file and keeps using security.conf). Keep the CSP identical to security.conf.
w('_headers', """/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Strict-Transport-Security: max-age=31536000
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://apis.google.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.googleusercontent.com https://www.google.com; font-src 'self' data:; connect-src 'self' https://s.qatif.link https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com; frame-src https://www.youtube-nocookie.com https://accounts.google.com https://*.firebaseapp.com https://content.googleapis.com; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  Cache-Control: public, max-age=3600
/index.html
  Cache-Control: no-cache
/sw.js
  Cache-Control: no-cache
/manifest.webmanifest
  Cache-Control: no-cache
/*.png
  Cache-Control: public, max-age=604800
/*.svg
  Cache-Control: public, max-age=604800
""")

PAGE = """<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{t} — ذاكرتي</title><link rel="icon" href="/icon.svg?v=2" type="image/svg+xml">
<style>body{{margin:0;background:#F6F7F9;color:#0F1115;font:17px/1.9 system-ui,'Segoe UI',Tahoma,sans-serif}}main{{max-width:720px;margin:0 auto;padding:32px 20px 64px}}h1{{font-size:28px;margin:0 0 4px}}h2{{font-size:19px;margin:28px 0 4px}}p,li{{color:#2b2f38}}a{{color:#2F6BFF}}.m{{color:#656A76;font-size:14px}}@media (prefers-color-scheme:dark){{body{{background:#0B0C10;color:#F2F3F6}}p,li{{color:#C9CCD6}}.m{{color:#9A9EAB}}a{{color:#6F95FF}}}}</style></head><body><main>
<p><a href="/">← العودة إلى ذاكرتي</a></p><h1>{t}</h1><p class="m">آخر تحديث: {d}</p>
{b}
</main></body></html>
"""
DATE = '2026-11-29'
PRIV_LOCAL = """
<h2>ما الذي نجمعه؟</h2><p>لا نجمع أي بيانات شخصية. لا حسابات حالياً، ولا تتبّع، ولا ملفات تعريف ارتباط للتحليلات أو الإعلانات.</p>
<h2>أين تُحفظ خرائطك؟</h2><p>تُحفظ على جهازك فقط داخل مساحة التخزين المحلية للمتصفح (localStorage). لا تُرسل خرائطك ولا ملفاتك إلى أي خادم. لذلك: إن مسحتَ بيانات المتصفح أو غيّرتَ الجهاز فلن تجد خرائطك، فاحتفظ بنسخة احتياطية من قائمة التصدير (ملف «ذاكرتي»).</p>
<h2>الاستيراد والتصدير</h2><p>تُعالَج الملفات التي تستوردها (XMind وFreeMind وOPML وملف «ذاكرتي») وتصدّرها (PNG وSVG وPDF وMarkdown وCSV) داخل متصفحك دون رفعها إلى أي مكان.</p>
<h2>جهات خارجية</h2><p>لا نستخدم خدمات خارجية، عدا حالة نادرة: في متصفح قديم لا يدعم فك الضغط المدمج قد يُحمَّل ملف مساعد صغير من cdnjs.cloudflare.com عند استيراد ملف .xmind فقط.</p>
<h2>الاستضافة</h2><p>تُقدَّم الصفحات من خادم خاص بمالك الموقع، وتُدار سجلات الدومين (DNS) عبر Cloudflare. قد يسجّل الخادم بيانات تقنية عامة عن الزيارة (مثل عنوان IP) لأغراض الأمان وتشغيل الخدمة.</p>
<h2>التغييرات</h2><p>إذا أضفنا حسابات أو مزامنة سحابية لاحقاً فسنحدّث هذه الصفحة قبل تفعيلها.</p>
"""
PRIV_FB = """
<h2>ما الذي نجمعه؟</h2><p>الدخول اختياري. إن سجّلت الدخول بحساب Google نحفظ معرّف حسابك واسمك وصورتك كما يرسلها Google، لعرضها لك وربط خرائطك بحسابك. لا نستخدم أدوات تحليل أو إعلانات.</p>
<h2>أين تُحفظ خرائطك؟</h2><p>تُحفظ دائماً على جهازك (التخزين المحلي للمتصفح). وإن سجّلت الدخول فتُنسخ أيضاً إلى قاعدة بيانات Google Firebase (Cloud Firestore) الخاصة بمشروع الموقع، لتتزامن بين أجهزتك ولتكون لك نسخة احتياطية. لا يستطيع مستخدم آخر قراءة خرائطك، فقواعد الأمان تسمح لكل حساب بخرائطه وحدها. مالك الموقع بصفته مدير المشروع قد يستطيع تقنياً الوصول إلى البيانات المخزنة، ولا نقرؤها إلا لصيانة الخدمة عند الضرورة.</p>
<h2>الحذف والخروج</h2><p>تسجيل الخروج يُبقي خرائطك في حسابك. وإن أردت حذف حسابك وبياناتك فتواصل مع مالك الموقع.</p>
<h2>الاستيراد والتصدير</h2><p>تُعالَج الملفات التي تستوردها وتصدّرها داخل متصفحك دون رفعها، والتصدير لا يرسل شيئاً إلى أي خادم.</p>
<h2>جهات خارجية</h2><p>نستخدم Google (تسجيل الدخول وFirebase) لتشغيل الحسابات والمزامنة، وتخضع بياناتك عندها لسياسة خصوصية Google. وفي حالة نادرة قد يُحمَّل ملف مساعد صغير من cdnjs.cloudflare.com عند استيراد ملف .xmind في متصفح قديم.</p>
<h2>الاستضافة</h2><p>تُقدَّم الصفحات من خادم خاص بمالك الموقع، وتُدار سجلات الدومين (DNS) عبر Cloudflare. قد يسجّل الخادم بيانات تقنية عامة عن الزيارة (مثل عنوان IP) لأغراض الأمان وتشغيل الخدمة.</p>
"""
w('privacy.html', PAGE.format(t='سياسة الخصوصية', d=DATE, b=PRIV_FB if FB else PRIV_LOCAL))
w('terms.html', PAGE.format(t='شروط الاستخدام', d=DATE, b="""
<h2>الخدمة</h2><p>ذاكرتي أداة مجانية لإنشاء الخرائط الذهنية وتُقدَّم «كما هي» دون ضمانات من أي نوع.</p>
<h2>محتواك</h2><p>ما تكتبه وتستورده يبقى ملكك. """ + ("ويُحفظ على جهازك، وإن سجّلت الدخول يُنسخ أيضاً إلى حسابك السحابي للمزامنة. " if FB else "ويُحفظ على جهازك فقط. ") + """أنت المسؤول عن نسخه احتياطياً (من قائمة التصدير)، ولا نتحمل فقدان البيانات الناتج عن مسح بيانات المتصفح أو تعطل الجهاز أو انقطاع الخدمة.</p>
<h2>الاستخدام المقبول</h2><p>لا تستخدم الخدمة لأي غرض غير قانوني أو للإضرار بغيرك أو بالخدمة.</p>
<h2>التعديل</h2><p>قد نطوّر الخدمة أو نغيّر ميزاتها أو نوقفها في أي وقت، وقد نحدّث هذه الشروط وتسري من تاريخ نشرها.</p>
"""))
print('built', OUT, 'sw version', ver, 'index', len(index))
