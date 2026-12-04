#!/usr/bin/env python3
"""يبني dist/worker.js: يدمج index.html داخل worker-src.js في ملف واحد جاهز للصق في Cloudflare."""
import json, pathlib
here = pathlib.Path(__file__).parent
html = (here / "index.html").read_text(encoding="utf-8")
src = (here / "worker-src.js").read_text(encoding="utf-8")
out = src.replace("__HTML__", json.dumps(html, ensure_ascii=False))
(here / "dist").mkdir(exist_ok=True)
(here / "dist" / "worker.js").write_text(out, encoding="utf-8")
print("dist/worker.js", len(out), "bytes")
