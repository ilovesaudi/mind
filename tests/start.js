const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 1100, height: 800 } });
  const URL = 'file://' + require('path').resolve(__dirname, '../src/zakerati.html');
  const open = async () => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); await p.goto(URL); await p.waitForTimeout(2500); return p; };
  const maps = p => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return { n: Object.keys(l.maps).length, titles: Object.values(l.maps).map(m => m.title), cur: l.maps[l.current] && l.maps[l.current].title }; });
  // 1) first visit: the starter map, no new map yet
  let p1 = await open(); await p1.setInputFiles('#fileIn', 'xm_test/legacy-rich.xmind'); await p1.waitForTimeout(2000); await p1.setInputFiles('#fileIn', 'xm_test/tasks.json'); await p1.waitForTimeout(2000);
  let m1 = await maps(p1); console.log('stored after imports:', JSON.stringify(m1)); ok(m1.n >= 3, 'three maps stored');
  await p1.reload(); await p1.waitForTimeout(2000); ok(await p1.evaluate(() => document.querySelector('#resume').hidden), 'reload of the same tab keeps the current map (no new map)');
  await p1.close();
  // 2) cold start in a new tab: a temporary new map, nothing stored
  const p2 = await open();
  const m2 = await maps(p2); ok(m2.n === m1.n, 'cold start stores nothing new (' + m2.n + ')');
  ok(await p2.evaluate(() => !document.querySelector('#resume').hidden && document.querySelectorAll('#resume [data-resume]').length === 3), 'resume strip lists the last 3 maps');
  ok(await p2.evaluate(() => document.querySelector('.tn.lv0 .t') && document.querySelector('.tn.lv0 .t').textContent.includes('بماذا تفكر') && document.activeElement && document.activeElement.isContentEditable), 'blank map with the cursor in the central node');
  await p2.screenshot({ path: 'shots/start.png' });
  await p2.keyboard.press('Escape'); await p2.waitForTimeout(300);
  await p2.locator('#resume [data-resume]').first().click(); await p2.waitForTimeout(800);
  ok(await p2.evaluate(() => document.querySelector('#resume').hidden) && (await maps(p2)).n === m1.n, 'choosing a map from the strip opens it and leaves no empty map behind');
  await p2.close();
  // 3) typing into the new map makes it real
  const p3 = await open(); await p3.keyboard.type('فكرتي الجديدة'); await p3.keyboard.press('Enter'); await p3.waitForTimeout(800);
  const m3 = await maps(p3); console.log('after typing:', JSON.stringify(m3)); ok(m3.n === m1.n + 1 && m3.titles.includes('فكرتي الجديدة'), 'first typing saves the new map');
  ok(await p3.evaluate(() => document.querySelector('#resume').hidden), 'strip disappears once the map is real');
  // 4) turn the option off
  await p3.click('#bMenu'); await p3.waitForTimeout(200); const label = await p3.textContent('#mStart'); console.log('menu item:', label.trim()); await p3.click('#mStart'); await p3.waitForTimeout(300); await p3.close();
  const p4 = await open(); ok(await p4.evaluate(() => document.querySelector('#resume').hidden) && (await maps(p4)).cur === 'فكرتي الجديدة', 'with the option off the last map opens as before');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
