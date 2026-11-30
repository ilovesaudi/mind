const { chromium, devices } = require('playwright'); const fs=require('fs'), path=require('path');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const ctx = await b.newContext({ viewport: { width: 1000, height: 720 } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { errs.push('DIALOG'); d.dismiss(); });
  await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  const D='xm_test/';
  const maps = () => p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('zakerati.v2.local')).maps).map(m=>m.title+' ['+m.template+']'));
  const rows = () => p.evaluate(()=>[...document.querySelectorAll('#repBody .rrow, #repBody .rsum')].map(e=>e.textContent.replace(/\s+/g,' ').trim()));
  const doImport = async (files, shot) => { await p.setInputFiles('#fileIn', files.map(f=>D+f)); await p.waitForTimeout(1500); if (shot) await p.screenshot({path:`shots/${shot}.png`}); };
  // 1) single Zen file (2 sheets) -> two maps + warnings report
  await doImport(['zen.xmind'],'xm-zen');
  console.log('ZEN:', (await rows()).join('\n   '));
  // the first map's structure
  const t = await p.evaluate(()=>{ const l=JSON.parse(localStorage.getItem('zakerati.v2.local')); const m=Object.values(l.maps).find(x=>x.title.startsWith('إطلاق')); const f=n=>n.text+(n.collapsed?'[folded]':'')+(n.desc?'{'+n.desc.replace(/\n/g,'/')+'}':'')+(n.children?'('+n.children.map(f).join(', ')+')':''); return f(m.tree); });
  console.log('tree:', t);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  // 2) mixed batch
  await doImport(['zen-stored.xmind','legacy-go.xmind','legacy-icons.xmind','freemind.mm','outline.opml','raw-content.xml','raw-zen.json','junk.xmind','empty.xmind','enc.xmind','folder.zip'],'xm-batch');
  console.log('BATCH:', (await rows()).join('\n   '));
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  console.log('maps now:', (await maps()).length);
  // 3) bulk of 60
  const t0=Date.now(); await doImport(fs.readdirSync(D+'bulk').sort().map(f=>'bulk/'+f)); 
  await p.waitForSelector('#shRep.on',{timeout:30000}); console.log('bulk time ms:', Date.now()-t0);
  const r = await rows(); console.log('BULK:', r[0], '| rows:', r.length-1, '| sample:', r[1]);
  console.log('maps now:', (await maps()).length, '| storage bytes:', await p.evaluate(()=>localStorage.getItem('zakerati.v2.local').length));
  console.log('generic-root renamed:', (await maps()).filter(x=>x.startsWith('m00')||x.startsWith('m05')).join(' | '));
  await p.screenshot({path:'shots/xm-bulk.png'});
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
