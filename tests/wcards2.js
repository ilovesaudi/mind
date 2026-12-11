const { chromium } = require('playwright'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAKCAIAAAA7N+mxAAAAFUlEQVR4nGNQmHCBbMQwqnlUMyEEAPm+LBDvWpQpAAAAAElFTkSuQmCC';
(async () => {
  const b = await chromium.launch(); const errs = []; const c = await b.newContext({ viewport: { width: 1000, height: 800 } }); const p = await c.newPage(); p.on("pageerror", e => { errs.push(e.message); console.log("PE", e.message); });
  await c.route('https://s.qatif.link/**', r => { const u = new URL(r.request().url()); const H = { 'access-control-allow-origin': '*' };
    if (u.pathname === '/p') return r.fulfill({ status: 200, contentType: 'application/json', headers: H, body: JSON.stringify({ t: 'عنوان مجلوب', d: 'وصف مجلوب', a: 'قناة', i: 'https://x.test/og.png', h: 'example.com' }) });
    if (u.pathname === '/pi') return r.fulfill({ status: 200, contentType: 'image/png', headers: H, body: Buffer.from(PNG.split(',')[1], 'base64') }); r.fulfill({ status: 404, body: '' }); });
  await p.addInitScript(() => { try { localStorage.setItem('zakerati.pvhost', 'https://pv.test'); localStorage.setItem('zakerati.pgtab', JSON.stringify({ s: 'r', y: .3, open: true })); } catch (_) {} });
  await p.goto(process.env.APP_URL || ('file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit')); await p.waitForTimeout(2500);
  const sites = ['https://www.youtube.com/watch?v=aaa', 'https://t.me/x', 'https://wa.me/1', 'https://example.com/a', 'https://youtu.be/bbb', 'https://example.org'];
  await p.evaluate(({ sites, PNG }) => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.template = 'webcards';
    const cs = []; for (let i = 0; i < 30; i++) cs.push({ id: 'c' + i, text: 'رقية بآيات سورة البقرة للشيخ ' + i, desc: 'وصف طويل نسبياً يظهر في العرض الكامل فقط', link: sites[i % 6], lki: i % 4 === 2 ? undefined : PNG, children: [] });
    m.tree = { id: 'root', text: 'مكتبة الروابط', children: cs }; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, { sites, PNG });
  await p.reload(); await p.waitForFunction(() => !document.querySelector('#pgbar').hidden && document.querySelector('#pgbar').classList.contains('wcm'), null, { timeout: 15000 }); await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
  const sel = (k, v) => p.selectOption('[data-ws="' + k + '"]', v);
  await sel('wk', 'p'); await sel('wn', '12'); await p.waitForTimeout(600);
  const perPage = await p.evaluate(() => { const ys = [...document.querySelectorAll('.wcard')].map(e => Math.floor(parseFloat(e.style.top) / 896)); const o = {}; ys.forEach(y => o[y] = (o[y] || 0) + 1); return o; });
  ok(perPage[0] === 12 && perPage[1] === 12, 'twelve cards per sheet in the picture grid: ' + JSON.stringify(perPage));
  await p.screenshot({ path: '/tmp/wd1.png' });
  await sel('wf', 'c'); await p.waitForTimeout(500); ok(await p.locator('.wcard.fc').count() === 30, 'coloured frame'); await p.screenshot({ path: '/tmp/wd2.png' });
  for (const n of ['6', '9', '16', '20']) { await sel('wn', n); await p.waitForTimeout(500); const pp = await p.evaluate(() => { const ys = [...document.querySelectorAll('.wcard')].map(e => Math.floor(parseFloat(e.style.top) / 896)); return ys.filter(y => y === 0).length; }); ok(pp === +n, n + ' per sheet -> ' + pp); }
  await sel('wd', 'i'); await p.waitForTimeout(400); ok(await p.locator('.wcard.m-i').count() === 23 && await p.locator('.m-i .wct:visible').count() === 0 && await p.locator('.wcard.m-t').count() === 7, 'image only hides titles (a card without a picture keeps its title)');
  await p.screenshot({ path: '/tmp/wd3.png' });
  await sel('wd', 'f'); await sel('wk', 'c'); await sel('wf', ''); await sel('wn', ''); await p.waitForTimeout(500);
  // buttons: open / copy / refresh (the footer buttons are not exported)
  const btn = p.locator('.wcard').first(); ok(await btn.locator('.wcbs a[href]').count() === 1 && await btn.locator('[data-badge="lkcopy"]').count() === 1 && await btn.locator('[data-badge="lkref"]').count() === 1, 'open, copy and refresh buttons');
  const pop = c.waitForEvent('page', { timeout: 3000 }).catch(() => null); await btn.locator('.wcbs a').click(); const np = await pop; ok(!!np, 'open button opens the link in a new tab'); if (np) await np.close().catch(() => {});
  await btn.locator('[data-badge="lkcopy"]').click(); await p.waitForTimeout(300); ok((await c.pages()).length === 1, 'copy does not open anything');
  // fetch flags: title + picture on, description off by default
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.tree.children.unshift({ id: 'nn', text: 'فرع جديد', link: 'https://example.com/new', children: [] }); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2500);
  await p.locator('.wcard[data-id="nn"] [data-badge="lkref"]').click(); await p.waitForTimeout(1200);
  let n0 = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps[l.current].tree.children.find(x => x.id === 'nn'); });
  ok(n0.text === 'عنوان مجلوب' && !n0.desc && !!n0.lki, 'default fetch: title + picture, no description');
  await p.evaluate(() => localStorage.setItem('zakerati.lkfetch', JSON.stringify({ t: 0, i: 1, d: 1 }))); 
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const n = l.maps[l.current].tree.children.find(x => x.id === 'nn'); n.text = 'فرع جديد'; delete n.lki; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }); await p.reload(); await p.waitForTimeout(2500);
  await p.locator('.wcard[data-id="nn"] [data-badge="lkref"]').click(); await p.waitForTimeout(1200);
  n0 = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps[l.current].tree.children.find(x => x.id === 'nn'); });
  ok(n0.text === 'فرع جديد' && n0.desc === 'وصف مجلوب' && !!n0.lki, 'flags: picture + description only, title untouched');
  // per-card display
  await p.locator('.wcard[data-id="nn"]').click({ position: { x: 20, y: 10 } }); await p.click('#bDet'); await p.waitForTimeout(300); await p.click('[data-tool="link"]'); await p.waitForTimeout(250);
  await p.click('[data-lkt="w"]'); await p.waitForTimeout(600);
  ok(await p.locator('[data-wdn]').count() === 4 && await p.locator('[data-lkf]').count() === 3, 'link tool offers the per-card display and the fetch switches');
  await p.click('[data-wdn="i"]'); await p.waitForTimeout(400); ok(await p.locator('.wcard[data-id="nn"].m-i').count() === 1, 'one card shows the picture only');
  // the link title (YouTube/page title) is stored beside the node's own text and shown on the card
  await p.locator('.wcard[data-id="c0"]').click({ position: { x: 20, y: 10 } }); await p.waitForTimeout(400);
  if (!(await p.locator('[data-lkt]').count())) { await p.click('[data-tool="link"]').catch(() => {}); await p.waitForTimeout(250); }
  await p.click('[data-lkt="w"]'); await p.waitForTimeout(500);
  if (!(await p.locator('[data-lkf="t"].on').count())) { await p.click('[data-lkf="t"]'); await p.waitForTimeout(200); }
  await p.click('[data-lkfetch]'); await p.waitForTimeout(1300);
  const c0 = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps[l.current].tree.children.find(x => x.id === 'c0'); });
  ok(c0.lkt === 'عنوان مجلوب' && /^رقية/.test(c0.text), 'fetch keeps the node text and stores the link title');
  { const tt = (await p.locator('.wcard[data-id="c0"] .wct').innerText()).trim(); ok(tt === 'عنوان مجلوب', 'the card shows the link title ' + tt); }
  await p.click('[data-lts="n"]'); await p.waitForTimeout(400);
  ok(/^رقية/.test((await p.locator('.wcard[data-id="c0"] .wct').innerText()).trim()), 'the user can show the node title instead');
  ok(errs.length === 0, 'no page errors ' + errs.join('|')); console.log(fails ? 'FAILS ' + fails : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})();
