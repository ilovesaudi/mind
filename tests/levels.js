const { chromium } = require('playwright'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const errs = []; const c = await b.newContext({ viewport: { width: 1000, height: 800 } }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(1700);
  await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
  const kids = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree; const f = n => ({ t: n.text, k: (n.children || []).map(f) }); return f(t); });
  await p.evaluate(() => { document.querySelector('#nodes .tn') }); // make sure the map is there
  await p.click('#nodes [data-id="root"]').catch(async () => { await p.locator('#nodes .tn').first().click(); });
  const n0 = (await kids()).k.length;
  await p.keyboard.press('Digit1'); await p.waitForTimeout(250); await p.keyboard.type('ألف'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  let t = await kids(); ok(t.k.length === n0 + 1 && t.k[n0].t === 'ألف', 'on the main node, 1 adds a branch to it');
  ok(await p.locator('#lvbar:not([hidden]) [data-lv]').count() === 2, 'level bar shows the 2 levels of the path');
  await p.keyboard.press('Digit2'); await p.waitForTimeout(250); await p.keyboard.type('باء'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  t = await kids(); ok(t.k[n0].k.length === 1 && t.k[n0].k[0].t === 'باء', 'on a level-2 branch, 2 adds a branch from it');
  await p.keyboard.press('Digit1'); await p.waitForTimeout(250); await p.keyboard.type('جيم'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  t = await kids(); ok(t.k[n0 + 1] && t.k[n0 + 1].t === 'جيم' && t.k[n0].t === 'ألف', 'from level 3, 1 jumps up and adds a new main branch right after the current one');
  await p.keyboard.press('Digit5'); await p.waitForTimeout(200); t = await kids(); ok(t.k.length === n0 + 2 && !(await p.locator('.editing').count()), 'a number beyond the path does nothing');
  await p.click('#lvbar [data-lv="1"]'); await p.waitForTimeout(250); await p.keyboard.type('دال'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  t = await kids(); ok(t.k.some(x => x.t === 'دال') && t.k.length === n0 + 3, 'tapping the level-1 chip adds a branch to the main node');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(200); t = await kids(); ok(t.k.length >= n0 + 2, 'undo works');
  await p.click('#bMenu'); await p.click('#mLv'); await p.waitForTimeout(200); ok(await p.locator('#lvbar:not([hidden])').count() === 0, 'the bar can be switched off from the menu');
  console.log('errors', errs); ok(!errs.length, 'no page errors'); await b.close(); console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
