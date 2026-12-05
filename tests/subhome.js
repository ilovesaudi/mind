// sub-maps on the home cards: «cards» mode (chip folds/unfolds small cards) and «badge» mode (chip opens a list); the choice lives in the home options
const { chromium } = require('playwright'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }); const p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + path.resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(1800);
  const root = await p.evaluate(() => JSON.parse(localStorage.getItem('zakerati.v2.local')).current);
  for (let i = 0; i < 2; i++) { await p.tap('#nodes .tn.lv1 >> nth=0'); await p.waitForTimeout(200); await p.tap('#bTools'); await p.waitForTimeout(300); if (!(await p.locator('[data-subnew]').count())) await p.tap('[data-tool="sub"]'); await p.tap('[data-subnew]'); await p.waitForTimeout(600); await p.tap('#nbBack'); await p.waitForTimeout(600); }
  await p.tap('#bClose'); await p.waitForTimeout(700);
  const cards = () => p.locator('#home .hm-groups .nbk[data-hmap]').count();
  await p.evaluate(() => { const h = document.querySelector('[data-hg]'); if (h && h.getAttribute('aria-expanded') !== 'true') h.click(); }); await p.waitForTimeout(400);
  ok(await cards() === 1 && await p.locator('#home .hm-groups [data-hsub]').count() === 1, 'default «cards» mode: one card + chip (sub-maps folded)');
  await p.tap('#home .hm-groups [data-hsub]'); await p.waitForTimeout(300);
  ok(await cards() === 3 && await p.locator('#home .hm-groups .nbk.sub').count() === 2, 'chip unfolds 2 small sub cards');
  const colP = await p.evaluate(() => getComputedStyle(document.querySelector('#home .hm-groups .nbk:not(.sub)')).getPropertyValue('--nb')), colS = await p.evaluate(() => getComputedStyle(document.querySelector('#home .hm-groups .nbk.sub')).getPropertyValue('--nb'));
  ok(colP === colS, 'sub cards wear the parent colour');
  await p.tap('#home .hm-groups [data-hsub]'); await p.waitForTimeout(300); ok(await cards() === 1, 'chip folds them again');
  await p.tap('#home .hm-groups [data-hsub]'); await p.waitForTimeout(300); await p.tap('#home .hm-groups .nbk.sub >> nth=0'); await p.waitForTimeout(600);
  ok((await p.evaluate(() => JSON.parse(localStorage.getItem('zakerati.v2.local')).current)) !== root && await p.locator('#nbar.sub').count() === 1, 'tapping a sub card opens that sub-map');
  await p.tap('#bClose'); await p.waitForTimeout(700);
  // options
  await p.tap('#hmOpt'); await p.waitForTimeout(400); ok(await p.locator('[data-hsm]').count() === 2, 'home options have the two choices');
  await p.tap('[data-hsm="badge"]'); await p.waitForTimeout(300); await p.tap('#xHo'); await p.waitForTimeout(400);
  await p.evaluate(() => { const h = document.querySelector('[data-hg]'); if (h && h.getAttribute('aria-expanded') !== 'true') h.click(); }); await p.waitForTimeout(300);
  ok(await cards() === 1 && await p.locator('#home .hm-groups [data-hsubpop]').count() === 1 && await p.locator('#home .hm-groups [data-hsub]').count() === 0, '«badge» mode: chip only, grid unchanged');
  await p.tap('#home .hm-groups [data-hsubpop]'); await p.waitForTimeout(300);
  ok(await p.locator('.sm-pop [data-hmap]').count() === 3, 'chip opens a list: 2 sub-maps + open parent');
  await p.mouse.click(10, 300); await p.waitForTimeout(300); ok(await p.locator('.sm-pop').count() === 0, 'tap outside closes it');
  await p.tap('#home .hm-groups [data-hsubpop]'); await p.waitForTimeout(300); await p.tap('.sm-pop [data-hmap] >> nth=1'); await p.waitForTimeout(600);
  ok(await p.locator('#nbar.sub').count() === 1 && await p.locator('.sm-pop').count() === 0, 'list item opens the sub-map and the list is gone');
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('zakerati.pref')).sm) === 'badge', 'choice is remembered');
  await p.reload(); await p.waitForTimeout(1500); ok(await p.evaluate(() => JSON.parse(localStorage.getItem('zakerati.pref')).sm) === 'badge', 'and survives a reload');
  console.log('errors:', errs.slice(0, 5)); ok(!errs.length, 'no page errors');
  await b.close(); console.log(fails ? 'FAILED ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
