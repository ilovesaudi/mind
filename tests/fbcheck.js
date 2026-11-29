const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await (await b.newContext({ viewport: { width: 1100, height: 760 } })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { const t = m.text(); if (m.type() === 'error' || /Content Security Policy/i.test(t)) errs.push(t.slice(0, 220)); });
  await p.goto(process.argv[2] || 'http://localhost:8097/'); await p.waitForTimeout(4000);
  console.log('fb enabled:', await p.evaluate(() => !!(window.__fb && window.__fb.enabled)));
  await p.click('#bBrand'); await p.waitForTimeout(500);
  console.log('sign-in button:', await p.locator('#libSignIn').count(), '|', await p.evaluate(() => (document.querySelector('#libSignIn') || {}).textContent));
  await p.screenshot({ path: 'shots/signin.png' });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
