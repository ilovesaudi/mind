const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1100, height: 800 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/deep.json'); await p.waitForTimeout(1200);
  await p.click('#bTpl'); await p.waitForTimeout(200); await p.click('[data-tab="maps"]'); await p.click('[data-tpl="fishL"]'); await p.waitForTimeout(800);
  const tns = await p.locator('.tn').count(); console.log('tn', tns);
  for (const t of ['أسئلة']) {
    await p.locator('.orow').filter({ hasText: t }).first().locator('.t').first().click({ force: true }); await p.waitForTimeout(300);
    console.log(t, await p.evaluate(() => [...document.querySelectorAll('.sel')].map(e => e.className.replace(/\s+/g, '.') + ' | ' + getComputedStyle(e).boxShadow.slice(0, 60) + ' | ' + getComputedStyle(e).outline.slice(0, 30))));
  }
  await p.screenshot({ path: 'shots/fish.png' }); console.log(errs.join('\n') || 'no errors'); await b.close();
})();
