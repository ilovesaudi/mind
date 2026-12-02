/* ذاكرتي: preview cards for shared-map links (Cloudflare Worker, runs on s.qatif.link).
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

export default {
  async fetch(req) {
    const u = new URL(req.url), parts = u.pathname.split('/').filter(Boolean);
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
