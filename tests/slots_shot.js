const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const out = process.env.OUT || '/tmp';
  for (const [k, vw, vh, tag] of [['xtable', 820, 700, 'tab'], ['habit', 820, 700, 'tab'], ['dayplan', 820, 760, 'tab'], ['habit', 390, 780, 'phone']]) {
    const c = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1.4, hasTouch: true }); const p = await c.newPage();
    await p.goto('file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
    await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.tree.children = []; m.tree.text = 'مشروعي'; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }); await p.reload(); await p.waitForTimeout(1500);
    await p.click('#bTpl'); await p.waitForTimeout(300); await p.click('.tabs [data-tab="dg"]'); await p.click(`[data-tpl="${k}"]`); await p.waitForTimeout(800);
    if (k === 'habit') { for (const i of [0, 1, 2, 3, 4, 7, 9, 14, 16, 21, 28]) await p.locator('#nodes .hb').nth(i).click(); await p.waitForTimeout(300); }
    if (k === 'xtable') { await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current], T = m.tree; const v = [['٢٤٠٠', 'ممتازة', 'يومان'], ['١٩٠٠', 'جيدة', 'يوم'], ['١٥٠٠', 'عادية', 'يوم ونصف']]; T.children[0].children.forEach((c, i) => c.text = ['السعر', 'الكاميرا', 'البطارية'][i]); T.children.slice(1).forEach((r, i) => { r.text = 'جوال ' + 'أبج'[i]; r.children.forEach((c, j) => c.text = v[i][j]); }); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }); await p.reload(); await p.waitForTimeout(1500); }
    await p.click('#bFit'); await p.waitForTimeout(900); await p.screenshot({ path: `${out}/s_${k}_${tag}.png` }); await c.close();
  }
  await b.close();
})();
