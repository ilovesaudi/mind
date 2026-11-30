const { chromium } = require('playwright');
// start-up: cold start = home screen (setting «عند الفتح»), a reload or a #edit link goes straight to the map, setting can be switched to last map
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const url = 'file://' + require('path').resolve(__dirname, '../src/zakerati.html');
  const ctx = await b.newContext({ viewport: { width: 1100, height: 800 } });
  let p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(2300); ok(await p.locator('#home').isVisible(), 'cold start shows the home screen');
  await p.reload(); await p.waitForTimeout(2300); ok(await p.locator('#home').isVisible(), 'reloading on the home screen stays on the home screen');
  await p.click('[data-hopen]'); await p.waitForTimeout(400); ok(await p.locator('#shLib.on').count() === 1, '«فتح خريطة» opens the library over the home screen');
  await p.locator('.mopen').first().click(); await p.waitForTimeout(900); ok(!(await p.locator('#home').isVisible()), 'choosing a map goes to the editor'); await p.reload(); await p.waitForTimeout(2300); ok(!(await p.locator('#home').isVisible()), 'reloading inside a map stays in the map');
  await p.click('#bClose'); await p.waitForTimeout(500); ok(await p.locator('#home').isVisible(), '«إغلاق الخريطة» returns home');
  await p.reload(); await p.waitForTimeout(2300); ok(await p.locator('#home').isVisible(), 'reload after «إغلاق الخريطة» stays home');
  await p.click('#hmMenu'); await p.waitForTimeout(300); console.log('menu start item:', (await p.locator('#mStart').innerText()).trim());
  await p.click('#mStart'); await p.waitForTimeout(300);
  await p.close(); p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(url); await p.waitForTimeout(2300);
  ok(!(await p.locator('#home').isVisible()), 'with «آخر خريطة» a cold start opens the last map'); 
  await p.close(); p = await ctx.newPage(); await p.evaluate(() => 0).catch(() => {});
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
