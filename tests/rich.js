const { chromium } = require('playwright'); const fs=require('fs');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const ctx = await b.newContext({ viewport: { width: 1000, height: 720 } });
  await ctx.addInitScript(() => { window.__saves=[]; window.claude = { use: async n => n==='downloads' ? { save: async o => { window.__saves.push({name:o.filename,data:String(o.data)}); } } : null }; });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { errs.push('DIALOG'); d.dismiss(); });
  await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html')); await p.waitForTimeout(2300);
  // open details of "البحث"
  await p.locator('.tn.lv1:has-text("البحث")').first().click(); await p.click('#bDet'); await p.waitForTimeout(400);
  await p.fill('#fNote','ملاحظة طويلة عن البحث\nسطر ثانٍ'); 
  await p.fill('#fLink','example.com/page'); console.log('link go:', await p.getAttribute('#fLinkGo','href'));
  await p.fill('#fLink','javascript:alert(1)'); console.log('bad link err:', await p.textContent('#fLinkErr'), '| kept:', await p.getAttribute('#fLinkGo','href'));
  await p.fill('#fLink','https://example.com/page');
  await p.click('[data-ico="p1"]'); await p.click('[data-ico="done"]'); await p.click('[data-ico="star"]');
  await p.setInputFiles('#imgIn','xm_test/photo.png'); await p.waitForTimeout(800);
  await p.click('.sw[data-c="#F59F00"]'); await p.waitForTimeout(200);
  await p.screenshot({ path:'shots/rich-details.png' });
  // scroll sheet to the bottom to view icon grid and colours
  await p.evaluate(()=>{ const sb=document.querySelector('#shDet .sh-b'); sb.scrollTop=sb.scrollHeight; }); await p.waitForTimeout(200); await p.screenshot({ path:'shots/rich-details2.png' });
  await p.click('#fDone'); await p.waitForTimeout(600);
  await p.screenshot({ path:'shots/rich-map.png' });
  const node = await p.evaluate(()=>{ const m=JSON.parse(localStorage.getItem('zakerati.v2.local')); const mm=Object.values(m.maps)[0]; const n=mm.tree.children[0]; return {color:n.color,icons:n.icons,link:n.link,note:n.note,img:(n.img||'').length,iw:n.iw,ih:n.ih}; });
  console.log('stored:', JSON.stringify(node));
  // custom colour through the popover
  await p.locator('.tn.lv1:has-text("التصميم")').first().click(); await p.click('#bColor'); await p.waitForTimeout(250);
  await p.locator('#cswsPop input[type=color]').evaluate(el=>{ el.value='#FFE066'; el.dispatchEvent(new Event('change',{bubbles:true})); }); await p.waitForTimeout(300);
  await p.screenshot({ path:'shots/rich-custom.png' });
  // other templates
  for (const t of ['snake','arc']) { await p.click('#bTpl'); await p.waitForTimeout(250); await p.click('[data-tab="tl"]'); await p.click(`[data-tpl="${t}"]`); await p.waitForTimeout(900); await p.screenshot({ path:`shots/rich-${t}.png` }); }
  // JSON export and re-import keeps everything, hostile data is dropped
  await p.click('#bMenu'); await p.click('#mExp'); await p.click('[data-exp="json"]'); await p.waitForFunction(()=>window.__saves.length>=1);
  const j = JSON.parse(await p.evaluate(()=>window.__saves[0].data)); const n0=j.maps[0].tree.children[0];
  console.log('export has:', Object.keys(n0).join(','));
  const evil = { format:'zakerati', version:1, maps:[{ tree:{ text:'x', children:[{text:'a',link:'javascript:alert(1)',img:'data:image/svg+xml;base64,PHN2Zz4=',icons:['p1','nope','p1'],color:'red',note:'<img src=x onerror=alert(1)>'},{text:'b',color:'#12ab34',link:'http://ok.example/'}] } }] };
  fs.writeFileSync('xm_test/evil2.json', JSON.stringify(evil));
  await p.keyboard.press('Escape'); await p.setInputFiles('#fileIn','xm_test/evil2.json'); await p.waitForTimeout(800);
  console.log('hostile import:', JSON.stringify(await p.evaluate(()=>{ const m=JSON.parse(localStorage.getItem('zakerati.v2.local')); const last=Object.values(m.maps).at(-1); return last.tree.children; })));
  console.log('injected img elements from note:', await p.evaluate(()=>document.querySelectorAll('img[src="x"]').length));
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
