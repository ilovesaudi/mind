const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const p = await (await b.newContext({ viewport: { width: 1100, height: 760 } })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn','xm_test/flow.json'); await p.waitForTimeout(900);
  const all = [['maps',['decL','decR']],['dg',['flow','kanban','gantt','calendar','journey','sunburst','concept','golden']]];
  for (const [tab,keys] of all) for (const t of keys) {
    await p.click('#bTpl'); await p.waitForTimeout(200); await p.click(`[data-tab="${tab}"]`); await p.click(`[data-tpl="${t}"]`); await p.waitForTimeout(900);
    await p.evaluate(()=>document.querySelector('#toast').classList.remove('on'));
    const n = await p.evaluate(()=>({ rows:document.querySelectorAll('.orow').length, nodes:new Set([...document.querySelectorAll('[data-id]')].map(e=>e.dataset.id)).size }));
    console.log(t, JSON.stringify(n)); await p.screenshot({ path:`shots/f-${t}.png` });
  }
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
