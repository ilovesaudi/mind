const { chromium } = require('playwright');
// dock buttons: collapse / open the selected node together with all its branches (works in the fishbone too)
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1100, height: 800 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/deep.json'); await p.waitForTimeout(1200);
  const stat = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree; const r = {}; (t.children || []).forEach(c => { let n = 0, tot = 0; (function w(x, top) { if (!top && (x.children || []).length) { tot++; if (x.collapsed) n++; } (x.children || []).forEach(k => w(k, false)); if (top && x.collapsed) n += 1000; })(c, true); r[c.text] = [n, tot]; }); return r; });
  for (const tpl of ['radial', 'fishL']) {
    if (tpl !== 'radial') { await p.click('#bTpl'); await p.waitForTimeout(200); await p.click('[data-tab="maps"]'); await p.click(`[data-tpl="${tpl}"]`); await p.waitForTimeout(800); }
    await p.locator('.tn').filter({ hasText: /^المحتوى/ }).first().locator('.t, [data-title]').first().click({ force: true }); await p.waitForTimeout(300);
    const before = (await stat())['المحتوى'];
    await p.click('#bColBr'); await p.waitForTimeout(500); const a = (await stat())['المحتوى'];
    const o = await stat(); ok(a[0] >= 1000 && Object.entries(o).filter(([k]) => k !== 'المحتوى').every(([, v]) => v[0] < 1000), `${tpl}: collapses the selected node (${before} -> ${a}), others untouched`);
    await p.click('#bExpBr'); await p.waitForTimeout(500); const c = (await stat())['المحتوى']; ok(c[0] === 0, `${tpl}: opens the node and everything under it (${c})`);
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
