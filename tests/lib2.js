const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1000, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const k = (id, text) => ({ id, text, time: '', desc: '', children: [] }); const now = Date.now(), D = 864e5;
    const mk = (id, title, folder, tpl, age) => ({ id, title, template: tpl, palette: 'default', tree: Object.assign(k('root', title), {}), folder, tags: [], updatedAt: now - age * D, dirty: false, synced: false, nc: '' });
    l.maps = {}; [['m1', 'ميزانية', 'مال', 'radial', 0], ['m2', 'فواتير', 'مال', 'tree', 3], ['m3', 'رحلة', 'سفر', 'radial', 12], ['m4', 'أفكار', '', 'cork', 60]].forEach(a => { l.maps[a[0]] = mk(...a); }); l.current = 'm1'; l.folders = ['مال', 'سفر']; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2500);
  await p.click('#bBrand'); await p.waitForTimeout(500); await p.click('[data-lv="grid"]'); await p.waitForTimeout(400);
  ok(await p.locator('.nbk[data-open] .nbt').count() === 4, 'layout icon on every card');
  // grouping by folder
  await p.click('[data-lgm="folder"]'); await p.waitForTimeout(300);
  const heads = await p.locator('.lgh b').allInnerTexts(); console.log(heads); ok(heads.length === 3 && /مال/.test(heads[0]) && /سفر/.test(heads[1]) && /بدون مجلد/.test(heads[2]), 'groups by folder in arranged order');
  await p.click('.lgh >> nth=0'); await p.waitForTimeout(200); ok(await p.locator('.nbk[data-open]').count() === 2, 'collapsing a group hides its cards');
  await p.click('#lgAll'); await p.waitForTimeout(200); ok(await p.locator('.nbk[data-open]').count() === 0, 'collapse all'); await p.click('#lgAll'); await p.waitForTimeout(200); ok(await p.locator('.nbk[data-open]').count() === 4, 'expand all');
  await p.click('[data-lgm="recent"]'); await p.waitForTimeout(300); console.log(await p.locator('.lgh b').allInnerTexts()); ok((await p.locator('.lgh').count()) === 4, 'recent: today / week / month / older');
  await p.click('[data-lgm="all"]'); await p.waitForTimeout(300); ok(await p.locator('.lgh').count() === 0, 'all = flat');
  // card colour from the organiser
  await p.click('.nbk[data-open="m1"] .nbo'); await p.waitForTimeout(400); await p.click('[data-onc="#D9D3FF"]'); await p.waitForTimeout(300); await p.click('#orgDone'); await p.waitForTimeout(400);
  const bg = await p.locator('.nbk[data-open="m1"]').evaluate(e => getComputedStyle(e).backgroundColor); console.log(bg); ok(bg === 'rgb(217, 211, 255)', 'chosen colour applied');
  // move folder
  await p.click('[data-fold="سفر"]'); await p.waitForTimeout(300); await p.click('#libFUp'); await p.waitForTimeout(300);
  const order = await p.locator('#libFolders .chip[draggable]').allInnerTexts(); console.log(order.map(x => x.replace(/\n/g, ' '))); ok(/سفر/.test(order[0]) && /مال/.test(order[1]), 'folder moved before the other');
  await p.reload(); await p.waitForTimeout(2500); await p.click('#bBrand'); await p.waitForTimeout(500);
  const o2 = await p.locator('#libFolders .chip[draggable]').allInnerTexts(); ok(/سفر/.test(o2[0]), 'order persists');
  const nc = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps.m1.nc; }); ok(nc === '#D9D3FF', 'colour persists: ' + nc);
  console.log(errs.join('\n') || 'no errors'); await p.screenshot({ path: '/tmp/lib2.png' }); await b.close();
})();
