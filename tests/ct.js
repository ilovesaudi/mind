const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1000, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  const T0 = Date.now(), D = 864e5;
  await p.evaluate(({ T0, D }) => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const k = (id, text) => ({ id, text, time: '', desc: '', children: [] });
    l.maps = {}; [['m1', 'جديدة', 0], ['m2', 'وسط', 5], ['m3', 'قديمة', 40]].forEach(([id, t, age]) => { const u = T0 - age * D; l.maps[id] = { id, title: t, template: 'radial', palette: 'default', tree: k('root', t), folder: '', tags: [], nc: '', updatedAt: u, ct: u, dirty: false, synced: false }; }); l.current = 'm1'; l.folders = []; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, { T0, D });
  await p.reload(); await p.waitForTimeout(2500); await p.click('#bBrand'); await p.waitForTimeout(500);
  const order = async () => (await p.locator('.mrow b, .mrow .mmeta b').allInnerTexts()).map(x => x.trim());
  console.log(await order());
  // organisational changes on the oldest map: colour, tag, folder
  await p.click('[data-lv="grid"]'); await p.click('.nbk[data-open="m3"] .nbo'); await p.waitForTimeout(400);
  await p.click('[data-onc="#D9D3FF"]'); await p.fill('#orgTagIn', 'مال'); await p.click('#orgTagOk'); await p.fill('#orgNewF', 'عمل'); await p.click('#orgNewFok'); await p.waitForTimeout(300); await p.click('#orgDone'); await p.waitForTimeout(400);
  const ct = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return [l.maps.m3.ct, l.maps.m3.updatedAt, l.maps.m3.nc, l.maps.m3.folder, l.maps.m3.tags]; });
  console.log(ct); ok(ct[0] === T0 - 40 * D && ct[1] > ct[0] && ct[2] === '#D9D3FF' && ct[3] === 'عمل', 'metadata changed, "last worked on" time untouched');
  await p.click('[data-lgm="recent"]'); await p.waitForTimeout(300); const heads = await p.locator('.lgh b').allInnerTexts(); console.log(heads); ok(heads.join('|').includes('أقدم') && !heads.slice(0, 1).join('').includes('اليوم') || heads[0] === 'اليوم', 'the recoloured map stays in "older"');
  const oldBucket = await p.evaluate(() => [...document.querySelectorAll('.lgrp')].map(g => [g.querySelector('b').textContent, [...g.querySelectorAll('.nbk[data-open] b')].map(x => x.textContent)])); console.log(JSON.stringify(oldBucket));
  ok(oldBucket.find(g => g[0] === 'أقدم')[1].includes('قديمة'), 'map is still under «أقدم»');
  // renaming a folder / reordering folders do not touch maps either
  await p.click('[data-lgm="all"]'); await p.click('[data-fold="عمل"]'); await p.click('#libFRen'); await p.fill('#libFN', 'مهام'); await p.click('#libFNok'); await p.waitForTimeout(300);
  const ct2 = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps.m3.ct; }); ok(ct2 === T0 - 40 * D, 'folder rename does not count as work');
  // real content edit does move it to the top
  await p.click('.nbk[data-open="m3"]'); await p.waitForTimeout(800); await p.locator('#nodes .tn[data-id="root"]').first().click(); await p.keyboard.press('Tab'); await p.waitForTimeout(300); await p.keyboard.type('بند'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  const ct3 = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps.m3.ct; }); ok(ct3 > T0 - 1000, 'a real edit updates it');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
