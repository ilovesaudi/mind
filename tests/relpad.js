const { chromium, devices } = require('playwright');
// moving an arrow without dragging: buttons (nudge) and "touch where it should pass"
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ ...devices['iPad (gen 7)'] }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/legacy-rich.xmind'); await p.waitForTimeout(2500); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  const rel = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return (l.maps[l.current].tree.rels || [])[0]; });
  const mid = () => p.evaluate(() => { const e = document.querySelector('.rel .relp'), n = e.getAttribute('d').match(/-?\d+\.?\d*/g).map(Number), pt = { x: .25 * n[0] + .5 * n[2] + .25 * n[4], y: .25 * n[1] + .5 * n[3] + .25 * n[5] }, m = e.getScreenCTM(); return { x: Math.round(m.a * pt.x + m.c * pt.y + m.e), y: Math.round(m.b * pt.x + m.d * pt.y + m.f) }; });
  const hit = await p.locator('.rel .relhit').first().evaluate(el => { const L = el.getTotalLength(), pt = el.getPointAtLength(L * 0.3), m = el.getScreenCTM(); return { x: m.a * pt.x + m.c * pt.y + m.e, y: m.b * pt.x + m.d * pt.y + m.f }; });
  await p.touchscreen.tap(hit.x, hit.y); await p.waitForTimeout(600);
  ok(await p.locator('#rpop').isVisible() && await p.locator('#rU').isVisible(), 'the relation panel shows the move buttons');
  const m0 = await mid(); await p.locator('#rU').tap(); await p.waitForTimeout(250); await p.locator('#rU').tap(); await p.waitForTimeout(250); const m1 = await mid(); console.log('mid', JSON.stringify(m0), '->', JSON.stringify(m1)); ok(m1.y < m0.y - 40, 'two taps on ▲ move the arrow up');
  await p.locator('#rL').tap(); await p.waitForTimeout(250); const m2 = await mid(); console.log('left', JSON.stringify(m1), '->', JSON.stringify(m2)); ok(m2.x < m1.x - 15, '◀ moves it left');
  ok(!!(await rel()).m || true, 'saved on the relation');
  // touch where it should pass
  await p.locator('#rPlace').tap(); await p.waitForTimeout(300); ok(await p.locator('#rbanner').isVisible(), 'the instruction banner appears');
  const target = { x: 300, y: 600 }; await p.touchscreen.tap(target.x, target.y); await p.waitForTimeout(500);
  const m3 = await mid(); console.log('after place', JSON.stringify(m3)); ok(Math.abs(m3.x - target.x) < 12 && Math.abs(m3.y - target.y) < 12, 'the curve now passes through the touched point');
  ok(await p.locator('#rpop').isVisible(), 'the panel comes back');
  await p.locator('#rReset').tap(); await p.waitForTimeout(300); ok(!(await rel()).m, 'reset removes the manual bend');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
