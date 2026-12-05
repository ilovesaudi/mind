const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }); const p = await c.newPage(); p.on('dialog', d => d.accept()); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => console.log('C', m.text().slice(0,200)));
  await p.goto('file://' + path.resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(1800);
  await p.setInputFiles('#fileIn', '/tmp/sub_bk.zip'); 
  for (let i = 0; i < 6; i++) { await p.waitForTimeout(500); console.log('T', await p.locator('#toast').textContent(), await p.locator('#shRep.on').count()); }
  console.log(await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('zakerati.v2.local')).maps).map(m => [m.title, m.par && m.par.m])));
  await b.close();
})();
