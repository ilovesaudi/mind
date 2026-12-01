const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPad (gen 7)'] }); const p = await ctx.newPage();
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/legacy-rich.xmind'); await p.waitForTimeout(2500); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  const cdp = await ctx.newCDPSession(p);
  for (const zo of [0, 1, 2]) {
    if (zo) { await p.evaluate(() => { const b = [...document.querySelectorAll('.zoom .ib')]; b[1] && b[1].click(); }); await p.waitForTimeout(500); }
    const hit = await p.locator('.rel .relhit').first().evaluate(el => { const L = el.getTotalLength(), pt = el.getPointAtLength(L * 0.3), m = el.getScreenCTM(); return { x: m.a * pt.x + m.c * pt.y + m.e, y: m.b * pt.x + m.d * pt.y + m.f }; });
    await p.touchscreen.tap(hit.x, hit.y); await p.waitForTimeout(500);
    const hs = await p.evaluate(() => [...document.querySelectorAll('#relh .rhhit')].map(e => { const r = e.getBoundingClientRect(); return { w: e.dataset.rh, x: r.x + r.width / 2, y: r.y + r.height / 2, rad: r.width / 2 }; }));
    for (const h of hs.filter(h => h.w !== 'm')) for (const [dx, dy] of [[0, 0], [h.rad * .6, 0], [-h.rad * .6, 0], [0, h.rad * .6], [0, -h.rad * .6]]) {
      const r = await p.evaluate(([x, y]) => { const t = document.elementFromPoint(x, y); return t ? (t.closest('[data-rh]') ? 'HANDLE' : (t.className && t.className.baseVal !== undefined ? t.className.baseVal : t.className) + '|' + t.tagName) : 'none'; }, [h.x + dx, h.y + dy]);
      console.log('zoomSteps', zo, h.w, 'rad', h.rad.toFixed(0), 'off', dx.toFixed(0), dy.toFixed(0), '->', r);
    }
  }
  await b.close();
})();
