#!/usr/bin/env python3
"""يبني dist/worker.js: يدمج index.html داخل worker-src.js في ملف واحد جاهز للصق في Cloudflare."""
import json, pathlib
here = pathlib.Path(__file__).parent
import datetime
ver = (here / "VERSION").read_text().strip()
stamp = "v%s · %s" % (ver, datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d"))
html = (here / "index.html").read_text(encoding="utf-8").replace("__VERSION__", stamp)
src = (here / "worker-src.js").read_text(encoding="utf-8")
out = src.replace("__HTML__", json.dumps(html, ensure_ascii=False))
(here / "dist").mkdir(exist_ok=True)
(here / "dist" / "worker.js").write_text(out, encoding="utf-8")
print("dist/worker.js", len(out), "bytes")
# نسخة مستقلة للتضمين في تطبيق آخر: تتصل بالفاحص عبر العنوان الكامل
base = "https://live.qatif.link"
standalone = html.replace("<!--API_BASE-->", '<script>window.API_BASE = "%s";</script>' % base)
(here / "dist" / "standalone.html").write_text(standalone, encoding="utf-8")
print("dist/standalone.html", len(standalone), "chars")
