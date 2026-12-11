/* ذاكرتي: one small Cloudflare Worker (s.qatif.link) with two jobs: (1) preview cards for shared-map links, (2) link previews for web cards in nodes (/p and /pi, below).
   (1) preview cards for shared-map links.
   Messaging apps read a link's preview from the server and never see the part after '#', so the share link is
   https://s.qatif.link/<id>[/<name>]: this Worker reads the share document (public, allowed by the Firestore rules),
   answers with a small page carrying the map's name / description / thumbnail as Open Graph tags, and sends the
   visitor on to the app at https://mind.qatif.link/#s/<id>. A password-protected link only ever gets a generic card. */
const PROJECT = 'mind-qatif', APP = 'https://mind.qatif.link/', ICON = APP + 'icon-512.png';
const ID_RE = /^[A-Za-z0-9_-]{10,64}$/;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const str = f => (f && typeof f.stringValue === 'string') ? f.stringValue : '';
const num = f => f ? Number(f.integerValue || f.doubleValue || 0) : 0;

async function load(id) { // → the document's fields, or null (missing, expired, stopped, or unreachable)
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/shares/${id}`, { cf: { cacheTtl: 60, cacheEverything: true } });
  if (!r.ok) return null;
  const j = await r.json(); return j && j.fields ? j.fields : null;
}

/* ---------- link preview for web cards in nodes: /p?u=<page url> (title, description, image url) and /pi?u=<image url> (the image, with CORS so the app can shrink it) ---------- */
const ORIGINS = ['https://mind.qatif.link', 'http://localhost:8080'];
const cors = req => { const o = req.headers.get('Origin') || ''; return ORIGINS.includes(o) ? { 'Access-Control-Allow-Origin': o, 'Vary': 'Origin' } : {}; };
const json = (req, obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), { status, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' }, cors(req), extra) });
function safeTarget(raw) { // http(s) on the normal ports, to a public-looking host only
  let t; try { t = new URL(String(raw || '')); } catch (_) { return null; }
  if (!/^https?:$/.test(t.protocol) || (t.port && t.port !== '80' && t.port !== '443') || t.username || t.password) return null;
  const h = t.hostname.toLowerCase();
  if (!h.includes('.') || h.startsWith('[') || /^\d+\.\d+\.\d+\.\d+$/.test(h) || /(^|\.)(localhost|local|internal|lan|home|corp|test|invalid)$/.test(h)) return null;
  return t;
}
const decode = s => String(s || '').replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos|#39);/gi, (m, e) => { const l = e.toLowerCase(); if (l === 'amp') return '&'; if (l === 'lt') return '<'; if (l === 'gt') return '>'; if (l === 'quot') return '"'; if (l === 'apos' || l === '#39') return "'"; const c = l[1] === 'x' ? parseInt(l.slice(2), 16) : parseInt(l.slice(1), 10); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ''; }).replace(/\s+/g, ' ').trim();
function readMeta(html, base) { // Open Graph first, then twitter / plain meta, then <title>
  const meta = {}; const re = /<meta\b[^>]*>/gi; let m;
  while ((m = re.exec(html))) { const tag = m[0], k = /(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(tag), v = /content\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tag); if (k && v && !(k[1].toLowerCase() in meta)) meta[k[1].toLowerCase()] = decode(v[1] != null ? v[1] : v[2]); }
  const ti = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const title = (meta['og:title'] || meta['twitter:title'] || (ti ? decode(ti[1]) : '')).slice(0, 200), desc = (meta['og:description'] || meta['twitter:description'] || meta['description'] || '').slice(0, 400);
  let img = meta['og:image'] || meta['og:image:url'] || meta['twitter:image'] || meta['twitter:image:src'] || ''; if (img) { try { img = new URL(img, base).href; } catch (_) { img = ''; } }
  return { t: title, d: desc, i: /^https?:\/\//.test(img) ? img : '' };
}
async function capped(resp, max) { // the body, read up to `max` bytes
  const rd = resp.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; if (n >= max) { try { await rd.cancel(); } catch (_) {} break; } }
  const out = new Uint8Array(Math.min(n, max)); let o = 0; for (const p of parts) { const take = Math.min(p.length, out.length - o); out.set(p.subarray(0, take), o); o += take; if (o >= out.length) break; } return out;
}
async function previewRoute(req, u, which) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: Object.assign({ 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Max-Age': '86400' }, cors(req)) });
  if (!cors(req)['Access-Control-Allow-Origin']) return json(req, { e: 'origin' }, 403);
  const t = safeTarget(u.searchParams.get('u')); if (!t) return json(req, { e: 'url' }, 400);
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 7000);
  try {
    if (which === 'p' && /^(www\.|m\.|music\.)?(youtube\.com|youtu\.be)$/.test(t.hostname.toLowerCase())) { // YouTube pages refuse servers: its oEmbed answers with the title, the channel and the picture
      const o = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(t.href), { signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZakeratiPreview/1.0)' }, cf: { cacheTtl: 3600, cacheEverything: true } });
      if (o.ok) { const j = await o.json(); let ds = '';
        try { // the video's own description (Open Graph of the watch page) when YouTube lets the server read it; otherwise the channel name stands in
          const w = await fetch(t.href, { signal: ctl.signal, redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZakeratiPreview/1.0)', 'Accept-Language': 'ar,en;q=0.8', 'Cookie': 'CONSENT=YES+1; SOCS=CAI' }, cf: { cacheTtl: 3600, cacheEverything: true } });
          if (w.ok && /text\/html/i.test(w.headers.get('content-type') || '')) ds = readMeta(new TextDecoder('utf-8').decode(await capped(w, 400000)), w.url || t.href).d;
        } catch (_) {}
        const th = String(j.thumbnail_url || '').replace(/\/(?:hq|sd|maxres)?default\.jpg/, '/mqdefault.jpg'); return json(req, { t: String(j.title || '').slice(0, 200), d: (ds && !/^(?:enjoy the videos|شاهد|أستمتع)/i.test(ds) ? ds : (j.author_name ? 'قناة ' + String(j.author_name) : '')).slice(0, 400), i: /^https:\/\/i\.ytimg\.com\//.test(th) ? th : '', h: 'youtube.com' }, 200, { 'Cache-Control': 'public, max-age=3600' }); }
    }
    const r = await fetch(t.href, { signal: ctl.signal, redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZakeratiPreview/1.0; +https://mind.qatif.link)', 'Accept': which === 'pi' ? 'image/*' : 'text/html,application/xhtml+xml', 'Accept-Language': 'ar,en;q=0.8' }, cf: { cacheTtl: 3600, cacheEverything: true } });
    if (!r.ok) return json(req, { e: 'status', s: r.status }, 502);
    const ct = (r.headers.get('content-type') || '').toLowerCase();
    if (which === 'pi') {
      if (!/^image\/(jpeg|png|webp|gif|avif)/.test(ct)) return json(req, { e: 'type' }, 415);
      if (+r.headers.get('content-length') > 6e6) return json(req, { e: 'big' }, 413);
      const b = await capped(r, 6e6); return new Response(b, { status: 200, headers: Object.assign({ 'Content-Type': ct.split(';')[0], 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' }, cors(req)) });
    }
    if (!/text\/html|application\/xhtml/.test(ct)) return json(req, { e: 'type' }, 415);
    const html = new TextDecoder('utf-8').decode(await capped(r, 300000)), base = r.url || t.href, o = readMeta(html, base);
    return json(req, { t: o.t, d: o.d, i: o.i, h: new URL(base).hostname.replace(/^www\./, '') }, 200, { 'Cache-Control': 'public, max-age=3600' });
  } catch (e) { return json(req, { e: 'fetch' }, 504); } finally { clearTimeout(timer); }
}

export default {
  async fetch(req) {
    const u = new URL(req.url), parts = u.pathname.split('/').filter(Boolean);
    if (parts[0] === 'p' || parts[0] === 'pi') return previewRoute(req, u, parts[0]);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method Not Allowed', { status: 405 });
    // the thumbnail: /i/<id>.jpg
    if (parts[0] === 'i' && parts[1]) {
      const id = parts[1].replace(/\.jpg$/i, ''); if (!ID_RE.test(id)) return new Response('Not found', { status: 404 });
      const f = await load(id).catch(() => null), th = f && !(f.enc && f.enc.mapValue) ? str(f.th) : '';
      if (!th || !/^[A-Za-z0-9+/=]+$/.test(th)) return new Response('Not found', { status: 404 });
      const bin = atob(th), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      return new Response(buf, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' } });
    }
    const id = parts[0] || '';
    if (!ID_RE.test(id)) return Response.redirect(APP, 302);
    let f = null; try { f = await load(id); } catch (_) {}
    const locked = !!(f && f.enc && f.enc.mapValue), ti = f && !locked ? str(f.ti) : '', ds = f && !locked ? str(f.ds) : '', hasTh = f && !locked && str(f.th);
    const title = !f ? 'ذاكرتي — خرائط ذهنية' : locked ? '🔒 خريطة محمية بكلمة مرور · ذاكرتي' : ti ? ti + ' · ذاكرتي' : 'خريطة مشاركة · ذاكرتي';
    const desc = !f ? 'الرابط غير متاح: ربما أُوقفت المشاركة أو انتهت مدته.' : locked ? 'أدخل كلمة المرور لعرض الخريطة.' : (ds || 'خريطة ذهنية للعرض فقط');
    const img = hasTh ? `${u.origin}/i/${id}.jpg?v=${num(f.t)}` : ICON, dest = APP + '#s/' + id;
    const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="robots" content="noindex,nofollow"><meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="ذاكرتي"><meta property="og:locale" content="ar_AR"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(u.origin + u.pathname)}"><meta property="og:image" content="${esc(img)}">${hasTh ? '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' : ''}
<meta name="twitter:card" content="${hasTh ? 'summary_large_image' : 'summary'}"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(img)}">
<script>location.replace(${JSON.stringify(dest)})</script></head><body style="font-family:system-ui,sans-serif;text-align:center;padding:48px 16px"><p><a href="${esc(dest)}">فتح الخريطة في ذاكرتي</a></p></body></html>`;
    return new Response(req.method === 'HEAD' ? null : html, { status: f ? 200 : 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' } });
  }
};
