const { chromium, devices } = require('playwright'); const fs=require('fs');
(async () => {
  const b = await chromium.launch(); const errs=[];
  for (const [label, opts, tpl] of [['desk',{ viewport:{width:1100,height:760}, colorScheme:'dark' },'radial'],['ipad',{ ...devices['iPad (gen 7)'] },'snake']]) {
    const ctx = await b.newContext(opts);
    await ctx.addInitScript(() => { window.__saves=[]; window.claude = { use: async n => n==='downloads' ? { save: async o => { let d=o.data; if (d instanceof Blob) d = await new Promise(r=>{const f=new FileReader(); f.onload=()=>r(f.result); f.readAsDataURL(d);}); else d='TEXT:'+d; window.__saves.push({name:o.filename,data:d}); } } : null }; });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(label+' '+e.message)); p.on('dialog', d => { errs.push('DIALOG'); d.dismiss(); });
    await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
    if (tpl!=='radial'){ await p.click('#bTpl'); await p.waitForTimeout(250); await p.click('[data-tab="tl"]'); await p.click(`[data-tpl="${tpl}"]`); await p.waitForTimeout(900); }
    await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(400);
    if (label==='desk') await p.screenshot({ path:'shots/exp-sheet.png' });
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const ids=['png','pdfa4','pdf','md','csv','json'];
    for (let i=0;i<ids.length;i++) {
      await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300);
      await p.click(`[data-exp="${ids[i]}"]`); await p.waitForFunction(n=>window.__saves.length>=n, i+1, {timeout:20000}); await p.waitForTimeout(250);
    }
    const saves = await p.evaluate(()=>window.__saves);
    for (const s of saves) { const f=`out/${label}-${s.name.replace(/[^A-Za-z0-9._-]/g,'_')}`; if (s.data.startsWith('TEXT:')) fs.writeFileSync(f, s.data.slice(5)); else fs.writeFileSync(f, Buffer.from(s.data.split(',')[1],'base64')); console.log(label, f, fs.statSync(f).size); }
    await ctx.close();
  }
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
