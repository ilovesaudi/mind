const { chromium } = require('playwright');
const A = require('./_acc');
// links between maps: link a node to another map, go there and come back; split a branch into a new linked map
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1100, height: 800 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', ['xm_test/deep.json', 'xm_test/flow.json']); await p.waitForTimeout(2200);
  await p.evaluate(() => document.querySelector('#scrim').click()); await p.waitForTimeout(300);
  const L = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; return { cur: m.title, n: Object.values(l.maps).filter(x => !x.tmp).length, tree: m.tree }; });
  const title = async () => (await L()).cur;
  const t0 = await title(); console.log('current map:', t0);
  // 1) pick a node, open style panel, content tab, link to the other map
  await p.locator('.tn [data-title]').nth(1).click({ force: true }); await p.waitForTimeout(300);
  await p.click('#bTools'); await p.waitForTimeout(300); await p.click('[data-cmd="aMaps"]'); await p.waitForTimeout(250);
  const opts = await p.locator('[data-mladd] option').allTextContents(); console.log('options:', opts.join(' | '));
  const other = opts.find(o => o && !o.startsWith('＋') && o !== t0);
  await p.selectOption('[data-mladd]', { label: other }); await p.waitForTimeout(500);
  let t = await L(); const linked = JSON.stringify(t.tree).includes('"ml"'); ok(linked, 'node got a map link to «' + other + '»');
  ok(await p.locator('#nodes [data-badge="maps"]').count() >= 1, 'a map-link badge is on the node');
  await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(400);
  // 2) tap the badge -> goes to the other map, back bar appears; back returns
  await p.locator('#nodes [data-badge="maps"]').first().click({ force: true }); await p.waitForTimeout(900);
  ok((await title()) === other, 'tapping the badge opens «' + (await title()) + '»');
  ok(await p.locator('#nbar').isVisible(), 'back bar is visible');
  console.log('back bar:', (await p.locator('#nbar').innerText()).replace(/\s+/g, ' '));
  await p.click('#nbBack'); await p.waitForTimeout(900);
  ok((await title()) === t0, 'back returns to «' + t0 + '»'); ok(!(await p.locator('#nbar').isVisible()), 'back bar hides at the start');
  // 3) split a branch with children into a new linked map
  const before = await L(); const kids0 = before.tree.children[0].children.length;
  await p.locator('.tn').filter({ hasText: new RegExp('^' + before.tree.children[0].text) }).first().locator('.t, [data-title]').first().click({ force: true }); await p.waitForTimeout(300);
  await p.click('#bTools'); await p.waitForTimeout(300); await p.click('[data-cmd="aMaps"]'); await p.waitForTimeout(250); await p.click('[data-mlmove]'); await p.waitForTimeout(1200);
  const nt = await L(); ok(nt.cur === before.tree.children[0].text, 'new map is titled after the branch («' + nt.cur + '») and opened'); ok(nt.n === before.n + 1, 'library has one more map'); ok(nt.tree.children.length === kids0, `branch children moved over (${kids0})`);
  ok(JSON.stringify(nt.tree.ml || []).length > 5, 'new map root links back to the source map');
  await p.screenshot({ path: 'shots/maplink-new.png' }); await p.click('#nbBack'); await p.waitForTimeout(900); await p.screenshot({ path: 'shots/maplink-src.png' }); const back = await L(); ok(back.cur === t0 && (back.tree.children[0].children || []).length === 0 && !!back.tree.children[0].ml, 'source branch is emptied and linked');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
