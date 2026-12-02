const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(1500);
  for (const tpl of ['sunburst', 'radial']) {
    await p.evaluate(tpl => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = []) => ({ id, text, time: '', desc: '', children: ch });
      m.template = tpl; m.tree = k('root', 'الاهتمام', [k('a', 'دائرة أولى', [k('a1', 'المحل', [k('a11', 'تأجير'), k('a12', 'بيع')]), k('a2', 'تطوير', [k('a21', 'انجليزي')])]), k('b', 'دائرة ثانية', [k('b1', 'دورات')])]); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, tpl);
    await p.reload(); await p.waitForTimeout(1800);
    await p.locator('#nodes [data-id="a1"]').first().click(); await p.waitForTimeout(400);
    const vis = await p.evaluate(() => { const t = document.querySelector('#nodes [data-id="a1"] .tg'); return t && getComputedStyle(t).display !== 'none' && t.getBoundingClientRect().width > 5; }); ok(vis, tpl + ': selecting a node with branches shows its fold button');
    await p.locator('#nodes [data-id="a1"] .tg').first().click(); await p.waitForTimeout(500); ok(await p.locator('#nodes [data-id="a11"]').count() === 0, tpl + ': the fold button hides the branches');
    await p.locator('#nodes [data-id="a1"] .tg').first().click(); await p.waitForTimeout(500); ok(await p.locator('#nodes [data-id="a11"]').count() === 1, tpl + ': and shows them again');
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
