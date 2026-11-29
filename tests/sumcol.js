const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1100, height: 800 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  const url = 'file://' + require('path').resolve(__dirname, '../src/zakerati.html');
  await p.goto(url); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/sumcol2.json'); await p.waitForTimeout(1500);
  const info = t => p.evaluate(t => ({ t, sumn: [...document.querySelectorAll('.sumn')].map(e => e.textContent + '@' + Math.round(e.offsetLeft) + ',' + Math.round(e.offsetTop)), paths: document.querySelectorAll('.sumg').length }), t);
  console.log(JSON.stringify(await info('expanded'))); await p.screenshot({ path: 'shots/sumcol2.png' }); await b.close(); return;
  for (const [label, names] of [['child a1 collapsed', ['عمل']], ['b1+b2 collapsed', ['الرياض', 'جدة']], ['all summarised kids', ['عمل', 'دراسة', 'الرياض', 'جدة']], ['parent a collapsed', ['أنجز امورك']]]) {
    await p.evaluate(names => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); (function w(n) { if (names.includes(n.text)) n.collapsed = true; (n.children || []).forEach(w); })(l.maps[l.current].tree); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, names);
    await p.reload(); await p.waitForTimeout(2300);
    console.log(JSON.stringify(await info(label))); await p.screenshot({ path: 'shots/sumcol-' + names.length + names[0] + '.png' });
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
