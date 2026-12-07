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
  const A = await mkDevice('A'); await A.waitForTimeout(800);
  await A.tap('#nodes .tn.lv1 >> nth=0').catch(async () => A.click('#nodes .tn.lv1 >> nth=0')); await A.waitForTimeout(300);
  await A.click('#bTools'); await A.waitForTimeout(300); await A.click('[data-tool="sub"]'); await A.click('[data-subnew]'); await A.waitForTimeout(1200);
  await A.click('#nbBack'); await A.waitForTimeout(2500);
  const docs = store['data/users/u_1'] || {}; console.log('cloud docs:', Object.entries(docs).map(([id, d]) => id + ':' + d.title + ' par=' + JSON.stringify(d.par)).join(' | '));
  const B = await mkDevice('B'); await B.waitForTimeout(1500);
  console.log('B local:', JSON.stringify(await B.evaluate(() => Object.values(JSON.parse(localStorage.getItem('zakerati.v2.u_1')).maps).map(m => [m.title, m.par && m.par.m]))));
  await B.click('#bClose').catch(() => {}); await B.waitForTimeout(600);
  console.log('B home sub chips:', await B.locator('[data-hsub]').count(), 'B cards:', await B.locator('#home .nbk[data-hmap]').count());
  await B.setViewportSize({ width: 1440, height: 900 }); await B.waitForTimeout(500); await B.evaluate(() => { const h = document.querySelector('[data-hg]'); if (h && h.getAttribute('aria-expanded') !== 'true') h.click(); }); await B.waitForTimeout(400); await B.screenshot({ path: '/tmp/desk_home.png' });
  await B.click('[data-hopen]'); await B.waitForTimeout(600); await B.screenshot({ path: '/tmp/desk_lib.png' });
  // legacy doc without par (written by an older version) at the same timestamp: the device that has the link must repair the cloud copy
  const k = 'data/users/u_1'; Object.values(store[k]).forEach(d => { delete d.par; });
  console.log('stripped:', Object.values(store[k]).map(d => d.title + ' par=' + JSON.stringify(d.par)).join(' | '));
  await A.reload(); await A.waitForTimeout(3500);
  console.log('after A reload cloud:', Object.values(store[k]).map(d => d.title + ' par=' + JSON.stringify(d.par)).join(' | '));
  console.log('errors', errs);
  await b.close();
})();
