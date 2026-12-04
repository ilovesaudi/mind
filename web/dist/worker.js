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
  const r = await fetch(url, {
    headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9", "Cookie": "CONSENT=YES+1; SOCS=CAI" },
    redirect: "follow",
  });
  if (r.status === 404) throw new Err("القناة غير موجودة، تأكد من الرابط.", 404);
  if (r.status === 429) throw new Err("طلبات كثيرة على يوتيوب، حاول بعد قليل.", 429);
  if (!r.ok) throw new Err("خطأ من يوتيوب (HTTP " + r.status + ")");
  return await r.text();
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
  if (!page.slice(vd, vd + 900).includes('"liveIndicatorText"')) return out;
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
    await sleep(1000);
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
  // يوتيوب يرجع أحيانًا نسخة ناقصة من الصفحة (canonical = undefined): نعيد المحاولة
  for (let i = 0; i < 8; i++) {
    page = await fetchText(livePage(target));
    url = canonicalOf(page);
    if (url.startsWith("http")) break;
    url = "";
    const alt = altParse(page, resolved);
    if (alt) return alt;
    await sleep(700 + Math.floor(Math.random() * 600));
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
    headers: { "Content-Type": "application/json; charset=utf-8", ...extra },
  });
}

async function api(url, ctx) {
  const ch = (url.searchParams.get("channel") || "").trim();
  const resolved = (url.searchParams.get("resolved") || "").trim();
  if (!ch || ch.length > 300) return json({ error: "channel مطلوب" }, 400, { "Cache-Control": "no-store" });
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const key = new Request(url.toString());
  if (cache) {
    const hit = await cache.match(key);
    if (hit) return hit;
  }
  try {
    const r = await lookup(ch, resolved);
    const resp = json(r, 200, { "Cache-Control": "public, max-age=45" });
    if (cache && ctx && ctx.waitUntil) ctx.waitUntil(cache.put(key, resp.clone()));
    return resp;
  } catch (e) {
    return json({ error: e.message || "خطأ" }, e.code || 502, { "Cache-Control": "no-store" });
  }
}

const HTML = "<!DOCTYPE html>\n<html lang=\"ar\" dir=\"rtl\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\">\n<meta name=\"theme-color\" content=\"#2b050c\">\n<title>تطبيق البث الحسيني</title>\n<link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='32' cy='32' r='30' fill='%230b0b0d' stroke='%23b3122b' stroke-width='3'/%3E%3Cpath d='M20 42c0-12 5-18 12-20 7 2 12 8 12 20z' fill='%23d4a84b'/%3E%3Ccircle cx='48' cy='16' r='6' fill='%23e11d48'/%3E%3C/svg%3E\">\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>\n<link href=\"https://fonts.googleapis.com/css2?family=Cairo:wght@600;800&family=Tajawal:wght@400;500;700&display=swap\" rel=\"stylesheet\">\n<style>\n:root{--bg:#0b0b0d;--card:#16161a;--line:#26262c;--red:#b3122b;--red2:#e11d48;--gold:#d4a84b;--txt:#f4f1ea;--mut:#9a968c}\n*{box-sizing:border-box;margin:0;-webkit-tap-highlight-color:transparent}\nhtml,body{background:var(--bg);color:var(--txt);font-family:Tajawal,system-ui,sans-serif}\nbody{min-height:100vh;padding-bottom:84px}\nbutton{font-family:inherit;cursor:pointer;border:0;color:inherit;background:none}\ninput,textarea,select{font-family:inherit;color:var(--txt)}\n.wrap{max-width:1100px;margin:0 auto;padding:0 16px}\nheader{background:linear-gradient(180deg,#2b050c,var(--bg));padding:18px 0 14px}\nheader h1{font-family:Cairo,sans-serif;font-weight:800;font-size:24px}\nheader .sub{color:var(--gold);font-size:13px;font-weight:500;margin-top:4px}\n.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}\n.grow{flex:1}\n.seg{display:inline-flex;background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:3px}\n.seg button{padding:7px 14px;border-radius:9px;color:var(--mut);font-weight:500;font-size:13px}\n.seg button.on{background:var(--gold);color:#000}\n.btn{background:var(--red);color:#fff;border-radius:12px;padding:9px 16px;font-weight:700;font-size:13px}\n.btn.ghost{background:var(--bg);border:1px solid var(--gold);color:var(--gold)}\n.btn.small{padding:7px 12px;font-size:12px}\nselect.sel{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14px;font-weight:500;min-width:0}\nselect.sel option{background:var(--card);color:var(--txt)}\n.sec{display:flex;align-items:center;gap:8px;color:var(--mut);font-size:12px;font-weight:500;margin:18px 2px 10px}\n.sec i{width:7px;height:7px;border-radius:50%;background:var(--red2)}\n.sec:after{content:\"\";flex:1;height:1px;background:linear-gradient(270deg,#ffffff1c,transparent)}\n.grid{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));column-gap:13px}\n.m0{--cols:3}.m1{--cols:2}.m2{--cols:1}\n@media(min-width:700px){.m0{--cols:5}.m1{--cols:3}.m2{--cols:2}}\n@media(min-width:1000px){.m0{--cols:6}.m1{--cols:4}.m2{--cols:3}}\n.cell{position:relative;padding:0 6px 12px;margin-bottom:12px}\n.cell:before{content:\"\";position:absolute;inset-inline:0;bottom:0;height:1px;background:linear-gradient(90deg,transparent,#ffffff1e,transparent)}\n.cell:after{content:\"\";position:absolute;inset-inline-start:-7px;top:4px;bottom:16px;width:1px;background:linear-gradient(180deg,transparent,#ffffff14,transparent)}\n.tile{position:relative;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#000;border:1px solid var(--line);display:block;width:100%}\n.m0 .tile{border-radius:10px}\n.tile img{width:100%;height:100%;object-fit:cover;display:block}\n.tile.live{cursor:pointer}\n.badge{position:absolute;top:7px;right:7px;background:var(--red2);color:#fff;font-size:11px;font-weight:700;padding:3px 9px;border-radius:20px}\n.m0 .badge{padding:3px 6px;font-size:9px}\n.off{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:#8a8a92;font-size:12px;font-weight:500;text-align:center}\n.nosig{width:34px;height:34px;border:2px solid #4a4a52;border-radius:50%;position:relative}\n.nosig:after{content:\"\";position:absolute;left:50%;top:-4px;bottom:-4px;width:2px;background:#4a4a52;transform:rotate(45deg)}\n.m2 .nosig{width:50px;height:50px}.m0 .nosig{width:24px;height:24px}\n.meta{display:flex;align-items:center;gap:6px;margin-top:7px;padding:0 2px}\n.info{flex:1;min-width:0}\n.nm{font-family:Cairo,sans-serif;font-weight:600;font-size:13px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n.m0 .nm{font-size:11px}.m2 .nm{font-size:16px}\n.nm.dim{color:#9c9ca3}\n.rg{color:var(--mut);font-size:11px;margin-top:1px}.m0 .rg{display:none}\n.tt{color:var(--mut);font-size:12px;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:none}\n.m2 .tt{display:block}\n.sh{width:32px;height:32px;border-radius:50%;background:#ffffff14;display:flex;align-items:center;justify-content:center;flex:none}\n.m0 .sh{width:24px;height:24px}\n.sh svg{width:55%;height:55%;fill:none;stroke:var(--gold);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}\n.empty{color:var(--mut);text-align:center;padding:40px 0;font-size:14px}\n.card{background:var(--card);border:1px solid var(--line);border-radius:14px}\n.add{display:flex;gap:8px;align-items:center;padding:8px}\n.add textarea{flex:1;background:none;border:0;outline:0;font-size:14px;resize:none;padding:8px 6px;height:42px;min-width:0}\n.lbl{color:var(--mut);font-size:12px;font-weight:500;margin:14px 4px 6px}\n.chips{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}\n.chip{flex:none;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:7px 13px;font-size:12px;font-weight:500;color:var(--mut)}\n.chip.on{background:var(--gold);color:#000;border-color:var(--gold)}\n.chip.new{background:var(--bg);border-color:var(--gold);color:var(--gold);font-weight:700}\n.opt{display:flex;align-items:center;gap:12px;padding:12px 14px;border-bottom:1px solid #ffffff0d}\n.opt:last-child{border:0}.opt .t{flex:1}.opt .t b{font-weight:500;font-size:14px;display:block}.opt .t small{color:var(--mut);font-size:11px}\n.tg{width:42px;height:24px;border-radius:12px;background:#33333a;position:relative;flex:none}\n.tg.on{background:var(--red)}\n.tg:after{content:\"\";position:absolute;top:3px;inset-inline-start:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:.15s}\n.tg.on:after{inset-inline-start:21px}\n.crow{display:flex;align-items:center;gap:12px;padding:10px 12px;margin-bottom:8px}\n.av{width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,var(--red),#4a0912);display:flex;align-items:center;justify-content:center;font-family:Cairo,sans-serif;font-weight:800;color:var(--gold);flex:none}\n.cm{flex:1;min-width:0}\n.cm .n{font-family:Cairo,sans-serif;font-weight:600;font-size:14.5px}\n.cm .r{color:var(--gold);font-size:11px;font-weight:500}\n.cm .s{font-size:11.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.cm .s a{color:#6aa7ff;text-decoration:none;direction:ltr;unicode-bidi:plaintext}\n.cm .s.err{color:#f59e0b}\n.act button{padding:6px 8px;font-size:18px;color:#7b7b83}\n.act .star.on{color:var(--gold)}\nnav{position:fixed;bottom:0;inset-inline:0;background:#101013;border-top:1px solid var(--line);display:flex;padding-bottom:env(safe-area-inset-bottom);z-index:20}\nnav button{flex:1;height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:var(--mut);font-size:12px;font-weight:500;position:relative}\nnav button .ic{font-size:19px}\nnav button.on{color:var(--gold)}\nnav button.on:before{content:\"\";position:absolute;top:0;width:44px;height:3px;background:var(--red2);border-radius:0 0 4px 4px}\n.page{display:none}.page.on{display:block}\n/* مشغّل منبثق */\n.modal{position:fixed;inset:0;background:#000d;z-index:50;display:none;align-items:center;justify-content:center;padding:12px}\n.modal.on{display:flex}\n.pbox{width:min(980px,100%);max-height:100%;overflow:auto;background:var(--bg);border:1px solid var(--line);border-radius:16px}\n.pframe{position:relative;aspect-ratio:16/9;background:#000}\n.pframe iframe,.pframe #ytp{position:absolute;inset:0;width:100%;height:100%;border:0}\n.pinfo{padding:14px 16px}\n.pinfo h2{font-family:Cairo,sans-serif;font-size:19px;font-weight:800}\n.pinfo p{color:var(--mut);font-size:13px;margin-top:4px}\n.perr{color:#f59e0b;font-size:13px;margin-top:10px;display:none}\n.others button{display:block;width:100%;text-align:start;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:11px 14px;margin-top:8px;font-family:Cairo,sans-serif;font-weight:600;font-size:14px}\n.dlg{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px;width:min(420px,100%)}\n.dlg h3{font-family:Cairo,sans-serif;font-size:17px;margin-bottom:10px}\n.dlg p{color:var(--mut);font-size:13.5px;line-height:1.7;white-space:pre-line}\n.dlg input,.dlg select{width:100%;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px;font-size:14px;margin-top:8px}\n.dlg .btns{display:flex;gap:8px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap}\n.toast{position:fixed;bottom:84px;inset-inline:0;margin:auto;width:max-content;max-width:90%;background:#222228;border:1px solid var(--line);border-radius:12px;padding:10px 16px;font-size:13px;z-index:60;opacity:0;transition:.2s;pointer-events:none}\n.toast.on{opacity:1}\n</style>\n</head>\n<body>\n<header><div class=\"wrap\">\n  <h1>تطبيق البث الحسيني</h1>\n  <div class=\"sub\" id=\"sub\"></div>\n</div></header>\n\n<main class=\"wrap\">\n  <!-- تبويب البث -->\n  <section class=\"page on\" id=\"pLive\">\n    <div class=\"row\" style=\"margin-top:6px\">\n      <div class=\"seg\" id=\"modeSeg\"><button data-m=\"0\">صغيرة</button><button data-m=\"1\">وسط</button><button data-m=\"2\">كبيرة</button></div>\n      <span class=\"grow\"></span>\n      <button class=\"btn\" id=\"refresh\">⟳ تحديث</button>\n    </div>\n    <div class=\"row\" style=\"margin-top:10px\">\n      <select class=\"sel grow\" id=\"regionSel\"></select>\n      <button class=\"btn ghost\" id=\"shareAll\">📤 مشاركة</button>\n    </div>\n    <div id=\"grid\"></div>\n  </section>\n\n  <!-- تبويب القنوات -->\n  <section class=\"page\" id=\"pManage\">\n    <div class=\"card add\" style=\"margin-top:14px\">\n      <textarea id=\"input\" placeholder=\"الصق رابطًا أو عدة روابط…\" rows=\"1\"></textarea>\n      <button class=\"btn ghost small\" id=\"pasteBtn\">لصق</button>\n      <button class=\"btn\" id=\"addBtn\">إضافة</button>\n    </div>\n    <div class=\"lbl\">المنطقة</div>\n    <div class=\"chips\" id=\"regionChips\"></div>\n    <div class=\"row\" style=\"margin-top:12px\">\n      <button class=\"chip\" id=\"importBtn\">⬆ استيراد ملف</button>\n      <button class=\"chip\" id=\"exportBtn\">⬇ تصدير ملف</button>\n      <input type=\"file\" id=\"file\" accept=\".json,application/json,text/plain,*/*\" hidden>\n    </div>\n    <div class=\"card\" style=\"margin-top:14px\">\n      <div class=\"opt\"><div class=\"t\"><b>المباشر أولًا</b><small>رفع القنوات التي لديها بث للأعلى</small></div><div class=\"tg\" id=\"tgSort\"></div></div>\n      <div class=\"opt\"><div class=\"t\"><b>تحديث تلقائي</b><small>أثناء فتح الصفحة</small></div><div class=\"seg\" id=\"autoSeg\"><button data-a=\"0\">إيقاف</button><button data-a=\"3\">3 د</button><button data-a=\"5\">5 د</button></div></div>\n    </div>\n    <div class=\"lbl\" id=\"cnt\" style=\"margin-top:18px\"></div>\n    <div id=\"list\"></div>\n  </section>\n</main>\n\n<nav>\n  <button id=\"tabLive\" class=\"on\"><span class=\"ic\">▶</span>البث</button>\n  <button id=\"tabManage\"><span class=\"ic\">＋</span>القنوات</button>\n</nav>\n\n<div class=\"modal\" id=\"player\"><div class=\"pbox\">\n  <div class=\"pframe\"><div id=\"ytp\"></div></div>\n  <div class=\"pinfo\">\n    <h2 id=\"pName\"></h2><p id=\"pTitle\"></p><p id=\"pRegion\" style=\"color:var(--gold)\"></p>\n    <div class=\"perr\" id=\"pErr\"></div>\n    <div class=\"row\" style=\"margin-top:12px\">\n      <button class=\"btn ghost small\" id=\"pShare\">مشاركة</button>\n      <a class=\"btn small\" id=\"pYt\" target=\"_blank\" rel=\"noopener\" style=\"text-decoration:none\">فتح في يوتيوب</a>\n      <span class=\"grow\"></span>\n      <button class=\"btn ghost small\" id=\"pClose\">✕ إغلاق</button>\n    </div>\n    <div class=\"lbl\">قنوات أخرى مباشرة</div>\n    <div class=\"others\" id=\"others\"></div>\n  </div>\n</div></div>\n\n<div class=\"modal\" id=\"dlgWrap\"><div class=\"dlg\" id=\"dlg\"></div></div>\n<div class=\"toast\" id=\"toast\"></div>\n\n<script>\n\"use strict\";\nconst $ = (id) => document.getElementById(id);\nconst LS = {\n  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },\n  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },\n};\nconst DEFAULT_REGIONS = [\"القطيف\", \"سيهات\", \"صفوى\", \"العوامية\", \"تاروت\", \"الجش\", \"أم الحمام\", \"الدمام\", \"الخبر\", \"الأحساء\", \"أخرى\"];\nconst esc = (s) => String(s == null ? \"\" : s).replace(/[&<>\"']/g, (c) => ({ \"&\": \"&amp;\", \"<\": \"&lt;\", \">\": \"&gt;\", '\"': \"&quot;\", \"'\": \"&#39;\" }[c]));\nconst wa = (t) => String(t || \"\").replace(/[*_~]/g, \" \").trim();\nconst cut = (t, n) => (t.length <= n ? t : t.slice(0, n - 1).trim() + \"…\");\n\nlet channels = LS.get(\"channels\", [{ src: \"@aljazeera\", name: \"\", region: \"\", pinned: false, customName: false, resolved: \"\" }]);\nlet regions = LS.get(\"regions\", DEFAULT_REGIONS);\nlet S = Object.assign({ mode: 1, sortLive: true, auto: 0, filter: \"*\", selRegion: \"\" }, LS.get(\"settings\", {}));\nlet noEmbed = new Set(LS.get(\"noembed\", []));\nchannels.forEach((c) => { c.state = c.state || \"checking\"; c.token = 0; });\n\nfunction save() {\n  LS.set(\"channels\", channels.map((c) => ({ src: c.src, name: c.name, region: c.region, pinned: !!c.pinned,\n    customName: !!c.customName, resolved: c.resolved || \"\", state: c.state === \"checking\" ? \"none\" : c.state,\n    url: c.url || \"\", title: c.title || \"\", thumb: c.thumb || \"\", vid: c.vid || \"\" })));\n  LS.set(\"regions\", regions);\n  LS.set(\"settings\", S);\n}\nconst label = (c) => c.name || c.src;\nconst visible = () => (S.filter === \"*\" ? channels : channels.filter((c) => c.region === S.filter));\nconst pinnedFirst = (l) => l.filter((c) => c.pinned).concat(l.filter((c) => !c.pinned));\n\nfunction toast(msg) {\n  const t = $(\"toast\"); t.textContent = msg; t.classList.add(\"on\");\n  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove(\"on\"), 2200);\n}\nfunction dialog(html, buttons) {\n  const d = $(\"dlg\"); d.innerHTML = html + '<div class=\"btns\"></div>';\n  const b = d.querySelector(\".btns\");\n  buttons.forEach((x) => {\n    const el = document.createElement(\"button\");\n    el.className = \"btn small\" + (x.ghost ? \" ghost\" : \"\"); el.textContent = x.t;\n    el.onclick = () => { $(\"dlgWrap\").classList.remove(\"on\"); if (x.f) x.f(d); };\n    b.appendChild(el);\n  });\n  $(\"dlgWrap\").classList.add(\"on\");\n}\n\n/* ---------- الفحص ---------- */\nlet queue = [], running = 0;\nfunction check(c, soft) {\n  const my = ++c.token;\n  if (!soft) { c.state = \"checking\"; }\n  render();\n  queue.push(() => doCheck(c, my, soft)); pump();\n}\nfunction pump() {\n  while (running < 3 && queue.length) {\n    const job = queue.shift(); running++;\n    job().finally(() => { running--; pump(); });\n  }\n}\nasync function doCheck(c, my, soft) {\n  let data = null, err = null;\n  try {\n    const r = await fetch(\"/api/live?channel=\" + encodeURIComponent(c.src) + \"&resolved=\" + encodeURIComponent(c.resolved || \"\"));\n    data = await r.json();\n    if (!r.ok) { err = data.error || (\"HTTP \" + r.status); data = null; }\n  } catch (e) { err = \"تعذر الاتصال\"; }\n  if (c.token !== my || !channels.includes(c)) return;\n  if (err) {\n    if (soft && (c.state === \"live\" || c.state === \"none\")) return;\n    c.state = \"error\"; c.err = err;\n  } else {\n    if (data.resolved) c.resolved = data.resolved;\n    if (data.channel && !c.customName) c.name = data.channel;\n    if (data.live) { c.state = \"live\"; c.url = data.url; c.title = data.title; c.thumb = data.thumb; c.vid = data.videoId; }\n    else { c.state = \"none\"; c.url = c.title = c.thumb = c.vid = \"\"; }\n  }\n  save(); render();\n}\nfunction refreshAll(soft) {\n  channels.forEach((c) => { if (!soft) { c.state = \"checking\"; } c.token++; });\n  render();\n  channels.forEach((c) => { const my = c.token; queue.push(() => doCheck(c, my, soft)); });\n  pump();\n}\nlet autoH = null;\nfunction schedule() {\n  clearInterval(autoH);\n  if (S.auto > 0) autoH = setInterval(() => { if (!document.hidden) refreshAll(true); }, S.auto * 60000);\n}\n\n/* ---------- العرض ---------- */\nconst SHARE_SVG = '<svg viewBox=\"0 0 24 24\"><circle cx=\"18\" cy=\"5\" r=\"3\"/><circle cx=\"6\" cy=\"12\" r=\"3\"/><circle cx=\"18\" cy=\"19\" r=\"3\"/><path d=\"M8.6 10.5l6.8-4M8.6 13.5l6.8 4\"/></svg>';\n\nfunction cellHtml(c, i) {\n  const live = c.state === \"live\";\n  let tile;\n  if (live) {\n    tile = '<a class=\"tile live\" data-play=\"' + i + '\"><img loading=\"lazy\" referrerpolicy=\"no-referrer\" src=\"' + esc(c.thumb) + '\" alt=\"\"><span class=\"badge\">' + (S.mode === 0 ? \"●\" : \"● مباشر\") + '</span></a>';\n  } else {\n    const msg = c.state === \"checking\" ? \"جارٍ الفحص…\" : c.state === \"error\" ? \"تعذر الفحص · اضغط للإعادة\" : \"لا يوجد بث\";\n    tile = '<div class=\"tile off\" ' + (c.state === \"error\" ? 'data-retry=\"' + i + '\" style=\"cursor:pointer;color:#f59e0b\"' : \"\") + '><div class=\"nosig\"></div><span>' + msg + '</span></div>';\n  }\n  return '<div class=\"cell\">' + tile + '<div class=\"meta\"><div class=\"info\"><div class=\"nm' + (live ? \"\" : \" dim\") + '\" dir=\"auto\">' + esc(label(c)) + '</div>' +\n    (c.region ? '<div class=\"rg\">📍 ' + esc(c.region) + '</div>' : \"\") +\n    (live && c.title ? '<div class=\"tt\" dir=\"auto\">' + esc(c.title) + '</div>' : \"\") + '</div>' +\n    (live ? '<button class=\"sh\" data-share=\"' + i + '\" title=\"مشاركة\">' + SHARE_SVG + '</button>' : \"\") + '</div></div>';\n}\nfunction gridSection(title, dot, list) {\n  if (!list.length) return \"\";\n  return '<div class=\"sec\">' + (dot ? '<i style=\"background:' + dot + '\"></i>' : \"\") + title + '</div><div class=\"grid m' + S.mode + '\">' +\n    list.map((c) => cellHtml(c, channels.indexOf(c))).join(\"\") + \"</div>\";\n}\nfunction renderGrid() {\n  const vis = visible();\n  let html;\n  if (!channels.length) html = '<div class=\"empty\">أضف قنوات من تبويب «القنوات» لتظهر هنا.</div>';\n  else if (!vis.length) html = '<div class=\"empty\">لا توجد قنوات في هذه المنطقة.</div>';\n  else if (S.sortLive) {\n    html = gridSection(\"مباشر الآن\", \"var(--red2)\", pinnedFirst(vis.filter((c) => c.state === \"live\"))) +\n           gridSection(\"لا يوجد بث\", \"#666670\", pinnedFirst(vis.filter((c) => c.state !== \"live\")));\n  } else html = '<div style=\"height:14px\"></div><div class=\"grid m' + S.mode + '\">' + pinnedFirst(vis).map((c) => cellHtml(c, channels.indexOf(c))).join(\"\") + \"</div>\";\n  $(\"grid\").innerHTML = html;\n  document.querySelectorAll(\"#modeSeg button\").forEach((b) => b.classList.toggle(\"on\", +b.dataset.m === S.mode));\n  // قائمة المناطق\n  const all = [\"*\"].concat(regions);\n  channels.forEach((c) => { if (c.region && !all.includes(c.region)) all.push(c.region); });\n  all.push(\"\");\n  const sel = $(\"regionSel\"); let opts = \"\";\n  all.forEach((v) => {\n    let n = 0, live = 0;\n    channels.forEach((c) => { if (v === \"*\" || c.region === v) { n++; if (c.state === \"live\") live++; } });\n    if (n === 0 && v !== \"*\" && v !== S.filter) return;\n    opts += '<option value=\"' + esc(v) + '\"' + (v === S.filter ? \" selected\" : \"\") + \">📍 المنطقة: \" +\n      (v === \"*\" ? \"الكل\" : v === \"\" ? \"غير محددة\" : esc(v)) + \" (\" + n + (live ? \" · \" + live + \" مباشر\" : \"\") + \")</option>\";\n  });\n  sel.innerHTML = opts;\n}\nfunction renderList() {\n  $(\"cnt\").textContent = \"القنوات المضافة (\" + channels.length + \")\";\n  if (!channels.length) { $(\"list\").innerHTML = '<div class=\"empty\">لم تُضف أي قناة بعد.</div>'; return; }\n  $(\"list\").innerHTML = channels.map((c, i) => {\n    const nm = label(c), letter = (nm.replace(/^[@\\s]+/, \"\")[0] || \"؟\");\n    let sub;\n    if (c.state === \"live\") sub = '<div class=\"s\"><a href=\"' + esc(c.url) + '\" target=\"_blank\" rel=\"noopener\">● ' + esc(c.url) + \"</a></div>\";\n    else if (c.state === \"error\") sub = '<div class=\"s err\">⚠ ' + esc(c.err || \"\") + \"</div>\";\n    else if (c.state === \"checking\") sub = '<div class=\"s\">جارٍ الفحص…</div>';\n    else sub = '<div class=\"s\">لا يوجد بث حاليا</div>';\n    return '<div class=\"card crow\"><div class=\"av\">' + esc(letter) + '</div><div class=\"cm\"><div class=\"n\" dir=\"auto\">' + esc(nm) + \"</div>\" +\n      (c.region ? '<div class=\"r\">📍 ' + esc(c.region) + \"</div>\" : \"\") + sub + '</div><div class=\"act\">' +\n      '<button class=\"star' + (c.pinned ? \" on\" : \"\") + '\" data-pin=\"' + i + '\">' + (c.pinned ? \"★\" : \"☆\") + '</button>' +\n      '<button data-edit=\"' + i + '\">✎</button><button data-del=\"' + i + '\">✕</button></div></div>';\n  }).join(\"\");\n}\nfunction renderChips() {\n  let h = '<button class=\"chip' + (S.selRegion === \"\" ? \" on\" : \"\") + '\" data-r=\"\">غير محددة</button>';\n  regions.forEach((r) => { h += '<button class=\"chip' + (S.selRegion === r ? \" on\" : \"\") + '\" data-r=\"' + esc(r) + '\">' + esc(r) + \"</button>\"; });\n  h += '<button class=\"chip new\" id=\"newRegion\">＋ جديدة</button>';\n  $(\"regionChips\").innerHTML = h;\n  $(\"tgSort\").classList.toggle(\"on\", S.sortLive);\n  document.querySelectorAll(\"#autoSeg button\").forEach((b) => b.classList.toggle(\"on\", +b.dataset.a === S.auto));\n}\nfunction render() {\n  renderGrid(); renderList();\n  const vis = visible(), live = vis.filter((c) => c.state === \"live\").length;\n  $(\"sub\").textContent = curTab === 0\n    ? \"البث المباشر الآن · \" + live + \" من \" + vis.length + (S.filter !== \"*\" ? \" · \" + (S.filter || \"غير محددة\") : \"\")\n    : \"إدارة القنوات\";\n}\n\n/* ---------- تبويبات ---------- */\nlet curTab = 0;\nfunction showTab(t) {\n  curTab = t;\n  $(\"pLive\").classList.toggle(\"on\", t === 0); $(\"pManage\").classList.toggle(\"on\", t === 1);\n  $(\"tabLive\").classList.toggle(\"on\", t === 0); $(\"tabManage\").classList.toggle(\"on\", t === 1);\n  render(); window.scrollTo(0, 0);\n}\n$(\"tabLive\").onclick = () => showTab(0);\n$(\"tabManage\").onclick = () => showTab(1);\n\n/* ---------- إضافة / استيراد / تصدير ---------- */\nconst exists = (src) => channels.some((c) => c.src.toLowerCase() === src.toLowerCase());\nfunction newChannel(src, extra) {\n  return Object.assign({ src, name: \"\", region: \"\", pinned: false, customName: false, resolved: \"\", state: \"checking\", token: 0 }, extra || {});\n}\nfunction addFromInput() {\n  const text = $(\"input\").value.trim(); if (!text) return;\n  let added = 0, dup = 0;\n  text.split(/\\s+/).forEach((q) => {\n    if (!q) return;\n    if (exists(q)) { dup++; return; }\n    channels.push(newChannel(q, { region: S.selRegion })); added++;\n  });\n  $(\"input\").value = \"\";\n  if (dup) toast(dup + \" مضافة مسبقًا\");\n  save(); render();\n  channels.forEach((c) => { if (c.state === \"checking\") check(c, false); });\n}\n$(\"addBtn\").onclick = addFromInput;\n$(\"pasteBtn\").onclick = async () => {\n  try { const t = await navigator.clipboard.readText(); if (t) { $(\"input\").value = t; return; } } catch (e) {}\n  toast(\"تعذر اللصق، الصق يدويًا في الخانة\");\n};\n$(\"regionChips\").onclick = (e) => {\n  const b = e.target.closest(\"button\"); if (!b) return;\n  if (b.id === \"newRegion\") {\n    dialog(\"<h3>منطقة جديدة</h3><input id=\\\"nr\\\" placeholder=\\\"اسم المنطقة\\\">\", [\n      { t: \"إلغاء\", ghost: 1 },\n      { t: \"إضافة\", f: (d) => { const v = d.querySelector(\"#nr\").value.trim(); if (!v) return; if (!regions.includes(v)) regions.push(v); S.selRegion = v; save(); renderChips(); } },\n    ]);\n    return;\n  }\n  S.selRegion = b.dataset.r; save(); renderChips();\n};\n$(\"tgSort\").onclick = () => { S.sortLive = !S.sortLive; save(); renderChips(); renderGrid(); };\n$(\"autoSeg\").onclick = (e) => { const b = e.target.closest(\"button\"); if (!b) return; S.auto = +b.dataset.a; save(); renderChips(); schedule(); };\n$(\"modeSeg\").onclick = (e) => { const b = e.target.closest(\"button\"); if (!b) return; S.mode = +b.dataset.m; save(); renderGrid(); };\n$(\"regionSel\").onchange = (e) => { S.filter = e.target.value; save(); render(); };\n$(\"refresh\").onclick = () => refreshAll(false);\n\nfunction exportJson() {\n  return JSON.stringify({ app: \"البث الحسيني\", version: 1, date: new Date().toISOString().slice(0, 16).replace(\"T\", \" \"), regions,\n    channels: channels.map((c) => ({ link: c.src, name: c.name, region: c.region, pinned: !!c.pinned, customName: !!c.customName })) }, null, 2);\n}\n$(\"exportBtn\").onclick = () => {\n  if (!channels.length) return toast(\"لا توجد قنوات للتصدير\");\n  const blob = new Blob([exportJson()], { type: \"application/json\" });\n  const a = document.createElement(\"a\");\n  a.href = URL.createObjectURL(blob);\n  a.download = \"husseini-channels-\" + new Date().toISOString().slice(0, 10) + \".json\";\n  document.body.appendChild(a); a.click(); a.remove();\n  setTimeout(() => URL.revokeObjectURL(a.href), 3000);\n};\n$(\"importBtn\").onclick = () => $(\"file\").click();\n$(\"file\").onchange = async (e) => {\n  const f = e.target.files[0]; e.target.value = \"\"; if (!f) return;\n  const text = await f.text();\n  let parsed = [], regs = [];\n  try {\n    const t = text.replace(/^﻿/, \"\").trim();\n    if (t.startsWith(\"{\")) {\n      const o = JSON.parse(t); regs = o.regions || [];\n      (o.channels || []).forEach((j) => { if (j.link) parsed.push(newChannel(String(j.link).trim(), { name: j.name || \"\", region: j.region || \"\", pinned: !!j.pinned, customName: !!j.customName })); });\n    } else {\n      t.split(\"\\n\").forEach((line) => {\n        if (!line.trim()) return; const p = line.split(\"\\t\");\n        if (p.length >= 3) parsed.push(newChannel(p[2].trim(), { region: p[0].trim(), name: p[1].trim() }));\n        else line.trim().split(/\\s+/).forEach((q) => parsed.push(newChannel(q)));\n      });\n    }\n  } catch (err) { return toast(\"الملف غير صالح\"); }\n  const seen = new Set(); parsed = parsed.filter((c) => c.src && !seen.has(c.src.toLowerCase()) && seen.add(c.src.toLowerCase()));\n  if (!parsed.length) return toast(\"لا توجد قنوات في هذا الملف\");\n  const fresh = parsed.filter((c) => !exists(c.src)).length;\n  const apply = (replace) => {\n    if (replace) { channels.forEach((c) => c.token++); channels = []; }\n    let n = 0;\n    parsed.forEach((c) => { if (exists(c.src)) return; channels.push(c); n++; if (c.region && !regions.includes(c.region)) regions.push(c.region); });\n    regs.forEach((r) => { if (r && !regions.includes(r)) regions.push(r); });\n    save(); render(); renderChips();\n    channels.forEach((c) => { if (c.state === \"checking\") check(c, false); });\n    toast((replace ? \"تم الاستبدال: \" : \"تمت الإضافة: \") + n + \" قناة\");\n  };\n  dialog(\"<h3>استيراد القنوات</h3><p>في الملف \" + parsed.length + \" قناة، منها \" + fresh + \" جديدة.\\n«دمج»: يضيف الجديدة ويُبقي قائمتك.\\n«استبدال»: يستبدل قائمتك بقائمة الملف.</p>\", [\n    { t: \"إلغاء\", ghost: 1 }, { t: \"استبدال\", ghost: 1, f: () => apply(true) }, { t: \"دمج\", f: () => apply(false) },\n  ]);\n};\n\n/* ---------- أزرار القائمة والبطاقات ---------- */\n$(\"list\").onclick = (e) => {\n  const b = e.target.closest(\"button\"); if (!b) return;\n  const d = b.dataset;\n  if (d.pin != null) { const c = channels[+d.pin]; c.pinned = !c.pinned; save(); render(); }\n  else if (d.del != null) {\n    const c = channels[+d.del];\n    dialog(\"<h3>حذف القناة؟</h3><p>\" + esc(label(c)) + \"</p>\", [{ t: \"إلغاء\", ghost: 1 }, { t: \"حذف\", f: () => { c.token++; channels.splice(channels.indexOf(c), 1); save(); render(); } }]);\n  } else if (d.edit != null) {\n    const c = channels[+d.edit];\n    let opts = '<option value=\"\">غير محددة</option>' + regions.map((r) => '<option value=\"' + esc(r) + '\"' + (r === c.region ? \" selected\" : \"\") + \">\" + esc(r) + \"</option>\").join(\"\");\n    dialog('<h3>تعديل القناة</h3><input id=\"en\" value=\"' + esc(label(c)) + '\"><select id=\"er\">' + opts + \"</select>\", [\n      { t: \"إلغاء\", ghost: 1 },\n      { t: \"حفظ\", f: (dl) => {\n        const nn = dl.querySelector(\"#en\").value.trim();\n        if (!nn || nn === c.src) c.customName = false; else { c.name = nn; c.customName = true; }\n        c.region = dl.querySelector(\"#er\").value; save(); render();\n      } },\n    ]);\n  }\n};\nfunction shareChannel(c) { doShare(label(c) + \"\\n\" + c.url); }\nfunction doShare(text) {\n  if (navigator.share) { navigator.share({ text }).catch(() => {}); return; }\n  window.open(\"https://wa.me/?text=\" + encodeURIComponent(text), \"_blank\");\n}\n$(\"grid\").onclick = (e) => {\n  const sh = e.target.closest(\"[data-share]\");\n  if (sh) { e.preventDefault(); shareChannel(channels[+sh.dataset.share]); return; }\n  const rt = e.target.closest(\"[data-retry]\");\n  if (rt) { check(channels[+rt.dataset.retry], false); return; }\n  const pl = e.target.closest(\"[data-play]\");\n  if (pl) { e.preventDefault(); openPlayer(channels[+pl.dataset.play]); }\n};\n\n/* ---------- مشاركة قائمة المباشر برسالة منسقة ---------- */\n$(\"shareAll\").onclick = () => {\n  const live = visible().filter((c) => c.state === \"live\" && c.url);\n  if (!live.length) return toast(\"لا توجد بثوث مباشرة الآن\");\n  const order = regions.slice(); live.forEach((c) => { if (c.region && !order.includes(c.region)) order.push(c.region); }); order.push(\"\");\n  const bar = \"━━━━━━━━━━━━━━━\";\n  const when = new Intl.DateTimeFormat(\"ar\", { weekday: \"long\", day: \"numeric\", month: \"long\", year: \"numeric\", hour: \"2-digit\", minute: \"2-digit\" }).format(new Date());\n  let m = \"🔴 *البث المباشر الآن*\\n🗓 \" + when + \"\\n🟢 \" + live.length + (live.length === 1 ? \" بث مباشر\" : \" بثوث مباشرة\") + \"\\n\";\n  order.forEach((r) => {\n    const g = pinnedFirst(live.filter((c) => c.region === r)); if (!g.length) return;\n    m += \"\\n\" + bar + \"\\n\" + (r ? \"📍 *\" + wa(r) + \"*\" : \"🌐 *أخرى*\") + \"  (\" + g.length + \")\\n\";\n    g.forEach((c) => {\n      m += \"\\n\" + (c.pinned ? \"⭐ \" : \"🔸 \") + \"*\" + wa(label(c)) + \"*\\n\";\n      if (c.title && c.title !== label(c)) m += \"📝 _\" + wa(cut(c.title, 60)) + \"_\\n\";\n      m += \"▶️ \" + c.url + \"\\n\";\n    });\n  });\n  m += \"\\n\" + bar + \"\\n📲 _أُرسلت من تطبيق البث الحسيني_\";\n  doShare(m);\n};\n\n/* ---------- المشغّل ---------- */\nlet ytReady = null, ytp = null, curVid = null, curList = [];\nfunction loadYT() {\n  if (ytReady) return ytReady;\n  ytReady = new Promise((res) => {\n    if (window.YT && YT.Player) return res();\n    window.onYouTubeIframeAPIReady = res;\n    const s = document.createElement(\"script\"); s.src = \"https://www.youtube.com/iframe_api\"; document.head.appendChild(s);\n  });\n  return ytReady;\n}\nfunction openPlayer(c) {\n  if (!c.vid || noEmbed.has(c.vid)) { window.open(c.url, \"_blank\"); return; }\n  curList = pinnedFirst(visible().filter((x) => x.state === \"live\" && x.vid));\n  showVideo(c);\n  $(\"player\").classList.add(\"on\");\n}\nasync function showVideo(c) {\n  curVid = c.vid;\n  $(\"pName\").textContent = label(c); $(\"pTitle\").textContent = c.title || \"\";\n  $(\"pRegion\").textContent = c.region ? \"📍 \" + c.region : \"\";\n  $(\"pYt\").href = c.url; $(\"pErr\").style.display = \"none\";\n  $(\"pShare\").onclick = () => shareChannel(c);\n  $(\"others\").innerHTML = curList.filter((x) => x !== c).map((x) => '<button data-o=\"' + channels.indexOf(x) + '\">🔴  ' + esc(label(x)) + \"</button>\").join(\"\");\n  await loadYT();\n  if (ytp && ytp.loadVideoById) { ytp.loadVideoById(c.vid); return; }\n  ytp = new YT.Player(\"ytp\", { width: \"100%\", height: \"100%\", videoId: c.vid,\n    playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1 },\n    events: { onError: (ev) => {\n      noEmbed.add(curVid); LS.set(\"noembed\", Array.from(noEmbed));\n      $(\"pErr\").textContent = \"هذه القناة لا تسمح بالتشغيل داخل الصفحة (رمز \" + ev.data + \"). اضغط «فتح في يوتيوب».\";\n      $(\"pErr\").style.display = \"block\";\n    } } });\n}\n$(\"others\").onclick = (e) => { const b = e.target.closest(\"button\"); if (b) showVideo(channels[+b.dataset.o]); };\nfunction closePlayer() { $(\"player\").classList.remove(\"on\"); if (ytp && ytp.stopVideo) ytp.stopVideo(); }\n$(\"pClose\").onclick = closePlayer;\n$(\"player\").onclick = (e) => { if (e.target.id === \"player\") closePlayer(); };\ndocument.addEventListener(\"keydown\", (e) => { if (e.key === \"Escape\") closePlayer(); });\n\n/* ---------- بدء ---------- */\nrenderChips(); render(); schedule();\nrefreshAll(true);\n</script>\n</body>\n</html>\n";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/live") return api(url, ctx);
    if (url.pathname === "/favicon.ico") return new Response(null, { status: 204 });
    return new Response(HTML, {
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" },
    });
  },
};
