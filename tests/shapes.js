const { chromium } = require('playwright');
const A = require('./_acc');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  const IDS = ['pill', 'round', 'rect', 'ell', 'circ', 'line', 'dline', 'dia', 'hex', 'oct', 'para', 'trap', 'trapi', 'snip', 'doc', 'tag', 'chev', 'cloud', 'ribbon', 'gem', 'shield', 'heart', 'star', 'rarr', 'larr', 'drop', 'barR', 'barL', 'qt', 'br', 'sq', 'pa', 'an', 'gu', 'cn', 'sub', 'cyl', 'docs', 'wave', 'delay', 'mrg', 'ext'];
  await p.evaluate(IDS => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = [], x = {}) => Object.assign({ id, text, time: '', desc: '', children: ch }, x);
    m.template = 'org'; m.tree = k('root', 'أشكال العقد', IDS.slice(0, 14).map((s, i) => k('n' + i, 'نص ' + (i + 1), [], { sty: { sh: s } }))); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, IDS);
  await p.reload(); await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/shp1.png' });
  // all shapes: bigger multi-row via vertical "listR" template with 2 groups
  for (const [name, sl, tpl] of [['shp2', [14, 28], 'org'], ['shp3', [28, 42], 'org']]) {
    await p.evaluate(({ IDS, sl, tpl }) => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = [], x = {}) => Object.assign({ id, text, time: '', desc: '', children: ch }, x);
      m.template = tpl; m.tree = k('root', 'أشكال العقد', IDS.slice(sl[0], sl[1]).map((s, i) => k('n' + i, 'نص ' + (i + 1), [], { sty: { sh: s } }))); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, { IDS, sl, tpl });
    await p.reload(); await p.waitForTimeout(2200); await p.screenshot({ path: `/tmp/${name}.png` });
  }
  // picker UI
  await p.locator('#nodes .tn[data-id="n0"]').first().click(); await p.click('#bSty'); await A.openAll(p); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/shp_picker.png' });
  ok(await p.locator('.shb').count() === 42, 'picker shows all 42 shapes');
  await p.click('.shb[data-sh="heart"]'); await p.waitForTimeout(400); const cls = await p.evaluate(() => document.querySelector('#nodes .tn[data-id="n0"]').className); ok(/sh-heart/.test(cls), 'choosing a shape applies it');
  await p.click('.shb[data-sh="heart"]'); await p.waitForTimeout(400); ok(!/sh-/.test(await p.evaluate(() => document.querySelector('#nodes .tn[data-id="n0"]').className)), 'pressing it again removes it');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
