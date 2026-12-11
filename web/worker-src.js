// البث الحسيني — موقع + واجهة فحص في Cloudflare Worker واحد.
// يخدم الصفحة على "/" وفحص البث على "/api/live?channel=..."

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const OK_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class Err extends Error {
  constructor(msg, code = 502) { super(msg); this.code = code; }
}

function videoId(s) {
  const pats = [
    /[?&]v=([A-Za-z0-9_-]{11})/,
    /youtu\.be\/([A-Za-z0-9_-]{11})/,
    /youtube\.com\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})/,
  ];
  for (const p of pats) { const m = p.exec(s); if (m) return m[1]; }
  return null;
}

function livePage(input) {
  let a = input.trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(a) || /^(www\.|m\.)?youtube\.com/i.test(a)) {
    if (!/^https?:/i.test(a)) a = "https://" + a;
    let u;
    try { u = new URL(a); } catch (e) { throw new Err("رابط غير صالح", 400); }
    if (!OK_HOSTS.has(u.hostname.toLowerCase())) throw new Err("الرابط ليس من يوتيوب", 400);
    let path = u.pathname.replace(/\/+$/, "");
    for (const s of ["/live", "/videos", "/streams", "/featured", "/about"]) {
      if (path.endsWith(s)) path = path.slice(0, -s.length);
    }
    return "https://www.youtube.com" + path + "/live";
  }
  if (a.startsWith("@")) {
    if (!/^@[\w.\-]{1,60}$/.test(a)) throw new Err("اسم القناة غير صالح", 400);
    return "https://www.youtube.com/" + a + "/live";
  }
  if (/^UC[\w-]{22}$/.test(a)) return "https://www.youtube.com/channel/" + a + "/live";
  if (/^[\w.\-]{1,60}$/.test(a)) return "https://www.youtube.com/@" + a + "/live";
  throw new Err("اسم القناة غير صالح", 400);
}

async function fetchText(url) {
  for (let attempt = 0; attempt < 2; attempt++) {
    // مهلة 15 ثانية لكل طلب ليوتيوب (تشمل قراءة الصفحة)
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 15000);
    try {
      const r = await fetch(url, {
        headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9", "Cookie": "CONSENT=YES+1; SOCS=CAI" },
        redirect: "follow",
        signal: ac.signal,
      });
      if (r.status === 404) throw new Err("القناة غير موجودة، تأكد من الرابط.", 404);
      if (r.status === 429) {
        if (attempt === 0) { await sleep(1800 + Math.floor(Math.random() * 1200)); continue; }   // تمهّل ثم أعد المحاولة مرة
        throw new Err("طلبات كثيرة على يوتيوب، حاول بعد قليل.", 429);
      }
      if (!r.ok) throw new Err("خطأ من يوتيوب (HTTP " + r.status + ")");
      return await r.text();
    } catch (e) {
      if (e instanceof Err) throw e;
      if (e && e.name === "AbortError") throw new Err("انتهت مهلة يوتيوب، حاول مرة أخرى.", 504);
      throw new Err("تعذر الاتصال بيوتيوب");
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Err("طلبات كثيرة على يوتيوب، حاول بعد قليل.", 429);
}

const unesc = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">");

// بحث نصي سريع بدل التعابير النمطية على صفحة بحجم ميغابايت (حد المعالج في الخطة المجانية)
function after(page, marker) {
  const i = page.indexOf(marker);
  return i < 0 ? -1 : i + marker.length;
}
function meta(page, prop) {
  const i = after(page, '<meta property="' + prop + '" content="');
  if (i < 0) return null;
  return unesc(page.slice(i, page.indexOf('"', i)));
}
function canonicalOf(page) {
  const i = after(page, '<link rel="canonical" href="');
  return i < 0 ? "" : unesc(page.slice(i, page.indexOf('"', i)));
}
function isLiveNow(page) {
  return page.includes('"isLiveNow":true') || page.includes('"isLiveNow": true');
}
function ownerName(page) {
  const i = after(page, '"ownerChannelName":"');
  if (i < 0) return "";
  let j = i;
  while (j < page.length && page[j] !== '"') j += page[j] === "\\" ? 2 : 1;
  const raw = page.slice(i, j);
  try { return JSON.parse('"' + raw + '"'); } catch (e) { return raw; }
}
function firstChannelId(page) {
  const i = after(page, '"channelId":"UC');
  if (i < 0) return "";
  const id = "UC" + page.substr(i, 22);
  return /^UC[\w-]{22}$/.test(id) ? id : "";
}

function jsonAfter(page, marker, from) {
  let i = page.indexOf(marker, from || 0);
  if (i < 0) return "";
  i += marker.length;
  let j = i;
  while (j < page.length && page[j] !== '"') j += page[j] === "\\" ? 2 : 1;
  const raw = page.slice(i, j);
  try { return JSON.parse('"' + raw + '"'); } catch (e) { return raw; }
}

// تصميم بديل لصفحة المشاهدة يرجعه يوتيوب أحيانًا (بلا canonical): نقرأ منه الحالة مباشرة
function altParse(page, resolved) {
  const vd = page.indexOf('"videoDetails":{"playerOverlayVideoDetailsRenderer"');
  if (vd < 0) return null;
  const out = { live: false, channel: "", title: "", url: "", videoId: "", thumb: "", resolved: resolved || "" };
  out.channel = jsonAfter(page, '"subtitle":{"runs":[{"text":"', vd);
  // لا نحكم بـ«لا يوجد بث» من هذا التصميم أبدًا: إن لم نجد علامة البث نعتبر النتيجة غير حاسمة ونعيد المحاولة
  if (!page.includes('"liveIndicatorText"') && !page.includes('"isLive":true')) return null;
  const ci = page.indexOf('"currentVideoEndpoint"');
  const j = ci < 0 ? -1 : page.indexOf('"url":"/watch?v=', ci);
  const vid = j < 0 ? "" : page.substr(j + 16, 11);
  if (!/^[A-Za-z0-9_-]{11}$/.test(vid)) return null;
  const cid = firstChannelId(page);
  if (!out.resolved && cid) out.resolved = "https://www.youtube.com/channel/" + cid;
  out.title = jsonAfter(page, '"title":{"simpleText":"', vd);
  out.live = true;
  out.videoId = vid;
  out.url = "https://www.youtube.com/watch?v=" + vid;
  out.thumb = "https://i.ytimg.com/vi/" + vid + "/maxresdefault.jpg";
  return out;
}

async function channelFromVideo(vid) {
  for (let i = 0; i < 4; i++) {
    const page = await fetchText("https://www.youtube.com/watch?v=" + vid);
    const id = firstChannelId(page);
    if (id) return "https://www.youtube.com/channel/" + id;
    await sleep(500);
  }
  throw new Err("تعذر استخراج القناة من هذا الرابط.");
}

async function lookup(input, resolved) {
  let target = input;
  if (resolved && /^https:\/\/www\.youtube\.com\/channel\/UC[\w-]{22}$/.test(resolved)) {
    target = resolved;
  } else {
    resolved = "";
    const vid = videoId(input);
    if (vid) { resolved = await channelFromVideo(vid); target = resolved; }
  }
  let page = "", url = "";
  const t0 = Date.now();
  // يوتيوب يرجع أحيانًا نسخة ناقصة من الصفحة (canonical = undefined): نعيد المحاولة
  for (let i = 0; i < 6 && Date.now() - t0 < 28000; i++) {
    page = await fetchText(livePage(target));
    url = canonicalOf(page);
    if (url.startsWith("http")) break;
    url = "";
    const alt = altParse(page, resolved);
    if (alt) return alt;
    await sleep(350 + Math.floor(Math.random() * 350));
  }
  if (!url) throw new Err("تعذر التحقق الآن، حاول مرة أخرى.");
  const ogTitle = meta(page, "og:title");
  const isWatch = url.includes("watch?v=");
  const liveNow = isWatch && isLiveNow(page);
  const out = { live: false, channel: "", title: "", url: "", videoId: "", thumb: "", resolved };
  if (!liveNow) {
    if (!isWatch && ogTitle) out.channel = ogTitle;
    return out;
  }
  const vid = url.split("watch?v=")[1].split("&")[0];
  out.channel = ownerName(page);
  let thumb = meta(page, "og:image") || ("https://i.ytimg.com/vi/" + vid + "/maxresdefault.jpg");
  out.thumb = thumb.split("?")[0];
  out.live = true;
  out.title = ogTitle || "";
  out.videoId = vid;
  out.url = "https://www.youtube.com/watch?v=" + vid;
  return out;
}

function json(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", ...extra },
  });
}

async function api(url, ctx) {
  const ch = (url.searchParams.get("channel") || "").trim();
  const resolved = (url.searchParams.get("resolved") || "").trim();
  const bypass = url.searchParams.has("_");        // طلب «مسح الذاكرة»: تجاوز القراءة من الذاكرة المؤقتة
  if (!ch || ch.length > 300) return json({ error: "channel مطلوب" }, 400, { "Cache-Control": "no-store" });
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const key = new Request(url.origin + "/api/live?channel=" + encodeURIComponent(ch) + "&resolved=" + encodeURIComponent(resolved));
  if (cache && !bypass) {
    const hit = await cache.match(key);
    if (hit) {
      const h = new Response(hit.body, hit);
      h.headers.set("Cache-Control", "no-store");   // المتصفح لا يحفظ؛ الحافة تحفظ فقط
      return h;
    }
  }
  try {
    const r = await lookup(ch, resolved);
    const resp = json(r, 200, { "Cache-Control": "public, max-age=180" });
    const out = new Response(resp.clone().body, resp); out.headers.set("Cache-Control", "no-store");
    if (cache && ctx && ctx.waitUntil) ctx.waitUntil(cache.put(key, resp.clone()));
    return out;
  } catch (e) {
    return json({ error: e.message || "خطأ" }, e.code || 502, { "Cache-Control": "no-store" });
  }
}

const HTML = __HTML__;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS" && url.pathname === "/api/live") {
      return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Max-Age": "86400" } });
    }
    if (url.pathname === "/api/live") return api(url, ctx);
    if (url.pathname === "/favicon.ico") return new Response(null, { status: 204 });
    return new Response(HTML, {
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" },
    });
  },
};
