const { chromium } = require('playwright');
const A = require('./_acc');
// progress roll-up options: node "independent" (n.nr) and map level (mst.pl); fullscreen background
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1100, height: 800 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/tasks.json'); await p.waitForTimeout(1200);
  const rings = () => p.evaluate(() => [...document.querySelectorAll('.tn .prog, .lbl .prog, .part .prog')].map(e => e.title).join('|'));
  const base = await rings(); console.log('base', base);
  const mod = fn => p.evaluate(src => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); (new Function('t', src))(l.maps[l.current].tree); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, fn);
  // 1) map level: rings only from level 2 down
  await mod("t.mst = { pl: 2 };"); await p.reload(); await p.waitForTimeout(2300);
  const lv2 = await rings(); console.log('pl=2', lv2);
  ok(lv2.split('|').filter(Boolean).length < base.split('|').filter(Boolean).length, 'map level hides rings above level 2');
  // 2) node independent: first main branch with children marked nr -> rings differ from base
  await mod("delete t.mst; (function w(n,d){ if (d===1 && !window.__done && (n.children||[]).some(c=>(c.children||[]).length)) { n.nr = 1; window.__done = 1; } (n.children||[]).forEach(c=>w(c,d+1)); })(t,0);");
  await p.reload(); await p.waitForTimeout(2300);
  const nr = await rings(); console.log('nr', nr); ok(nr !== base, 'node marked independent changes the totals (not counted in parent)');
  // 3) UI: select node, open style panel -> items tab shows the option
  await p.click('#bSty'); await p.waitForTimeout(300); await p.click('#bMap'); await A.openAll(p); ok(await p.locator('[data-pl]').count() === 4, 'map tab has the level option');
  // 4) fullscreen background
  const bg = await p.evaluate(() => [getComputedStyle(document.documentElement).backgroundColor, getComputedStyle(document.body).backgroundColor]); ok(bg[0] === bg[1], 'html background equals body (' + bg[0] + ')');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
