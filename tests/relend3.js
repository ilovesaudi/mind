const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ ...devices['iPad (gen 7)'] }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/legacy-rich.xmind'); await p.waitForTimeout(2500); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  const cdp = await ctx.newCDPSession(p);
  const rel = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree, nm = {}; (function w(n) { nm[n.id] = n.text; (n.children || []).forEach(w); })(t); const r = (t.rels || [])[0]; return r ? [nm[r.a], nm[r.b]] : null; });
  const sel = async () => { const hit = await p.locator('.rel .relhit').first().evaluate(el => { const L = el.getTotalLength(), pt = el.getPointAtLength(L * 0.3), m = el.getScreenCTM(); return { x: m.a * pt.x + m.c * pt.y + m.e, y: m.b * pt.x + m.d * pt.y + m.f }; }); await p.touchscreen.tap(hit.x, hit.y); await p.waitForTimeout(500); };
  await sel(); const before = await rel(); console.log('before', JSON.stringify(before));
  // 1) live preview: while dragging the end, the arrow path changes
  const h = await p.evaluate(() => { const e = document.querySelector('#relh .rhhit[data-rh="b"]'), r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  const d0 = await p.evaluate(() => document.querySelector('#relsvg .relp').getAttribute('d'));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: h.x, y: h.y }] });
  for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: h.x + 12 * i, y: h.y - 14 * i }] });
  const d1 = await p.evaluate(() => document.querySelector('#relsvg .relp').getAttribute('d'));
  ok(d0 !== d1, 'the arrow follows the finger while dragging an end');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(500);
  console.log('after drop on empty', JSON.stringify(await rel()));
  // 2) buttons
  await sel();
  for (const [btn, idx] of [['#rEndB', 1], ['#rEndA', 0]]) {
    await p.click(btn); await p.waitForTimeout(300);
    const pos = await p.evaluate((idx) => { const cur = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = cur.maps[cur.current].tree; const r = t.rels[0]; const rows = [...document.querySelectorAll('#nodes .tn[data-id]')].filter(e => e.dataset.id !== r.a && e.dataset.id !== r.b); const e = rows[idx + 1], q = e.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2, t: e.textContent.trim().slice(0, 20) }; }, idx);
    await p.touchscreen.tap(pos.x, pos.y); await p.waitForTimeout(500);
    console.log(btn, '->', pos.t, JSON.stringify(await rel()));
    await sel();
  }
  const fin = await rel(); ok(fin[0] !== before[0] || fin[1] !== before[1], 'buttons change the arrow ends'); ok(fin[0] !== before[0], 'start changed'); 
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
