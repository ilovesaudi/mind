const { chromium } = require('playwright');
// search across every map: chips with the matching nodes, tap = open that map on that node (collapsed parents opened), back returns
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1100, height: 800 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', ['xm_test/deep.json', 'xm_test/flow.json', 'xm_test/tasks.json']); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector('#scrim').click()); await p.waitForTimeout(300);
  const cur = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps[l.current].title; });
  const t0 = await cur();
  // collapse the first branch of the current map so the hit is hidden
  await p.click('#bTools'); await p.waitForTimeout(200); await p.keyboard.press('Escape');
  // in-map search bar -> "all maps" button
  await p.keyboard.press('Control+f').catch(() => {}); await p.waitForTimeout(300);
  if (!(await p.locator('#sbar').isVisible())) { await p.click('#bMenu'); await p.click('#mFind'); }
  await p.fill('#sq', 'تصميم'); await p.click('#sAll'); await p.waitForTimeout(600);
  ok(await p.locator('#libQ').inputValue() === 'تصميم', 'the search word moved to the library search');
  const chips = await p.locator('.hitchip').allTextContents(); console.log('chips:', chips.join(' | '));
  ok(chips.length > 0, 'matching nodes appear as chips under the matching maps');
  const owner = await p.locator('.mrow:has(.hitchip)').first().locator('.mopen b').textContent(); console.log('first matching map:', owner);
  await p.locator('.hitchip').first().click(); await p.waitForTimeout(1000);
  const t1 = await cur(); ok(t1 === owner, 'tapping a chip opens its map («' + t1 + '»)');
  const selTxt = await p.evaluate(() => (document.querySelector('.part.sel .t, .part.sel') || {}).textContent); console.log('selected:', (selTxt || '').trim().slice(0, 40));
  ok(/تصميم/.test(selTxt || ''), 'and selects the matching node');
  if (t1 !== t0) { ok(await p.locator('#nbar').isVisible(), 'back bar offers the way back'); await p.click('#nbBack'); await p.waitForTimeout(700); ok((await cur()) === t0, 'back returns to «' + t0 + '»'); }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
