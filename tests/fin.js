const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const ctx = await b.newContext({ viewport:{width:1100,height:760} });
  await ctx.addInitScript(() => { window.__saves=[]; window.claude = { use: async n => n==='downloads' ? { save: async o => { let d=o.data; if (d instanceof Blob) d = await d.text(); window.__saves.push({name:o.filename,data:d}); } } : null }; });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn','xm_test/flow.json'); await p.waitForTimeout(900);
  const pick = async txt => { await p.locator('[data-title]').filter({hasText:new RegExp('^'+txt+'$')}).first().click({force:true}); await p.waitForTimeout(200); };
  // summary over 2 level-1 nodes
  await pick('الشحن'); await p.click('#bTools'); await p.click('[data-cmd="aSum"]'); await p.waitForTimeout(300); await p.keyboard.type('مرحلة التنفيذ'); await p.click('#smNext'); await p.click('#sCol [data-c="2"]'); await p.click('#sDone'); await p.waitForTimeout(300);
  // relation with style
  await pick('نعم'); await p.click('#bTools'); await p.click('[data-cmd="aRel"]'); await p.waitForTimeout(200); await pick('التسليم'); await p.waitForTimeout(400);
  await p.click('#rCol [data-c="1"]'); await p.click('#rSty'); await p.click('#rArr'); await p.click('#rLabel'); await p.keyboard.type('يؤدي إلى'); await p.click('#rDone'); await p.waitForTimeout(300);
  const t = await p.evaluate(()=>{const l=JSON.parse(localStorage.getItem('zakerati.v2.local')); const tr=l.maps[l.current].tree; return {rels:tr.rels, sums:tr.children.filter(c=>c.sums).length, rootSums: tr.sums};});
  console.log(JSON.stringify(t));
  console.log('svg elems: sumn', await p.locator('.sumn').count(), 'rel heads', await p.locator('.rel .relhead').count(), 'solid', await p.locator('.rel.rsolid').count());
  await p.screenshot({path:'shots/fin.png'});
  for (const id of ['md','json','svg']) { await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click(`[data-exp="${id}"]`); await p.waitForTimeout(1500); }
  const sv = await p.evaluate(()=>window.__saves.map(s=>({n:s.name, len:s.data.length, tail: s.name.endsWith('.md')? s.data.slice(-260): s.name.endsWith('.json')? (s.data.match(/"sums":\[[^\]]*\]/)||[''])[0] : s.data.includes('مرحلة التنفيذ')})));
  console.log(JSON.stringify(sv,null,1));
  // reload persistence of sums
  await p.reload(); await p.waitForTimeout(2300); console.log('after reload sumn:', await p.locator('.sumn').count());
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
