const { chromium, devices } = require('playwright');
// iPad finger rules: one finger pans, two fingers pinch (apart = zoom in, together = zoom out); a leftover/lost pointer must never turn one finger into a pinch
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ ...devices['iPad (gen 7)'] }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, process.env.PAGE || '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/deep.json'); await p.waitForTimeout(1200);
  const cdp = await ctx.newCDPSession(p);
  const scale = () => p.evaluate(() => { const m = new DOMMatrix(getComputedStyle(document.querySelector('#world')).transform); return +m.a.toFixed(3); });
  const tp = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q.x, y: q.y, id: i })) });
  const s0 = await scale();
  // 1) one finger drag on empty canvas = pan, scale unchanged
  await tp('touchStart', [{ x: 300, y: 650 }]); for (let i = 1; i <= 10; i++) await tp('touchMove', [{ x: 300 + i * 12, y: 650 - i * 6 }]); await tp('touchEnd', []); await p.waitForTimeout(300);
  ok(await scale() === s0, 'one finger pan keeps zoom (' + s0 + ')');
  // 2) a leftover pointer (lost pointerup) + one real finger: must still pan, not zoom
  await p.evaluate(() => { const vp = document.querySelector('.vp'); vp.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 99, pointerType: 'touch', clientX: 120, clientY: 700, bubbles: true })); });
  await tp('touchStart', [{ x: 400, y: 650 }]); for (let i = 1; i <= 12; i++) await tp('touchMove', [{ x: 400 + i * 15, y: 650 }]); await tp('touchEnd', []); await p.waitForTimeout(300);
  ok(await scale() === s0, 'leftover pointer does not turn one finger into a pinch');
  // 3) real two finger pinch apart -> zoom in, together -> zoom out
  await tp('touchStart', [{ x: 500, y: 500 }, { x: 560, y: 500 }]); for (let i = 1; i <= 10; i++) await tp('touchMove', [{ x: 500 - i * 15, y: 500 }, { x: 560 + i * 15, y: 500 }]); await tp('touchEnd', []); await p.waitForTimeout(300);
  const s1 = await scale(); ok(s1 > s0 * 1.5, `fingers apart zoom in (${s0} -> ${s1})`);
  await tp('touchStart', [{ x: 300, y: 500 }, { x: 800, y: 500 }]); for (let i = 1; i <= 10; i++) await tp('touchMove', [{ x: 300 + i * 20, y: 500 }, { x: 800 - i * 20, y: 500 }]); await tp('touchEnd', []); await p.waitForTimeout(300);
  const s2 = await scale(); ok(s2 < s1 * .7, `fingers together zoom out (${s1} -> ${s2})`);
  // 4) page itself never zooms
  const vs = await p.evaluate(() => [visualViewport.scale, innerWidth, document.documentElement.clientWidth]); ok(vs[0] === 1, 'page zoom stays 1 ' + vs);
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
