const { chromium } = require('playwright');
// new framework templates: Eisenhower, Mandalart 3x3, Business Model Canvas
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1300, height: 900 } })).newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  // a map with 9 first-level nodes each with 3 children
  await p.evaluate(() => { const mk = (t, k) => ({ id: 'n' + Math.random().toString(36).slice(2, 8), text: t, time: '', desc: '', children: k ? Array.from({ length: k }, (_, i) => ({ id: 'c' + Math.random().toString(36).slice(2, 8), text: t + ' ' + (i + 1), time: '', desc: '', children: [] })) : [] });
    const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.tree = { id: 'root', text: 'خطتي', time: '', desc: '', children: ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع'].map(t => mk(t, 3)) }; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2300);
  for (const t of ['eisen', 'mandala', 'bmc']) {
    await p.click('#bTpl'); await p.waitForTimeout(150); for (const g of await p.locator('[data-tab]').all()) { await g.click().catch(() => {}); if (await p.locator(`[data-tpl="${t}"]`).first().isVisible().catch(() => false)) break; }
    await p.click(`[data-tpl="${t}"]`); await p.waitForTimeout(900);
    const r = await p.evaluate(() => ({ tn: document.querySelectorAll('#nodes .tn').length, hdr: document.querySelectorAll('#nodes .dcl.ax').length, ph: document.querySelectorAll('#nodes .bmcph').length, w: document.querySelector('#links').getBBox().width }));
    console.log(t, JSON.stringify(r)); await p.screenshot({ path: `shots/tpl-${t}.png` });
    // select + edit on a board child
    await p.locator('#nodes .tn[data-id]').nth(3).click({ force: true }); await p.waitForTimeout(250); ok(await p.locator('#nodes .tn.sel').count() === 1, t + ': a node can be selected');
    await p.keyboard.press('Escape');
  }
  // eisen: only 2 children -> still renders, axis labels present
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
