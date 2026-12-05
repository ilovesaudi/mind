const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, acceptDownloads: true }); const p = await c.newPage(); p.on('dialog', d => d.accept());
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + path.resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(1800);
  await p.tap('#nodes .tn.lv1 >> nth=0'); await p.tap('#bTools'); await p.tap('[data-tool="sub"]'); await p.tap('[data-subnew]'); await p.waitForTimeout(700);
  await p.tap('#nodes .tn.lv0'); await p.keyboard.press('Enter'); await p.waitForTimeout(100); await p.keyboard.type('فكرة داخل الفرعية'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  console.log(await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return JSON.stringify(Object.values(l.maps).map(m => [m.title, !!m.par, JSON.stringify(m.tree).slice(0, 150)])); }));
  await b.close();
})();
