const { chromium } = require('playwright'); const fs=require('fs');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const ctx = await b.newContext({ viewport: { width: 1000, height: 760 } });
  await ctx.addInitScript(() => { window.__saves=[]; window.claude = { use: async n => n==='downloads' ? { save: async o => { window.__saves.push({name:o.filename,data:String(o.data)}); } } : null }; });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { errs.push('DIALOG'); d.dismiss(); });
  await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  const L = () => p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('zakerati.v2.local')).maps).map(m=>m.title+'|'+(m.folder||'-')+'|'+(m.tags||[]).join(',')));
  // import a few maps -> they land in an automatic folder
  await p.setInputFiles('#fileIn', ['xm_test/zen.xmind','xm_test/legacy-go.xmind','xm_test/outline.opml']); await p.waitForTimeout(1200);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.click('#bBrand'); await p.waitForTimeout(500);
  console.log('folders chips:', (await p.locator('#libFolders').textContent()).replace(/\s+/g,' '));
  // create a folder and organise first row
  await p.click('#libAddF'); await p.fill('#libFN','عمل'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  console.log('active folder bar:', (await p.locator('.folderbar').textContent()).replace(/\s+/g,' '), '| rows now:', await p.locator('.mrow').count());
  await p.click('#libFolders [data-fold=""]'); await p.waitForTimeout(200);
  await p.locator('.mrow').first().locator('[data-org]').click(); await p.waitForTimeout(400);
  await p.click('#orgFolders [data-ofold="عمل"]'); await p.fill('#orgTagIn','مهم, عاجل'); await p.keyboard.press('Enter'); await p.fill('#orgTagIn','مراجعة'); await p.click('#orgTagOk'); await p.waitForTimeout(300);
  await p.screenshot({path:'shots/fold-org.png'});
  await p.click('#orgDone'); await p.waitForTimeout(400);
  console.log('store:', (await L()).join(' ;; '));
  // filter by folder and by tag
  await p.click('#libFolders [data-fold="عمل"]'); await p.waitForTimeout(200); console.log('rows in folder عمل:', await p.locator('.mrow').count());
  await p.click('#libFolders [data-fold=""]'); await p.click('[data-tag="مهم"]'); await p.waitForTimeout(200); console.log('rows with tag مهم:', await p.locator('.mrow').count());
  await p.fill('#libQ','عاجل'); await p.waitForTimeout(300); console.log('search by tag text:', await p.locator('.mrow').count());
  await p.fill('#libQ',''); await p.click('[data-tag="مهم"]'); await p.screenshot({path:'shots/fold-lib.png'});
  // rename + delete folder
  await p.click('#libFolders [data-fold="عمل"]'); await p.click('#libFRen'); await p.fill('#libFN','عمل ٢'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  console.log('after rename:', (await L()).filter(x=>x.includes('عمل')).join(' ;; '));
  await p.click('#libFDel'); await p.click('#libFDel'); await p.waitForTimeout(300); console.log('after delete folder:', (await L()).filter(x=>x.includes('مهم')).join(' ;; '));
  // export carries folder/tags
  await p.click('#libExpAll'); await p.waitForTimeout(300); const j=JSON.parse(await p.evaluate(()=>window.__saves.at(-1).data)); console.log('export keys:', Object.keys(j.maps[0]).join(','));
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
