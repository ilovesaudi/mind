const { chromium } = require('playwright'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABQAAAAKCAIAAAA7N+mxAAAAFUlEQVR4nGNQmHCBbMQwqnlUMyEEAPm+LBDvWpQpAAAAAElFTkSuQmCC', 'base64');
(async () => {
  const b = await chromium.launch(); const errs = []; const c = await b.newContext({ viewport: { width: 1000, height: 800 } }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await c.route('https://s.qatif.link/**', r => {
    const u = new URL(r.request().url());
    if (u.pathname === '/p' && /youtu/.test(u.searchParams.get('u') || '')) return r.fulfill({ status: 502, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"e":"status"}' });
    if (u.pathname === '/p') return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ t: 'أذان القطيف', d: 'مواقيت الصلاة', i: 'https://x.test/og.png', h: 'adhan.qatif.link' }) });
    if (u.pathname === '/pi') return r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PNG });
    r.fulfill({ status: 404, body: '' });
  });
  await p.addInitScript(() => { try { localStorage.setItem('zakerati.pvhost', 'https://pv.test'); } catch (_) {} });
  await p.goto(process.env.APP_URL || ('file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit')); await p.waitForTimeout(1700);
  await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
  const rec = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree; const f = x => x.text === 'موقع' ? x : (x.children || []).map(f).find(Boolean); const n = f(t); return n ? { text: n.text, desc: n.desc, link: n.link, lm: n.lm, lki: n.lki ? n.lki.length : 0 } : null; });
  await p.click('#nodes .tn'); await p.keyboard.press('Tab'); await p.keyboard.type('موقع'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  await p.locator('#nodes .tn', { hasText: 'موقع' }).first().click(); await p.click('#bDet'); await p.waitForTimeout(400);
  await p.click('[data-tool="link"]'); await p.waitForTimeout(250);
  await p.fill('[data-plink]', 'https://adhan.qatif.link/'); await p.dispatchEvent('[data-plink]', 'change'); await p.waitForTimeout(400);
  ok(await p.locator('[data-lkt]').count() === 3 && await p.locator('[data-lm]').count() === 0, 'three link types offered; a plain link has no card options');
  await p.click('[data-lkt="w"]'); await p.waitForTimeout(1000); ok(await p.locator('[data-lm]').count() === 3, 'site card offers three sizes');
  await p.click('[data-lkt="p"]'); await p.waitForTimeout(300);
  ok(await p.locator('.tn .lcf, .tn .lci').count() === 0, 'small = no card (the badge only)');
  await p.click('[data-lkt="w"]'); await p.waitForTimeout(400); await p.click('[data-lm="l"]'); await p.waitForTimeout(1200);
    let r = await rec(); ok(r && r.lm === 'l' && r.lki > 100 && !r.desc, 'large: picture stored, description is off by default');
  ok(await p.locator('.tn .lci.l img').count() === 1 && await p.locator('.tn .lcf.l').count() === 1, 'large card renders picture on top and a domain chip');
  await p.click('[data-lm="m"]'); await p.waitForTimeout(300);
  ok(await p.locator('.tn.has-lcm .lci.m img').count() === 1, 'medium card renders a side thumbnail');
  await p.click('[data-lkt="p"]'); await p.waitForTimeout(300);
  r = await rec(); ok(r.lm === undefined && await p.locator('.tn .lci').count() === 0, 'back to small clears the card');
  await p.click('[data-lkt="w"]'); await p.waitForTimeout(500); await p.click('[data-lm="l"]'); await p.waitForTimeout(300); await p.click('[data-lkclr]'); await p.waitForTimeout(300);
  r = await rec(); ok(r.lki === 0, 'removing the picture works');
  // compact size, copy + open buttons, no direct open on a tap, move the link by dragging
  await p.click('[data-lm="x"]'); await p.waitForTimeout(1300);
  ok(await p.locator('.tn.has-lcm .lci.x img').count() === 1 && await p.locator('.tn .lcf.x').count() === 1, 'compact card renders (small thumbnail + domain chip)');
  const card = p.locator('.tn .lcf').first(); ok(await card.evaluate(e => e.tagName) === 'SPAN' && await card.locator('a.lkb[href]').count() === 1 && await card.locator('[data-badge="lkcopy"]').count() === 1, 'card has copy + open buttons and is not itself a link');
  await c.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await p.locator('.tn .lcf .lch').click(); await p.waitForTimeout(300); ok((await p.context().pages()).length === 1, 'tapping the card does not open the link');
  await p.locator('[data-badge="lkcopy"]').first().click(); await p.waitForTimeout(300);
  const clip = await p.evaluate(() => navigator.clipboard.readText().catch(() => 'n/a')); ok(clip === 'https://adhan.qatif.link/' || clip === 'n/a', 'copy button copies the link (' + clip + ')');
  const pop = c.waitForEvent('page', { timeout: 3000 }).catch(() => null); await p.locator('.tn .lcf a.lkb').first().click(); const np = await pop; ok(!!np, 'open button opens the link in a new tab'); if (np) await np.close().catch(() => {});
  // drag the link to another node
  await p.keyboard.press('Escape'); await p.locator('#nodes .tn', { hasText: 'موقع' }).first().click(); await p.keyboard.press('Enter'); await p.waitForTimeout(300); await p.keyboard.type('هدف'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  const src = p.locator('.tn .lcf').first().locator('.lch'), dst = p.locator('#nodes .tn', { hasText: 'هدف' }).first(); const sb = await src.boundingBox(), db = await dst.boundingBox();
  await p.mouse.move(sb.x + 5, sb.y + 5); await p.mouse.down(); await p.mouse.move(sb.x + 40, sb.y + 40, { steps: 4 }); await p.mouse.move(db.x + db.width / 2, db.y + db.height / 2, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(500);
  const mv = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree; const o = {}; (function w(n) { o[n.text] = { link: n.link, lm: n.lm, lki: !!n.lki }; (n.children || []).forEach(w); })(t); return o; });
  ok(!mv['موقع'].link && mv['هدف'].link === 'https://adhan.qatif.link/' && mv['هدف'].lm === 'x' && mv['هدف'].lki, 'dragging the link moves it (with size + picture) to the other node');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
  const un = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree; let r = null; (function w(n) { if (n.text === 'موقع') r = n.link; (n.children || []).forEach(w); })(t); return r; }); ok(un === 'https://adhan.qatif.link/', 'undo puts the link back');
  // the link options are the same fixed rows for every link, whatever the template: display mode works on map cards too
  ok(await p.locator('[data-wdn]').count() === 4 && await p.locator('[data-lf]').count() === 3, 'fixed link rows are always offered (font size, what is shown)');
  await p.locator('#nodes .tn', { hasText: 'موقع' }).first().click(); if (!(await p.locator('[data-wdn]').first().isVisible().catch(() => false))) { await p.click('#bDet').catch(() => {}); await p.waitForTimeout(300); await p.click('[data-tool="link"]').catch(() => {}); await p.waitForTimeout(250); }
  await p.click('[data-lm="m"]'); await p.waitForTimeout(250); await p.click('[data-wdn="i"]'); await p.waitForTimeout(350);
  ok(await p.locator('.tn.has-lc.wd-i').count() >= 1 && await p.locator('.tn.wd-i .trow:visible').count() === 0, 'picture only hides the node title on a map card');
  await p.click('[data-wdn=""]'); await p.waitForTimeout(250);
  // YouTube: the Worker page fetch fails, the thumbnail still comes from the video id
  await p.locator('#nodes .tn', { hasText: 'هدف' }).first().locator('.t').first().click(); await p.click('#bDet'); await p.waitForTimeout(300); await p.click('[data-tool="link"]').catch(() => {}); await p.waitForTimeout(200);
  await p.fill('[data-plink]', 'https://youtu.be/abc123XYZ_-?si=1'); await p.dispatchEvent('[data-plink]', 'change'); await p.waitForTimeout(300); await p.click('[data-lkt="v"]'); await p.waitForTimeout(1200);
  const yt = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree; let r = null; (function w(n) { if (n.text === 'هدف') r = !!n.lki; (n.children || []).forEach(w); })(t); return r; }); ok(yt === true, 'YouTube link still gets a thumbnail when the page fetch fails');
  // font size row + «move the link» button (tap the target node)
  await p.locator('#nodes .tn', { hasText: 'هدف' }).first().locator('.t').first().click(); await p.click('#bDet'); await p.waitForTimeout(300); await p.click('[data-tool="link"]').catch(() => {}); await p.waitForTimeout(200);
  const fsz = () => p.locator('#nodes .tn', { hasText: 'هدف' }).first().locator('.lcf').evaluate(e => parseFloat(getComputedStyle(e).fontSize));
  const f0 = await fsz(); await p.click('[data-lf="l"]'); await p.waitForTimeout(250); const f1 = await fsz(); await p.click('[data-lf="s"]'); await p.waitForTimeout(250); const f2 = await fsz();
  ok(f1 > f0 && f2 < f0, 'card font size: small < normal < large (' + [f2, f0, f1].map(v => v.toFixed(1)).join(' / ') + ')');
  await p.click('[data-lf=""]'); await p.waitForTimeout(250); ok(await fsz() === f0, 'normal restores the default');
  await p.click('[data-lkmove]'); await p.waitForTimeout(300); await p.locator('#nodes .tn', { hasText: 'موقع' }).first().click(); await p.waitForTimeout(400);
  const mv2 = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const o = {}; (function w(n) { o[n.text] = n.link; (n.children || []).forEach(w); })(l.maps[l.current].tree); return o; });
  ok(mv2['موقع'] === 'https://youtu.be/abc123XYZ_-?si=1' && !mv2['هدف'], 'the move button sends the link to the next tapped node');
  console.log('errors', errs); ok(!errs.length, 'no page errors'); await b.close(); console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
