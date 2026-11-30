const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/deep.json'); await p.waitForTimeout(1000);
  for (const [tab, t, sel] of [['dg', 'kanban', '.tn.kcard [data-title]'], ['dg', 'quad', '.tn [data-title]'], ['dg', 'calendar', '.cev [data-title]'], ['dg', 'flow', '.tn.fstep [data-title]']]) {
    await p.click('#bTpl'); await p.waitForTimeout(200); await p.click(`[data-tab="${tab}"]`); await p.click(`[data-tpl="${t}"]`); await p.waitForTimeout(800);
    const el = p.locator(sel).first(); await el.click({ force: true }); await p.waitForTimeout(300);
    const r = await p.evaluate(s => { const e = document.querySelector('.sel'); if (!e) return 'NO .sel element'; const c = getComputedStyle(e); return { cls: e.className, shadow: c.boxShadow.slice(0, 60), outline: c.outlineStyle, bg: c.backgroundColor }; }, sel);
    console.log(t, JSON.stringify(r)); await p.screenshot({ path: `shots/sel-${t}.png` });
  }
  await b.close();
})();
