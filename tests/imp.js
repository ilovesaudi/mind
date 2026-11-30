const { chromium } = require('playwright'); const fs=require('fs');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const ctx = await b.newContext({ viewport: { width: 1100, height: 760 } });
  await ctx.addInitScript(() => { window.__saves=[]; window.claude = { use: async n => n==='downloads' ? { save: async o => { window.__saves.push({name:o.filename,data:o.data}); } } : null }; });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { errs.push('DIALOG '+d.message()); d.dismiss(); });
  await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  const maps = () => p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('zakerati.v2.local')).maps).map(m=>m.title));
  const toast = () => p.locator('#toast').textContent();
  // add some colour + collapsed to the sample first
  await p.locator('.tn.lv1:has-text("البحث")').first().click(); await p.click('#bColor'); await p.click('.sw[data-c="3"]'); await p.waitForTimeout(300);
  // 1) export current from menu
  await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click('[data-exp="json"]'); await p.waitForTimeout(500);
  let sv = await p.evaluate(()=>window.__saves.at(-1)); console.log('file:', sv.name, '| toast:', await toast());
  const j = JSON.parse(sv.data); console.log('format:', j.format, j.version, '| maps:', j.maps.length, '| template:', j.maps[0].template, '| color kept:', j.maps[0].tree.children[0].color);
  { const j = JSON.parse(sv.data); j.maps[0].title += ' (نسخة)'; fs.writeFileSync('imp/one.json', JSON.stringify(j)); } // importing an identical map is skipped now, so give the copy its own title
  // 2) import it back
  await p.setInputFiles('#fileIn', 'imp/one.json'); await p.waitForTimeout(700);
  console.log('after import:', (await maps()).join(' | '), '| toast:', await toast());
  const same = await p.evaluate(()=>{ const l=JSON.parse(localStorage.getItem('zakerati.v2.local')); const ms=Object.values(l.maps); return JSON.stringify(ms[0].tree)===JSON.stringify(ms[1].tree); });
  console.log('round-trip identical tree:', same);
  // 3) library: export all, then import the bundle
  await p.click('#bBrand'); await p.waitForTimeout(400); await p.screenshot({ path:'shots/imp-lib.png' });
  await p.click('#libExpAll'); await p.waitForTimeout(300);
  sv = await p.evaluate(()=>window.__saves.at(-1)); console.log('bundle:', sv.name, JSON.parse(sv.data).maps.length, 'maps | toast:', await toast());
  { const j = JSON.parse(sv.data); j.maps.forEach(m => { m.title += ' (ب)'; }); fs.writeFileSync('imp/all.json', JSON.stringify(j)); }
  await p.setInputFiles('#fileIn', 'imp/all.json'); await p.waitForTimeout(700);
  console.log('after bundle import:', (await maps()).length, 'maps | toast:', await toast());
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  // 4) hostile / odd files
  const deep = (n)=>{ let o={text:'leaf',children:[]}; for(let i=0;i<n;i++) o={text:'d'+i,children:[o]}; return o; };
  const evil = { format:'zakerati', version:2, maps:[{ title:'<img src=x onerror=alert(1)>', template:'nope', tree:{ id:'root', text:'<b>x</b><img src=x onerror=alert(2)>', color:99, children:[ {id:'root',text:'dup root',color:2,collapsed:true,children:[]}, {id:'a',text:'ok',children:[]}, {id:'a',text:'dup id',children:[]}, 'junk', null, {text:'x'.repeat(5000),desc:'d'.repeat(9000),children:[]} ] } }, { tree: deep(100) } ] };
  fs.writeFileSync('imp/evil.json', JSON.stringify(evil));
  fs.writeFileSync('imp/garbage.json', 'this is not json {{{');
  fs.writeFileSync('imp/wrong.json', JSON.stringify({hello:'world'}));
  fs.writeFileSync('imp/bare.json', JSON.stringify({text:'شجرة مجردة',children:[{text:'فرع'}]}));
  for (const f of ['garbage','wrong']) { await p.setInputFiles('#fileIn', `imp/${f}.json`); await p.waitForTimeout(500); console.log(f, '->', await toast(), '| maps:', (await maps()).length); }
  await p.setInputFiles('#fileIn', 'imp/bare.json'); await p.waitForTimeout(600); console.log('bare ->', await toast(), '| current root:', await p.locator('.tn.lv0').textContent());
  await p.setInputFiles('#fileIn', 'imp/evil.json'); await p.waitForTimeout(800);
  const stats = await p.evaluate(()=>{ const l=JSON.parse(localStorage.getItem('zakerati.v2.local')); const ms=Object.values(l.maps).slice(-2); const depth=n=>1+Math.max(0,...(n.children||[]).map(depth)); const cnt=n=>1+(n.children||[]).reduce((a,c)=>a+cnt(c),0); return ms.map(m=>({title:m.title,tpl:m.template,depth:depth(m.tree),count:cnt(m.tree),rootText:m.tree.text.slice(0,30), kids:(m.tree.children||[]).map(c=>c.id.slice(0,5)+':'+c.text.length+':'+(c.color??'-')+':'+(c.collapsed?'c':'')).join(',')})); });
  console.log(JSON.stringify(stats,null,1)); console.log('toast:', await toast());
  console.log('injected elements:', await p.evaluate(()=>document.querySelectorAll('#nodes img, #libBody img').length));
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
