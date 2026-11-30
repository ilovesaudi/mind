const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1300,height:900}});
await ctx.addInitScript(()=>{window.__saves=[];window.claude={use:async n=>n==='downloads'?{save:async o=>{let d=o.data;if(d instanceof Blob)d=await d.text();window.__saves.push({name:o.filename,data:typeof d==='string'?d:''});}}:null};});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/mind/src/zakerati.html#edit');await p.waitForTimeout(2300);
await p.setInputFiles('#fileIn','xm_test/deep.json');await p.waitForTimeout(1500);await p.evaluate(()=>document.querySelector('#scrim').click());await p.waitForTimeout(300);
let n=0;for(const t of ['swim','whys','treemap','iceberg','story','week','tlscale','stepper']){await p.click('#bTpl');await p.waitForTimeout(150);for(const g of await p.locator('[data-tab]').all()){await g.click().catch(()=>{});if(await p.locator(`[data-tpl="${t}"]`).first().isVisible().catch(()=>false))break;}await p.click(`[data-tpl="${t}"]`);await p.waitForTimeout(800);
await p.click('#bMenu');await p.click('#mExp');await p.waitForTimeout(300);await p.click('[data-exp="svg"]');await p.waitForFunction(k=>window.__saves.length>=k,++n,{timeout:30000});await p.waitForTimeout(300);
const sv=await p.evaluate(()=>window.__saves.at(-1));console.log(t,sv.data.length,/<text/.test(sv.data),(sv.data.match(/<path/g)||[]).length);await p.evaluate(()=>document.querySelector('#scrim')?.click());await p.waitForTimeout(300);}
console.log(errs.join('\n')||'no errors');await b.close();})();
