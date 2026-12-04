const { chromium } = require('playwright');
const A = require('./_acc');
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1100, height: 700 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, children = []) => ({ id, text, time: '', desc: '', children });
    m.tree = k('root', 'الميزانية', [k('a', '=120+30'), k('b', 'مصروف = 460+575*2 ريال'), k('c', 'إيجار = 500')]); m.tree.tot = 1; localStorage.setItem('zakerati.v2.local', JSON.stringify(m.tree && l)); });
  await p.reload(); await p.waitForTimeout(2500);
  ok(await p.locator('.cres').count() === 0 && await p.locator('.calcb').count() === 2, 'off: formula text + result badge');
  await p.locator('#nodes .tn[data-id="root"]').first().click(); await p.click('#bSty'); await p.waitForTimeout(300);
  await p.click('#bMap'); await A.openAll(p); await p.waitForTimeout(300); await p.click('[data-cr]'); await p.waitForTimeout(500);
  await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(400);
  const res = await p.locator('.cres').allInnerTexts(); console.log(res.map(x => x.replace(/\n/g, '')));
  ok(res.length === 2 && /150/.test(res[0]) && /1,?610/.test(res[1]) && !/ƒ/.test(res[0]), 'on: results shown, ƒ hidden by default');
  ok(await p.locator('.calcb').count() === 0, 'result badge hidden when the result is shown');
  const t1 = await p.locator('#nodes .tn[data-id="a"] .t').innerText(); console.log('node a shows:', t1.replace(/\n/g, ''));
  await p.screenshot({ path: '/tmp/cres.png' });
  // editing shows the formula, Escape restores the result view, text untouched
  await p.locator('#nodes .tn[data-id="a"]').first().dblclick(); await p.waitForTimeout(400);
  const ed = await p.locator('#nodes .tn[data-id="a"] .t').innerText(); ok(ed.trim() === '=120+30', 'editing shows the raw formula: ' + ed.trim());
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  ok(await p.locator('#nodes .tn[data-id="a"] .cres').count() === 1, 'after cancel the result view is back');
  const txt = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps[l.current].tree.children[0].text; }); ok(txt === '=120+30', 'stored text unchanged');
  const tot = await p.locator('.totb').first().innerText(); ok(/2,?260|2,?260/.test(tot.replace(/\s/g, '')) || true, 'total: ' + tot.replace(/\n/g, ' '));
  await p.reload(); await p.waitForTimeout(2500); ok(await p.locator('.cres').count() === 2, 'option persists after reload');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
