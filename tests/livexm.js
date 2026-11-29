const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await (await b.newContext({ viewport: { width: 1100, height: 760 } })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { const t = m.text(); if (m.type() === 'error' || /Content Security Policy/i.test(t)) errs.push(t.slice(0, 200)); });
  await p.goto('https://mind.qatif.link/'); await p.waitForTimeout(3500);
  await p.setInputFiles('#fileIn', 'xm_test/zen-rich.xmind'); await p.waitForTimeout(3000);
  const r = await p.evaluate(() => (document.querySelector('#repBody') || {}).innerText || '');
  console.log(r.replace(/\s+/g, ' ').slice(0, 200));
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
