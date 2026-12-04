const { chromium } = require('playwright');
const A = require('./_acc');
// home polish: create/rename/delete folders from home, per-map organise button, hide/show blocks (kept after reload), node modification stamps, due badge, bubbles image
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const url = 'file://' + require('path').resolve(__dirname, '../src/zakerati.html');
  const ctx = await b.newContext({ viewport: { width: 1180, height: 900 } });
  let p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(url + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', ['xm_test/deep.json', 'xm_test/flow.json']); await p.waitForTimeout(2200); await p.evaluate(() => document.querySelector('#scrim').click()); await p.waitForTimeout(300);
  // a due date and an image on nodes, edit something so a node gets a stamp
  await p.locator('.tn [data-title]').nth(1).click({ force: true }); await p.waitForTimeout(300);
  await p.click('#bTools'); await p.waitForTimeout(300); await A.tool(p, 'task'); const d = new Date(); d.setDate(d.getDate() + 1); await p.fill('[data-due]', d.toISOString().slice(0, 10)); await p.waitForTimeout(400);
  await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  ok(await p.locator('#nodes .dueb').count() >= 1, 'a node with a due date shows a due badge: ' + (await p.locator('#nodes .dueb').first().innerText().catch(() => '')));
  const stamped = await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('zakerati.v2.local'))).includes('"mt":')); ok(stamped, 'an edited node carries a modification time (mt)');
  await p.close(); p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(url); await p.waitForTimeout(2500);
  // folders from home
  await p.click('[data-hfnew]'); await p.fill('#hmFN', 'مشاريعي'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  ok(await p.locator('.hm-fold.on').count() === 1 && /مشاريعي/.test(await p.locator('.hm-fold.on').innerText()), 'a new folder is created from the home screen and opened');
  // put a map in it through the organise button
  await p.click('[data-hfolder="__none"]').catch(() => {}); await p.waitForTimeout(200);
  const hadNone = await p.locator('.hm-list .hm-map').count(); if (hadNone) { await p.locator('.hm-org').first().click(); await p.waitForTimeout(500); await p.locator('[data-ofold="مشاريعي"]').click(); await p.waitForTimeout(300); await p.click('#orgDone'); await p.waitForTimeout(500); }
  const cnt = await p.evaluate(() => (document.querySelector('[data-hfolder="مشاريعي"] small') || {}).textContent); console.log('folder card:', cnt); ok(/1 خريطة/.test(cnt || ''), 'a map moved into the folder via the folder button');
  await p.click('[data-hfolder="مشاريعي"]'); await p.waitForTimeout(300); await p.click('[data-hfren]'); await p.fill('#hmFR', 'أعمالي'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  ok(await p.locator('[data-hfolder="أعمالي"]').count() === 1 && await p.locator('[data-hfolder="مشاريعي"]').count() === 0, 'rename a folder from home');
  await p.click('[data-hfdel]'); await p.click('[data-hfdel]'); await p.waitForTimeout(400); ok(await p.locator('[data-hfolder="أعمالي"]').count() === 0, 'delete a folder (two taps); its maps stay');
  ok(await p.locator('.hm-map, .hm-list').count() >= 0 && (await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('zakerati.v2.local')).maps).length)) >= 2, 'maps kept after deleting the folder');
  // hide / show blocks
  await p.click('#hmOpt'); await p.waitForTimeout(400); ok(await p.locator('[data-hok]').count() === 7, 'the customise sheet lists 7 blocks');
  await p.click('[data-hok="tiles"]'); await p.click('[data-hok="activity"]'); await p.click('[data-hok="foot"]'); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('#scrim').click()); await p.waitForTimeout(400);
  ok(await p.locator('.hm-tiles').count() === 0 && await p.locator('.hm-bars').count() === 0 && await p.locator('.hm-foot').count() === 0, 'hidden blocks disappear');
  await p.screenshot({ path: 'shots/home-hidden.png' });
  await p.close(); p = await ctx.newPage(); await p.goto(url); await p.waitForTimeout(2500); ok(await p.locator('.hm-tiles').count() === 0 && await p.locator('.hm-hero').count() === 1, 'the choice is remembered after reopening');
  await p.click('#hmOpt'); await p.click('#hoReset'); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('#scrim').click()); await p.waitForTimeout(400); ok(await p.locator('.hm-tiles').count() === 1, '«إظهار الكل» brings them back');
  console.log('activity today:', await p.locator('.hm-bars .today span').innerText().catch(() => '-'));
  // bubbles image
  await p.click('[data-hmap]'); await p.waitForTimeout(900);
  await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 160; c.height = 100; const x = c.getContext('2d'); x.fillStyle = '#e8590c'; x.fillRect(0, 0, 160, 100); const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; [m.tree.children[0], m.tree.children[1]].forEach(n => { n.img = c.toDataURL('image/png'); n.iw = 160; n.ih = 100; }); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2300);
  for (const t of ['bubbles', 'golden']) { await p.click('#bTpl'); await p.waitForTimeout(150); for (const g of await p.locator('[data-tab]').all()) { await g.click().catch(() => {}); if (await p.locator(`[data-tpl="${t}"]`).first().isVisible().catch(() => false)) break; } await p.click(`[data-tpl="${t}"]`); await p.waitForTimeout(700); ok(await p.locator('#nodes img.nimg').count() >= 2, `${t}: node images are shown`); }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
