const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1100, height: 800 } })).newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/tasks.json'); await p.waitForTimeout(1500);
  const pct = async txt => p.evaluate(t => { const e = [...document.querySelectorAll('.tn')].find(x => x.querySelector('[data-title]') && x.querySelector('[data-title]').textContent === t); const b = e && e.querySelector('.prog b'); return b ? b.textContent : null; }, txt);
  console.log('before:', await pct('التصميم'), await pct('التطوير'), await pct('الاختبار'), await pct('إطلاق المنتج'), await pct('التسويق'));
  ok(await pct('التصميم') === '50%', 'design = 1 of 2 = 50%'); ok(await pct('الاختبار') === '100%', 'tests = 100%');
  ok(await pct('التطوير') === '88%' || await pct('التطوير') === '83%', 'development counts leaf tasks (' + await pct('التطوير') + ')');
  ok(await pct('التسويق') === null, 'node without tasks shows no ring');
  // tick the pending design task by tapping its icon
  await p.locator('.tn').filter({ hasText: /^الواجهة$/ }).locator('svg[data-ico="todo"]').first().click({ force: true }); await p.waitForTimeout(500);
  console.log('after:', await pct('التصميم'), await pct('إطلاق المنتج'));
  ok(await pct('التصميم') === '100%', 'design completes after ticking its last task');
  ok(await p.evaluate(() => !!document.querySelector('.prog.full svg .pck')), 'full ring shows a check mark');
  await p.screenshot({ path: 'shots/prog.png' });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
