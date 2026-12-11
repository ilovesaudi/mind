import w from '../tools/share-worker/worker.js';
const PAGE = `<!doctype html><html><head><title>عنوان &amp; احتياطي</title><meta name="description" content="وصف عادي">
<meta property="og:title" content="تطبيق &quot;الأذان&quot;"><meta property="og:description" content="أذان .. وعبادة وأكثر"><meta property="og:image" content="/og.png"></head><body>${'x'.repeat(400000)}</body></html>`;
const calls = [];
globalThis.fetch = async (url, o = {}) => {
  calls.push(String(url)); const u = new URL(url);
  if (u.hostname === 'adhan.qatif.link' && u.pathname === '/') return new Response(PAGE, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  if (u.hostname === 'adhan.qatif.link' && u.pathname === '/og.png') return new Response(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]), { status: 200, headers: { 'content-type': 'image/png' } });
  if (u.hostname === 'www.youtube.com' && u.pathname === '/oembed') return new Response(JSON.stringify({ title: 'عنوان الفيديو', author_name: 'القناة', thumbnail_url: 'https://i.ytimg.com/vi/abc123XYZ_-/hqdefault.jpg' }), { status: 200, headers: { 'content-type': 'application/json' } });
  if (u.hostname === 'www.youtube.com' && u.pathname === '/watch' && u.searchParams.get('v') === 'DESC1') return new Response('<html><head><meta property="og:description" content="وصف الفيديو الحقيقي"></head></html>', { status: 200, headers: { 'content-type': 'text/html' } });
  if (u.hostname === 'files.example.com') return new Response('%PDF', { status: 200, headers: { 'content-type': 'application/pdf' } });
  if (u.hostname === 'down.example.com') return new Response('no', { status: 500 });
  return new Response('{}', { status: 403 });
};
let bad = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) bad++; };
const H = { Origin: 'https://mind.qatif.link' }, req = (path, h = H, method = 'GET') => w.fetch(new Request('https://s.qatif.link' + path, { method, headers: h }));
const q = u => '/p?u=' + encodeURIComponent(u);
let r = await req(q('https://adhan.qatif.link/')), j = await r.json();
ok(r.status === 200 && j.t === 'تطبيق "الأذان"' && j.d === 'أذان .. وعبادة وأكثر' && j.i === 'https://adhan.qatif.link/og.png' && j.h === 'adhan.qatif.link', 'reads title / description / absolute image / host: ' + JSON.stringify(j));
ok(r.headers.get('access-control-allow-origin') === 'https://mind.qatif.link', 'CORS only for the app origin');
r = await req(q('https://adhan.qatif.link/'), {}); ok(r.status === 403, 'no Origin header: refused');
r = await req(q('https://adhan.qatif.link/'), { Origin: 'https://evil.example' }); ok(r.status === 403 && !r.headers.get('access-control-allow-origin'), 'other origin: refused, no CORS header');
for (const bad of ['http://localhost/', 'http://127.0.0.1/', 'http://192.168.1.1/x', 'file:///etc/passwd', 'ftp://adhan.qatif.link/', 'https://adhan.qatif.link:8443/', 'https://user:pw@adhan.qatif.link/', 'http://intranet/', 'http://box.local/', 'javascript:alert(1)', '']) { const n0 = calls.length; r = await req(q(bad)); ok(r.status === 400 && calls.length === n0, 'refused without fetching: ' + (bad || '(empty)')); }
r = await req(q('https://youtu.be/abc123XYZ_-?si=1')); j = await r.json(); ok(r.status === 200 && j.t === 'عنوان الفيديو' && j.a === 'القناة' && j.d === '' && j.i === 'https://i.ytimg.com/vi/abc123XYZ_-/mqdefault.jpg', 'YouTube: title + channel + picture through oEmbed');
r = await req(q('https://www.youtube.com/watch?v=DESC1')); j = await r.json(); ok(j.d === 'وصف الفيديو الحقيقي' && j.t === 'عنوان الفيديو', 'YouTube: real description when the watch page is readable');
r = await req(q('https://files.example.com/a.pdf')); ok(r.status === 415, 'non-HTML page: 415');
r = await req(q('https://down.example.com/')); ok(r.status === 502, 'upstream error: 502');
r = await req('/pi?u=' + encodeURIComponent('https://adhan.qatif.link/og.png')); const b = new Uint8Array(await r.arrayBuffer());
ok(r.status === 200 && r.headers.get('content-type') === 'image/png' && b.length === 7 && r.headers.get('access-control-allow-origin') === 'https://mind.qatif.link', 'image proxy: bytes + type + CORS');
r = await req('/pi?u=' + encodeURIComponent('https://adhan.qatif.link/')); ok(r.status === 415, 'image route refuses an HTML page');
r = await req('/p', H, 'OPTIONS'); ok(r.status === 204 && r.headers.get('access-control-allow-origin') === 'https://mind.qatif.link', 'preflight answered');
r = await w.fetch(new Request('https://s.qatif.link/x')); ok(r.status === 302, 'share routes unchanged (bad id goes to the app)');
console.log(bad ? 'FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
