const { chromium } = require('playwright');
const A = require('./_acc');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1100, height: 700 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, children = []) => ({ id, text, time: '', desc: '', children }); m.tree = k('root', 'م', [k('a', '=120+30')]); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2500);
  await p.locator('#nodes .tn[data-id="a"]').first().click(); await p.click('#bTools'); await p.waitForTimeout(300);
  await A.tool(p, 'tot'); await p.waitForTimeout(300);
  ok(await p.locator('[data-cr]').count() === 1, 'toggle present in the node (items) tab'); await p.click('[data-cr]'); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  ok(await p.locator('.cres').count() === 1, 'turning it on shows the result'); console.log(errs.join('\n') || 'no errors'); await b.close();
})();
