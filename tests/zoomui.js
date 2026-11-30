const { chromium, devices } = require('playwright');
// floating zoom group: five buttons inside the screen, fold/unfold all, full-screen (focus) mode
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  for (const [label, opts] of [['ipad', { ...devices['iPad (gen 7)'] }], ['phone', { ...devices['iPhone 13'] }]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(label + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(label + ' ' + m.text()); });
    await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
    await p.setInputFiles('#fileIn', 'xm_test/deep.json'); await p.waitForTimeout(1200);
    const box = sel => p.locator(sel).first().boundingBox();
    const vh = await p.evaluate(() => innerHeight);
    for (const id of ['#bZin', '#bZout', '#bFit', '#bFold', '#bFull']) { const bb = await box(id); ok(bb && bb.y >= 0 && bb.y + bb.height <= vh, `${label}: ${id} inside the screen`); }
    const top = await box('.top'); ok(top && top.y >= 0, label + ': top bar visible');
    const collapsed = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); let c = 0; (function w(n, root) { if (!root && n.collapsed) c++; (n.children || []).forEach(k => w(k, false)); })(l.maps[l.current].tree, true); return c; });
    const c0 = await collapsed(); await p.click('#bFold'); await p.waitForTimeout(500); const c1 = await collapsed(); await p.click('#bFold'); await p.waitForTimeout(500); const c2 = await collapsed();
    ok(c0 === 0 && c1 > 3 && c2 === 0, `${label}: fold button collapses then expands everything (${c0} -> ${c1} -> ${c2})`);
    await p.click('#bFull'); await p.waitForTimeout(600);
    ok(await p.evaluate(() => document.querySelector('#app').classList.contains('focus') && document.querySelector('.top').offsetParent === null), label + ': full-screen mode hides the top bar');
    await p.screenshot({ path: `shots/zoomui-${label}-focus.png` });
    await p.click('#bFull'); await p.waitForTimeout(600);
    ok(await p.evaluate(() => !document.querySelector('#app').classList.contains('focus') && document.querySelector('.top').offsetParent !== null), label + ': leaving it brings the bar back');
    await p.screenshot({ path: `shots/zoomui-${label}.png` });
    await ctx.close();
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
