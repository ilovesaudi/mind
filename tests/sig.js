const { chromium } = require('playwright');
const A = require('./_acc');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1100, height: 700 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, children = []) => ({ id, text, time: '', desc: '', children }); m.tree = k('root', 'م', [k('a', 'إيجار = 500'), k('b', 'ك = 250')]); m.tree.tot = 1; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2500);
  ok(!/Σ/.test(await p.locator('.totb').first().innerText()), 'Σ hidden by default: ' + (await p.locator('.totb').first().innerText()).replace(/\n/g, ' '));
  await p.locator('#nodes .tn[data-id="root"]').first().click(); await p.click('#bTools'); await p.waitForTimeout(300);
  await A.tool(p, 'tot'); await p.waitForTimeout(300); ok(await p.locator('[data-cs]').count() === 1, 'toggle in items tab'); await p.click('[data-cs]'); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  ok(/Σ/.test(await p.locator('.totb').first().innerText()), 'Σ shown when enabled');
  await p.click('#bSty'); await p.waitForTimeout(300); await p.click('#bMap'); await A.openAll(p); await p.waitForTimeout(300); ok(await p.locator('[data-cs].on').count() === 1, 'map tab shows it on');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
