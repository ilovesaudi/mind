const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const p = await (await b.newContext({ viewport: { width: 1100, height: 760 } })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn','xm_test/deep.json'); await p.waitForTimeout(900);
  const all = [['dg',['pyramid','funnel','circles','stairs','cycle','chevrons','venn','honey','bubbles','quad','cards3','tchart','matrixC','matrixR']],['tl',['arc','arcUnder','snake','uthick','zigzag','diag','vert','vertCards','vertTags','vertAlt','horiz','horizCards','horizPins']],['maps',['fishL']]];
  for (const [tab,keys] of all) for (const t of keys) {
    await p.click('#bTpl'); await p.waitForTimeout(200); await p.click(`[data-tab="${tab}"]`); await p.click(`[data-tpl="${t}"]`); await p.waitForTimeout(900);
    await p.evaluate(()=>document.querySelector('#toast').classList.remove('on'));
    const n = await p.evaluate(()=>({ rows:document.querySelectorAll('.orow').length, nodes:document.querySelectorAll('[data-id]').length }));
    console.log(t, JSON.stringify(n)); await p.screenshot({ path:`shots/d-${t}.png` });
  }
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
