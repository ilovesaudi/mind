const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1200, height: 760 } })).newPage();
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/deep.json'); await p.waitForTimeout(1200);
  await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 160; c.height = 100; const x = c.getContext('2d'); x.fillStyle = '#e8590c'; x.fillRect(0, 0, 160, 100); x.fillStyle = '#fff'; x.beginPath(); x.arc(80, 50, 30, 0, 7); x.fill();
    const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree; [t.children[0], t.children[0].children[0], t.children[1]].forEach(n => { n.img = c.toDataURL('image/png'); n.iw = 160; n.ih = 100; }); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2300);
  for (const [t, tab] of [['vertTags', 'vertical'], ['horizPins', 'horizontal'], ['pyramid', 'diagram'], ['snake', 'curve']]) {
    await p.click('#bTpl'); await p.waitForTimeout(150);
    for (const g of await p.locator('[data-tab]').all()) { await g.click().catch(() => {}); if (await p.locator(`[data-tpl="${t}"]`).first().isVisible().catch(() => false)) break; }
    await p.click(`[data-tpl="${t}"]`); await p.waitForTimeout(700); await p.screenshot({ path: `shots/img-${t}.png` });
  }
  await b.close();
})();
