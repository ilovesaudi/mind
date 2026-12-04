const { chromium, devices } = require('playwright'); const fs=require('fs');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const ctx = await b.newContext({ ...devices['iPad (gen 7)'] });
  await ctx.addInitScript(() => { window.__saves=[]; window.claude = { use: async n => n==='downloads' ? { save: async o => { window.__saves.push({name:o.filename,data:String(o.data)}); } } : null }; });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { errs.push('DIALOG'); d.dismiss(); });
  await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  const tap = async s => { const r=await p.locator(s).first().boundingBox(); await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2); };
  const rels = () => p.evaluate(()=>{ const m=Object.values(JSON.parse(localStorage.getItem('zakerati.v2.local')).maps)[0]; return JSON.stringify((m.tree.rels||[]).map(r=>[r.a.slice(0,4),r.b.slice(0,4),r.t])); });
  await tap('.tn.lv2:has-text("الهوية")'); await p.waitForTimeout(300); await p.tap('#bTools'); await p.waitForTimeout(200); await p.tap('[data-cmd="aRel"]'); await p.waitForTimeout(300);
  console.log('banner:', await p.locator('#rbanner').isVisible(), (await p.textContent('#rbT')));
  await tap('.tn.lv2:has-text("الخادم")'); await p.waitForTimeout(500);
  console.log('rel popover visible:', await p.locator('#rpop').isVisible(), '| paths:', await p.locator('#relsvg .relp').count());
  await p.tap('#rLabel'); await p.keyboard.type('تعتمد على'); await p.waitForTimeout(200); console.log('label on canvas:', await p.locator('.rlabel').count());
  await p.tap('#rDone'); await p.waitForTimeout(400);
  console.log('stored:', await rels());
  await p.screenshot({path:'shots/rel-radial.png'});
  // select the arrow by touching its label, reverse, then delete via popover
  await tap('.rlabel'); await p.waitForTimeout(300); console.log('select by label:', await p.locator('#rpop').isVisible()); await p.tap('#rRev'); await p.tap('#rDone'); await p.waitForTimeout(300); console.log('after reverse:', await rels());
  // other templates keep the arrow
  for (const [tab,t] of [['maps','org'],['tl','snake'],['dg','pyramid']]) { await p.tap('#bTpl'); await p.waitForTimeout(250); await p.tap(`[data-tab="${tab}"]`); await p.tap(`[data-tpl="${t}"]`); await p.waitForTimeout(900); await p.evaluate(()=>document.querySelector('#toast').classList.remove('on')); console.log(t, 'arrows drawn:', await p.locator('#relsvg .relp').count()); if(t==='org') await p.screenshot({path:'shots/rel-org.png'}); }
  // go back to radial; deleting a node removes its relations
  await p.tap('#bTpl'); await p.waitForTimeout(250); await p.tap('[data-tab="maps"]'); await p.tap('[data-tpl="radial"]'); await p.waitForTimeout(900);
  await tap('.tn.lv2:has-text("الخادم")'); await p.waitForTimeout(300); await p.tap('#bDel'); await p.waitForTimeout(500);
  console.log('after deleting a node:', await rels(), '| arrows:', await p.locator('#relsvg .relp').count());
  await p.tap('#bUndo'); await p.waitForTimeout(500); console.log('undo restores:', await rels(), '| arrows:', await p.locator('#relsvg .relp').count());
  // export json + md keep the arrows
  await p.tap('#bMenu'); await p.tap('#mExp'); await p.tap('[data-exp="json"]'); await p.waitForFunction(()=>window.__saves.length>=1); const j=JSON.parse(await p.evaluate(()=>window.__saves[0].data)); console.log('json rels:', (j.maps[0].tree.rels||[]).length);
  await p.tap('#bMenu'); await p.tap('#mExp'); await p.tap('[data-exp="md"]'); await p.waitForFunction(()=>window.__saves.length>=2); console.log('md tail:', (await p.evaluate(()=>window.__saves[1].data)).split('\n').slice(-3).join(' | '));
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
