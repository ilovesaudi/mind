import w from '../tools/share-worker/worker.js';
const docs = {
  OPENOPENOPEN1: { ti:{stringValue:'خطة <b>"رحلة"</b> الصيف'}, ds:{stringValue:'خريطة ذهنية · 24 عقدة'}, th:{stringValue:Buffer.from([0xff,0xd8,0xff,0xd9]).toString('base64')}, enc:{nullValue:null}, t:{integerValue:'123'} },
  LOCKEDLOCKED1: { ti:{stringValue:''}, enc:{mapValue:{fields:{}}}, t:{integerValue:'5'} },
};
globalThis.fetch = async url => { const id = /shares\/(.+)$/.exec(url)[1]; return docs[id] ? new Response(JSON.stringify({ fields: docs[id] }), { status: 200 }) : new Response('{}', { status: 403 }); };
let bad = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) bad++; };
let r = await w.fetch(new Request('https://s.qatif.link/OPENOPENOPEN1/slug')); let t = await r.text();
ok(r.status === 200 && t.includes('og:title" content="خطة &lt;b&gt;&quot;رحلة&quot;&lt;/b&gt; الصيف · ذاكرتي'), 'title shown and HTML-escaped');
ok(t.includes('/i/OPENOPENOPEN1.jpg?v=123') && t.includes('summary_large_image'), 'thumbnail in card'); ok(t.includes('replace("https://mind.qatif.link/#s/OPENOPENOPEN1")'), 'redirects to the app');
r = await w.fetch(new Request('https://s.qatif.link/i/OPENOPENOPEN1.jpg')); const b = new Uint8Array(await r.arrayBuffer()); ok(r.headers.get('content-type') === 'image/jpeg' && b.length === 4 && b[0] === 0xff, 'jpeg served');
r = await w.fetch(new Request('https://s.qatif.link/LOCKEDLOCKED1')); t = await r.text(); ok(t.includes('🔒') && !t.includes('/i/') && t.includes('icon-512.png'), 'locked link: generic card, no image');
r = await w.fetch(new Request('https://s.qatif.link/i/LOCKEDLOCKED1.jpg')); ok(r.status === 404, 'locked thumbnail refused');
r = await w.fetch(new Request('https://s.qatif.link/GONEGONEGONE1')); t = await r.text(); ok(r.status === 404 && t.includes('غير متاح'), 'missing link: 404 card');
r = await w.fetch(new Request('https://s.qatif.link/x')); ok(r.status === 302, 'bad id goes to the app');
console.log(bad ? 'FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
