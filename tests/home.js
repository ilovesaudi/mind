const { chromium, devices } = require('playwright');
// home screen: opens at start, stats are real, folders list their maps, new/open/continue work, close-map returns, nothing empty is saved
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const url = 'file://' + require('path').resolve(__dirname, process.env.PAGE || '../src/zakerati.html');
  const ctx = await b.newContext({ viewport: { width: 1180, height: 900 } });
  let p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url); await p.waitForTimeout(2500);
  ok(await p.locator('#home').isVisible(), 'app opens on the home screen');
  await p.setInputFiles('#fileIn', ['xm_test/deep.json', 'xm_test/flow.json', 'xm_test/tasks.json']); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector('#scrim').click()); await p.waitForTimeout(300);
  // give two maps a folder
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const ms = Object.values(l.maps); ms[0].folder = 'العمل'; ms[1].folder = 'العمل'; ms[2].folder = 'الدراسة'; l.folders = ['العمل', 'الدراسة', 'فارغ']; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.close(); p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(url); await p.waitForTimeout(2500); // a new tab = a cold start
  const txt = await p.locator('#home').innerText(); console.log(txt.replace(/\s+/g, ' ').slice(0, 420));
  ok(/المجلدات/.test(txt) && /العمل/.test(txt) && await p.locator('.hm-groups .lgrp.off').count() >= 3 && await p.locator('.hm-groups .nbk').count() === 0, 'folders listed collapsed (names + counts), no cards shown');
  await p.screenshot({ path: 'shots/home-light.png', fullPage: false });
  await p.locator('[data-hg="f:العمل"]').click(); await p.waitForTimeout(300);
  ok(await p.locator('.hm-groups .nbk[data-hmap]').count() === 2, 'tapping a folder opens its maps');
  await p.locator('.hm-groups .nbk[data-hmap]').first().click(); await p.waitForTimeout(1200);
  ok(!(await p.locator('#home').isVisible()), 'opening a map leaves the home screen');
  // close map -> home
  ok(await p.locator('#bClose').isVisible(), 'close-map button is in the header');
  await p.click('#bClose'); await p.waitForTimeout(600); ok(await p.locator('#home').isVisible(), 'close returns to home');
  // new map, write nothing, close -> nothing saved
  const n0 = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('zakerati.v2.local')).maps).length);
  await p.click('[data-hnew]'); await p.waitForTimeout(900); await p.keyboard.press('Escape'); await p.click('#bClose'); await p.waitForTimeout(600);
  const n1 = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('zakerati.v2.local')).maps).length); ok(n1 === n0, `an untouched new map is not kept (${n0} -> ${n1})`);
  // new map with text -> kept
  await p.click('[data-hnew]'); await p.waitForTimeout(900); await p.keyboard.type('مشروع تجريبي'); await p.keyboard.press('Enter'); await p.waitForTimeout(500); await p.click('#bClose'); await p.waitForTimeout(700);
  const n2 = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('zakerati.v2.local')).maps).map(m => m.title)); ok(n2.includes('مشروع تجريبي'), 'a map with text is kept: ' + n2.length);
  // dark theme
  await p.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/home-dark.png' });
  // phone
  const c2 = await b.newContext({ ...devices['iPhone 13'] }); const p2 = await c2.newPage(); p2.on('pageerror', e => errs.push('phone ' + e.message));
  await p2.goto(url); await p2.waitForTimeout(2500); await p2.setInputFiles('#fileIn', ['xm_test/deep.json', 'xm_test/flow.json']); await p2.waitForTimeout(2200); await p2.evaluate(() => document.querySelector('#scrim').click()); await p2.close(); const p3 = await c2.newPage(); await p3.goto(url); await p3.waitForTimeout(2500);
  await p3.screenshot({ path: 'shots/home-phone.png' });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
