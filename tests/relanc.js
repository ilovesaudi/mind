const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ ...devices['iPad (gen 7)'] }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/legacy-rich.xmind'); await p.waitForTimeout(2500); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  const cdp = await ctx.newCDPSession(p);
  const R = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const r = (l.maps[l.current].tree.rels || [])[0]; return r; });
  const hit = await p.locator('.rel .relhit').first().evaluate(el => { const L = el.getTotalLength(), pt = el.getPointAtLength(L * 0.3), m = el.getScreenCTM(); return { x: m.a * pt.x + m.c * pt.y + m.e, y: m.b * pt.x + m.d * pt.y + m.f }; });
  await p.touchscreen.tap(hit.x, hit.y); await p.waitForTimeout(500);
  const r0 = await R();
  const h = await p.evaluate(() => { const e = document.querySelector('#relh .rhhit[data-rh="b"]'), r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  // target: the node b itself, drop near its left edge, a bit below the middle
  const box = await p.evaluate(id => { const e = document.querySelector(`#nodes .tn[data-id="${id}"]`).getBoundingClientRect(); return { x: e.x, y: e.y, w: e.width, h: e.height }; }, r0.b);
  const tx = box.x + 6, ty = box.y + box.h * 0.75;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: h.x, y: h.y }] });
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: h.x + (tx - h.x) * i / 8, y: h.y + (ty - h.y) * i / 8 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(600);
  const r1 = await R(); console.log(JSON.stringify(r1.an));
  ok(r1.an && r1.an.b && r1.an.b.s === 'l' && Math.abs(r1.an.b.f - 0.75) < 0.12, 'end anchored on left side at ~75% height');
  // handle b now sits on that point of the node
  const hb = await p.evaluate(() => { const e = document.querySelector('#relh .rhhit[data-rh="b"]'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  console.log('handle', hb, 'target', tx, ty); ok(hb && Math.abs(hb.x - tx) < 25 && Math.abs(hb.y - ty) < 25, 'the handle is where it was dropped');
  // persists after reload
  await p.reload(); await p.waitForTimeout(2500); const r2 = await R(); ok(r2 && r2.an && r2.an.b && r2.an.b.s === 'l', 'anchor survives reload');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
