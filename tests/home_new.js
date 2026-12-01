const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2 }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  const T = Date.now(), D = 864e5;
  await p.evaluate(({ T, D }) => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const k = (id, text) => ({ id, text, time: '', desc: '', children: [{ id: id + 'a', text: 'فرع', time: '', desc: '', children: [] }] });
    const M = [['الميزانية', 'مال', 0, 'radial'], ['فواتير الكهرباء', 'مال', 1, 'tree'], ['ميزانية المنزل', 'مال', 3, 'radial'], ['الديون', 'مال', 9, 'tree'], ['رحلة الصيف', 'سفر', 2, 'radial'], ['حجوزات الفنادق', 'سفر', 8, 'tree'], ['أفكار مشاريع', 'أفكار', 4, 'cork'], ['كتب أريد قراءتها', 'أفكار', 20, 'radial'], ['قائمة الشراء', '', 6, 'tree'], ['ملاحظات اجتماع', '', 15, 'radial']];
    l.maps = {}; M.forEach(([t, f, age, tpl], i) => { const u = T - age * D; l.maps['m' + i] = { id: 'm' + i, title: t, template: tpl, palette: 'default', tree: k('root', t), folder: f, tags: [], nc: i % 3 === 0 ? '#D9D3FF' : '', updatedAt: u, ct: u, dirty: false, synced: false }; }); l.current = 'm0'; l.folders = ['مال', 'سفر', 'أفكار']; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, { T, D });
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push(e.message)); await p.close(); await p2.goto('file://' + require('path').resolve(__dirname, '../site/index.html')); await p2.waitForTimeout(3000);
  ok(await p2.locator('.hm-groups .lgrp').count() === 4 && await p2.locator('.hm-groups .lgrp.off').count() === 4, 'arrive with 4 groups (3 folders + بدون مجلد) all collapsed');
  ok(await p2.locator('.hm .lgb .nbk[data-hmap]').count() === 4, '4 newest maps shown as notebook cards');
  await p2.evaluate(() => document.querySelector('.hm-groups').scrollIntoView({ block: 'center' })); await p2.waitForTimeout(200); await p2.locator('#home').screenshot({ path: '/tmp/hn_collapsed.png' });
  await p2.click('[data-hg="f:مال"]'); await p2.waitForTimeout(300); ok(await p2.locator('.hm-groups .nbk[data-hmap]').count() === 4, 'opening «مال» shows its 4 maps');
  await p2.click('[data-hgall]'); await p2.waitForTimeout(300); ok(await p2.locator('.hm-groups .nbk[data-hmap]').count() === 10, 'expand all');
  await p2.evaluate(() => document.querySelector('.hm-groups').scrollIntoView({ block: 'start' })); await p2.waitForTimeout(200); await p2.locator('#home').screenshot({ path: '/tmp/hn_open.png' });
  await p2.click('[data-hgall]'); await p2.waitForTimeout(300); ok(await p2.locator('.hm-groups .lgrp.off').count() === 4, 'collapse all');
  // folder actions: move earlier, rename, delete
  await p2.click('[data-hg="f:سفر"]'); await p2.waitForTimeout(200); await p2.click('[data-hgmv="سفر"][data-d="-1"]'); await p2.waitForTimeout(300);
  const names = await p2.locator('.hm-groups .lgh b').allInnerTexts(); console.log(names); ok(/سفر/.test(names[0]), 'folder moved to the front');
  await p2.click('[data-hgren="سفر"]'); await p2.waitForTimeout(200); await p2.fill('#hmFR', 'رحلات'); await p2.click('[data-hfrok]'); await p2.waitForTimeout(400);
  ok((await p2.locator('.hm-groups .lgh b').allInnerTexts()).some(x => /رحلات/.test(x)) && await p2.locator('.hm-groups .nbk[data-hmap]').count() === 2, 'rename keeps the group open with its maps');
  // open a card and the ⋯ organiser
  await p2.click('.hm-groups .nbk[data-hmap] .nbo >> nth=0'); await p2.waitForTimeout(400); ok(await p2.locator('#shOrg.on').count() === 1, '⋯ on a card opens the organiser'); await p2.click('#orgDone'); await p2.waitForTimeout(300);
  await p2.click('.hm-groups .nbk[data-hmap] >> nth=0'); await p2.waitForTimeout(1200); ok(!(await p2.locator('#home').isVisible()), 'a card opens the map');
  await p2.click('#bClose'); await p2.waitForTimeout(600); ok(await p2.locator('.hm-groups .lgrp:not(.off)').count() === 1 && await p2.locator('.hm-groups .nbk[data-hmap]').count() === 2, 'back on home the opened folder is still open (state kept)');
  await p2.click('[data-hgall]'); await p2.waitForTimeout(300); await p2.locator('.hm-groups .nbk[data-hmap]').last().scrollIntoViewIfNeeded(); const y0 = await p2.evaluate(() => document.querySelector('#home').scrollTop);
  await p2.locator('.hm-groups .nbk[data-hmap]').first().click(); await p2.waitForTimeout(1000); await p2.click('#bClose'); await p2.waitForTimeout(700);
  ok(await p2.locator('.hm-groups .lgrp.off').count() === 0, 'after «expand all» it comes back expanded'); const y1 = await p2.evaluate(() => document.querySelector('#home').scrollTop); ok(Math.abs(y1 - y0) < 6, 'and at the same scroll position (' + y0 + ' → ' + y1 + ')');
  await p2.reload(); await p2.waitForTimeout(3000); ok(await p2.locator('.hm-groups .lgrp.off').count() === 4, 'a fresh visit starts folded');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
