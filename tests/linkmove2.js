const { chromium } = require('playwright'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const errs = []; const c = await b.newContext({ viewport: { width: 1000, height: 800 }, hasTouch: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(process.env.APP_URL || ('file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit')); await p.waitForTimeout(1500);
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.template = 'kanban';
    m.tree = { id: 'root', text: 'لوحة', children: [{ id: 'c1', text: 'عمود', children: [{ id: 'k1', text: 'بطاقة أولى', link: 'https://example.com/a', lm: 'x' }, { id: 'k2', text: 'بطاقة ثانية', children: [{ id: 'k3', text: 'فرعي عميق', children: [{ id: 'k4', text: 'أعمق' }] }] }] }] };
    localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(1500); await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
  const rec = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const o = {}; (function w(n) { o[n.id] = n.link || ''; (n.children || []).forEach(w); })(l.maps[l.current].tree); return o; });
  ok(await p.locator('.orow[data-id="k3"]').count() === 1, 'deep node is an inner row in the kanban card');
  const drag = async (srcSel, dstSel) => { const s = await p.locator(srcSel).first().boundingBox(), d = await p.locator(dstSel).first().boundingBox();
    await p.mouse.move(s.x + 6, s.y + 6); await p.mouse.down(); await p.mouse.move(s.x + 40, s.y + 30, { steps: 4 }); await p.mouse.move(d.x + d.width / 2, d.y + d.height / 2, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(500); };
  await drag('[data-id="k1"] .lcf .lch', '.orow[data-id="k3"]');
  let r = await rec(); ok(!r.k1 && r.k3 === 'https://example.com/a', 'drag link from a card onto an inner (sub) node');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
  r = await rec(); ok(r.k1 === 'https://example.com/a' && !r.k3, 'undo');
  await drag('[data-id="k1"] .lcf .lch', '.orow[data-id="k4"]'); r = await rec(); ok(r.k4 === 'https://example.com/a', 'drag onto a deeper sub node');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
  await drag('[data-id="k1"] .lcf .lch', '[data-id="k2"] .trow'); r = await rec(); ok(r.k2 === 'https://example.com/a', 'drag onto another card');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
  // touch: long-press on the card then drag onto a deep row
  { const cdp = await c.newCDPSession(p); const s = await p.locator('[data-id="k1"] .lcf .lch').first().boundingBox(), d = await p.locator('.orow[data-id="k3"]').first().boundingBox(); const sx = s.x + 6, sy = s.y + 6, dx = d.x + d.width / 2, dy = d.y + d.height / 2;
    const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await tp('touchStart', sx, sy); await p.waitForTimeout(700); for (let i = 1; i <= 10; i++) { await tp('touchMove', sx + (dx - sx) * i / 10, sy + (dy - sy) * i / 10); await p.waitForTimeout(30); } await tp('touchEnd'); await p.waitForTimeout(500);
    r = await rec(); ok(r.k3 === 'https://example.com/a' && !r.k1, 'TOUCH: long-press drag onto an inner sub node'); await p.keyboard.press('Control+z'); await p.waitForTimeout(300); }
  // «نقل الرابط» button then tap an inner row
  await p.locator('[data-id="k1"]').first().click(); await p.click('#bDet'); await p.waitForTimeout(300); await p.click('[data-tool="link"]'); await p.waitForTimeout(250);
  await p.click('[data-lkmove]'); await p.waitForTimeout(250); await p.locator('.orow[data-id="k3"] .t').click(); await p.waitForTimeout(400);
  r = await rec(); ok(r.k3 === 'https://example.com/a' && !r.k1, 'move button then tapping an inner sub node');
  // source is a sub node's own link badge
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); (function w(n) { if (n.id === 'k3') n.link = 'https://example.com/z'; (n.children || []).forEach(w); })(l.maps[l.current].tree); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }); await p.reload(); await p.waitForTimeout(1500);
  ok(await p.locator('.orow[data-id="k3"] [data-badge="link"]').count() === 1, 'sub node shows its link badge');
  await drag('.orow[data-id="k3"] [data-badge="link"]', '.orow[data-id="k4"]'); r = await rec(); ok(!r.k3 && r.k4 === 'https://example.com/z', 'MOUSE: drag a sub node link badge onto another sub node');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
  await drag('.orow[data-id="k3"] [data-badge="link"]', '.kcard[data-id="k1"]'); r = await rec(); ok(!r.k3 && r.k1 === 'https://example.com/z', 'MOUSE: drag a sub node link badge onto a card');
  ok(errs.length === 0, 'no page errors ' + errs.join('|')); console.log(fails ? 'FAILS ' + fails : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})();
