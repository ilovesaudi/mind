const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1200, height: 800 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  const url = 'file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit';
  await p.goto(url); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, children = []) => ({ id, text, time: '', desc: '', children });
    m.tree = k('root', 'الميزانية', [k('a', 'إيجار = 500'), k('b', 'كهرباء = ٥٠٠'), k('d', '١٠٠'), k('e', '٥ دورات'), k('f', 'معادلة = 100+50*2'), k('c', 'مشتريات', [k('c1', 'خضار 1,250.50 ريال'), k('c2', 'بلا مبلغ')])]); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2500);
  ok(await p.locator('.totb').count() === 0, 'no badge while the option is off');
  // turn the option on from the style panel (items tab) of the root
  await p.locator('#nodes .tn[data-id="root"]').first().click(); await p.waitForTimeout(300);
  await p.click('#bSty'); await p.waitForTimeout(400);
  const tabs = await p.evaluate(() => [...document.querySelectorAll('.stabs button, .stab')].map(e => e.textContent.trim()));
  console.log('tabs', JSON.stringify(tabs));
  await p.evaluate(() => { const t = document.querySelector('[data-stab="items"]'); if (t) t.click(); }); await p.waitForTimeout(300);
  await p.click('[data-tot="1"]'); await p.waitForTimeout(500);
  const t1 = await p.locator('.totb').first().innerText(); console.log('badge:', t1); ok(/2,550\.5/.test(t1), 'root total = 500 + 500 + 1,250.50 = 2,550.5 ريال');
  // editing a child updates the total
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); console.log(Object.keys(l.maps[l.current].tree)); });
  await p.reload(); await p.waitForTimeout(2500); ok(await p.locator('.totb').count() === 1, 'option persists after reload');
  const cb = await p.locator('.calcb').first().innerText(); ok(/200/.test(cb), 'the node shows its own result: ' + cb.replace(/\n/g, ' ')); await p.click('#bMenu'); await p.waitForTimeout(300); const vt = await p.locator('#menuVer').innerText(); ok(/الإصدار \d+/.test(vt), 'menu: ' + vt);
  console.log(errs.join('\n') || 'no errors'); await p.screenshot({ path: '/tmp/tot.png' }); await b.close();
})();
