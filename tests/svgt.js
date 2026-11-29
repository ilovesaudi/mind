const { chromium } = require('playwright'); const fs=require('fs');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const ctx = await b.newContext({ viewport:{width:1100,height:760} });
  await ctx.addInitScript(() => { window.__saves=[]; window.claude = { use: async n => n==='downloads' ? { save: async o => { let d=o.data; if (d instanceof Blob) d = await d.text(); window.__saves.push({name:o.filename,data:d}); } } : null }; });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html')); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn','xm_test/flow.json'); await p.waitForTimeout(900);
  const list = (process.argv[2]||'radial,logicR,org,vert,kanban,gantt,flow,sunburst,fdec').split(',');
  const tabOf = t => ({decL:'maps',radial:'maps',logicR:'maps',org:'maps',fishL:'maps',vert:'tl',vertCards:'tl',arc:'tl',snake:'tl'}[t]||'dg');
  let n=0;
  for (const t of list) {
    if (t!=='radial' || true) { await p.click('#bTpl'); await p.waitForTimeout(200); await p.click(`[data-tab="${tabOf(t)}"]`); await p.click(`[data-tpl="${t==='fdec'?'flow':t}"]`); await p.waitForTimeout(700); }
    await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click('[data-exp="svg"]');
    await p.waitForFunction(k=>window.__saves.length>=k, ++n, {timeout:30000}); await p.waitForTimeout(300);
    const sv = await p.evaluate(()=>window.__saves[window.__saves.length-1]);
    fs.writeFileSync(`svgout/${t}.svg`, sv.data); console.log(t, sv.data.length);
    await p.screenshot({path:`svgout/${t}-app.png`});
  }
  console.log(errs.join('\n')||'no errors'); await b.close();
  const b2 = await chromium.launch(); const p2 = await b2.newPage({viewport:{width:1000,height:700}});
  for (const t of list) { await p2.goto('file:///tmp/claude-0/-home-user/51efd926-8527-5a09-80d6-73a2016e5006/scratchpad/svgout/'+t+'.svg'); await p2.waitForTimeout(500); await p2.screenshot({path:`svgout/${t}-svg.png`}); }
  await b2.close();
})();
