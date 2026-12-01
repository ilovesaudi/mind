const { chromium } = require('playwright');
const TC = ['#E03131', '#F08C00', '#2F9E44', '#1971C2', '#7048E8', '#C2255C', '#0C8599', '#E8590C'];
const tagColor = t => { let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TC[h % TC.length]; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 760, height: 900 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  const maps = [['m1', 'الميزانية', ['مال', 'عاجل'], '#BFF2FF'], ['m2', 'فواتير الكهرباء', ['مال'], '#F7FF9C'], ['m3', 'رحلة الصيف', ['سفر', 'أسرة'], '#FFD6A8'], ['m4', 'أفكار مشاريع', ['أفكار', 'عمل', 'مال'], '#D9D3FF'], ['m5', 'قائمة الشراء', [], '#B9F0CE'], ['m6', 'ملاحظات اجتماع', ['عمل'], '#FFC9E6']];
  await p.evaluate(ms => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const k = (id, text) => ({ id, text, time: '', desc: '', children: [] }); l.maps = {};
    ms.forEach(([id, t, tags, nc], i) => { l.maps[id] = { id, title: t, template: ['radial', 'tree', 'cork', 'radial', 'tree', 'radial'][i], palette: 'default', tree: k('root', t), folder: '', tags, nc, updatedAt: Date.now() - i * 1000, dirty: false, synced: false }; }); l.current = 'm1'; l.folders = []; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, maps);
  await p.reload(); await p.waitForTimeout(2500); await p.click('#bBrand'); await p.waitForTimeout(500); await p.click('[data-lv="grid"]'); await p.waitForTimeout(300);
  const info = Object.fromEntries(maps.map(m => [m[0], m[2].map(t => [t, tagColor(t)])]));
  const variant = async (name, css, fn) => {
    await p.evaluate(({ css, fn, info }) => { document.querySelectorAll('#mockcss,.mk').forEach(e => e.remove()); const st = document.createElement('style'); st.id = 'mockcss'; st.textContent = css; document.head.append(st);
      document.querySelectorAll('.nbk[data-open]').forEach(c => { const tags = info[c.dataset.open] || []; const h = (new Function('c', 'tags', fn))(c, tags); }); }, { css, fn, info });
    await p.waitForTimeout(200); await p.locator('#shLib').screenshot({ path: `/tmp/mark_${name}.png` });
  };
  // A: coloured bookmark tabs hanging on the top edge
  await variant('A', `.nbk{overflow:visible}.mk-tabs{position:absolute;top:-9px;inset-inline-start:14px;display:flex;gap:5px;pointer-events:none}.mk-tab{width:15px;height:21px;background:var(--tc);clip-path:polygon(0 0,100% 0,100% 100%,50% 72%,0 100%);filter:drop-shadow(0 1px 0 rgba(0,0,0,.2))}`,
    `if(!tags.length)return;const d=document.createElement('div');d.className='mk mk-tabs';tags.slice(0,3).forEach(([t,col])=>{const i=document.createElement('i');i.className='mk-tab';i.style.setProperty('--tc',col);i.title='#'+t;d.append(i)});c.append(d);`);
  // B: small coloured tag pills at the bottom
  await variant('B', `.mk-pills{display:flex;flex-wrap:wrap;gap:4px;margin-top:2px;pointer-events:none}.mk-pill{display:inline-flex;align-items:center;gap:4px;font:700 10.5px system-ui;padding:2px 7px;border-radius:999px;background:rgba(255,255,255,.65);color:#1d1a10}.mk-pill::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--tc)}`,
    `if(!tags.length)return;const d=document.createElement('div');d.className='mk mk-pills';tags.slice(0,3).forEach(([t,col])=>{const i=document.createElement('span');i.className='mk-pill';i.style.setProperty('--tc',col);i.textContent=t;d.append(i)});c.querySelector('.nbm').before(d);`);
  // C: coloured side strip made of one segment per tag
  await variant('C', `.nbk{overflow:hidden}.mk-strip{position:absolute;top:0;bottom:0;inset-inline-start:0;width:8px;display:flex;flex-direction:column;pointer-events:none}.mk-strip i{flex:1;background:var(--tc)}`,
    `if(!tags.length)return;const d=document.createElement('div');d.className='mk mk-strip';tags.slice(0,3).forEach(([t,col])=>{const i=document.createElement('i');i.style.setProperty('--tc',col);d.append(i)});c.append(d);`);
  console.log('ok'); await b.close();
})();
