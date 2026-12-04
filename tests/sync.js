const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const store = {}; const pages=[]; let hangA=false; let failSet=null;
  const notify = async path => { const j=JSON.stringify(store[path]||{}); for (const pg of pages) await pg.evaluate(([p,j])=>window.__deliver&&window.__deliver(p,j),[path,j]).catch(()=>{}); };
  const init = (devName) => `
    (() => {
      const subs=[]; window.__dev='${devName}';
      const mk=o=>({docs:Object.entries(o).map(([id,d])=>({id,exists:true,data:()=>d,metadata:{}})),metadata:{fromCache:false,hasPendingWrites:false},docChanges:()=>[]});
      window.__deliver=(path,j)=>{ const o=JSON.parse(j); subs.filter(s=>s.path===path).forEach(s=>s.next(mk(o))); };
      const db={ collection:path=>({ doc:id=>({ set:async d=>{ if(window.__hang) await new Promise(r=>window.__release=r); if(window.__fail) throw {code:window.__fail}; await window.__bset(path,id,JSON.stringify(d)); }, delete:async()=>window.__bdel(path,id) }),
        onSnapshot:(next,err)=>{ subs.push({path,next}); window.__bsub(path).then(j=>next(mk(JSON.parse(j)))); return ()=>{}; } }) };
      const user={ id:async()=>'u_1', me:async()=>({id:'u_1',name:'سارة',avatarUrl:'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2242%22 height=%2242%22%3E%3Ccircle cx=%2221%22 cy=%2221%22 r=%2221%22 fill=%22%237C5CE0%22/%3E%3C/svg%3E'}) };
      window.claude={ use: async n => n==='user'?user: n==='db'?db: n==='downloads'?null:null };
    })();`;
  const mkDevice = async (name) => {
    const ctx = await b.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage(); pages.push(p);
    p.on('pageerror', e => errs.push(name+' '+e.message));
    await p.exposeFunction('__bset', async (path,id,j) => { (store[path] ||= {})[id]=JSON.parse(j); await notify(path); });
    await p.exposeFunction('__bdel', async (path,id) => { if(store[path]) delete store[path][id]; await notify(path); });
    await p.exposeFunction('__bsub', async path => JSON.stringify(store[path]||{}));
    await p.addInitScript(init(name));
    await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html') + '#edit'); await p.waitForTimeout(2600);
    return p;
  };
  const info = p => p.evaluate(() => { const l=JSON.parse(localStorage.getItem('zakerati.v2.u_1')); return { maps:Object.values(l.maps).map(m=>m.title+(m.dirty?'*':'')).join(' | '), cur:l.maps[l.current]?.title, status:document.querySelector('#sdot').className }; });
  const A = await mkDevice('A'); console.log('A boot:', JSON.stringify(await info(A)), '| cloud docs:', Object.keys(store['data/users/u_1']||{}).length);
  const B = await mkDevice('B'); await B.waitForTimeout(800); console.log('B boot (new device):', JSON.stringify(await info(B)));
  // B renames root of current map
  await B.locator('.tn.lv0').dblclick(); await B.waitForTimeout(300); await B.keyboard.press('Control+a'); await B.keyboard.type('عنوان من الجهاز B'); await B.keyboard.press('Enter'); await B.waitForTimeout(2500);
  console.log('after B edit -> A:', JSON.stringify(await info(A)), '| A sees on canvas:', await A.locator('.tn.lv0').textContent());
  // library sheet on A
  await A.click('#bBrand'); await A.waitForTimeout(500); await A.screenshot({ path:'shots/lib-A.png' });
  // new map on A, then B receives it
  await A.click('#libNew'); await A.waitForTimeout(900); await A.keyboard.type('خريطة جديدة من A'); await A.keyboard.press('Enter'); await A.waitForTimeout(2200); // a new map is kept once something is written in it
  console.log('A new map -> B:', JSON.stringify(await info(B)));
  // delete on B propagates to A
  await B.click('#bBrand'); await B.waitForTimeout(400);
  const rows = await B.locator('.mrow').count(); await B.locator('.mrow:not(.cur) [data-del]').first().click(); await B.locator('.mrow:not(.cur) [data-del]').first().click(); await B.waitForTimeout(2500);
  console.log('B rows', rows, '->', await B.locator('.mrow').count(), '| A:', JSON.stringify(await info(A)));
  // ---- folders + tags + relations sync between devices
  for (const k of Object.keys(store)) delete store[k];
  const A3 = await mkDevice('A3'); const B3 = await mkDevice('B3'); await B3.waitForTimeout(800);
  await A3.click('#bBrand'); await A3.waitForTimeout(400); await A3.locator('.mrow').first().locator('[data-org]').click(); await A3.waitForTimeout(300);
  await A3.fill('#orgNewF','مشروع س'); await A3.click('#orgNewFok'); await A3.fill('#orgTagIn','مهم'); await A3.click('#orgTagOk'); await A3.click('#orgDone'); await A3.waitForTimeout(2500);
  const fb = await B3.evaluate(()=>{ const l=JSON.parse(localStorage.getItem('zakerati.v2.u_1')); const m=Object.values(l.maps)[0]; return {folder:m.folder,tags:m.tags,folders:l.folders}; });
  console.log('folder/tags synced to B:', JSON.stringify(fb), '| meta doc in cloud:', JSON.stringify(store['data/users/u_1']['_meta']));
  await A3.keyboard.press('Escape'); await A3.waitForTimeout(300);
  await A3.locator('.tn.lv2:has-text("الهوية")').first().click(); await A3.click('#bTools'); await A3.click('[data-cmd="aRel"]'); await A3.locator('.tn.lv2:has-text("الخادم")').first().click(); await A3.waitForTimeout(400); await A3.click('#rDone'); await A3.waitForTimeout(2500);
  console.log('relation synced to B:', await B3.evaluate(()=>{ const l=JSON.parse(localStorage.getItem('zakerati.v2.u_1')); const m=Object.values(l.maps)[0]; return (m.tree.rels||[]).length; }), '| arrows on B canvas:', await B3.locator('#relsvg .relp').count());
  // ---- conflict test on a fresh pair
  for (const k of Object.keys(store)) delete store[k];
  const A2 = await mkDevice('A2'); const B2 = await mkDevice('B2'); await B2.waitForTimeout(800);
  console.log('pair:', JSON.stringify(await info(A2)), '||', JSON.stringify(await info(B2)));
  await A2.evaluate(()=>{ window.__hang=true; });
  await A2.locator('.tn.lv0').dblclick(); await A2.waitForTimeout(300); await A2.keyboard.press('Control+a'); await A2.keyboard.type('نسخة A'); await A2.keyboard.press('Enter'); await A2.waitForTimeout(1200);
  await B2.locator('.tn.lv0').dblclick(); await B2.waitForTimeout(300); await B2.keyboard.press('Control+a'); await B2.keyboard.type('نسخة B'); await B2.keyboard.press('Enter'); await B2.waitForTimeout(2500);
  console.log('conflict -> A2:', JSON.stringify(await info(A2)), '| toast:', await A2.locator('#toast').textContent());
  await A2.evaluate(()=>{ window.__hang=false; window.__release && window.__release(); }); await A2.waitForTimeout(3000);
  console.log('settled A2:', JSON.stringify(await info(A2)), '\n         B2:', JSON.stringify(await info(B2)));
  // ---- read-only account
  await A2.evaluate(()=>{ window.__fail='invalid_argument'; });
  await A2.locator('.tn.lv0').dblclick(); await A2.waitForTimeout(300); await A2.keyboard.press('Control+a'); await A2.keyboard.type('محلي فقط'); await A2.keyboard.press('Enter'); await A2.waitForTimeout(2500);
  console.log('readonly status:', await A2.evaluate(()=>document.querySelector('#sdot').className));
  await A2.click('#bBrand'); await A2.waitForTimeout(400); await A2.screenshot({ path:'shots/lib-readonly.png' });
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
