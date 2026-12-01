const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  const T = Date.now(), D = 864e5;
  await p.evaluate(({ T, D }) => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const k = (id, text) => ({ id, text, time: '', desc: '', children: [{ id: id + 'a', text: 'فرع', time: '', desc: '', children: [] }] });
    const M = [['الميزانية', 'مال', 0, 'radial'], ['فواتير الكهرباء', 'مال', 1, 'tree'], ['ميزانية المنزل', 'مال', 3, 'radial'], ['الديون', 'مال', 9, 'tree'], ['رحلة الصيف', 'سفر', 2, 'radial'], ['حجوزات الفنادق', 'سفر', 8, 'tree'], ['أفكار مشاريع', 'أفكار', 4, 'cork'], ['كتب أريد قراءتها', 'أفكار', 20, 'radial'], ['قائمة الشراء', '', 6, 'tree'], ['ملاحظات اجتماع', '', 15, 'radial']];
    l.maps = {}; M.forEach(([t, f, age, tpl], i) => { const u = T - age * D; l.maps['m' + i] = { id: 'm' + i, title: t, template: tpl, palette: 'default', tree: k('root', t), folder: f, tags: [], nc: '', updatedAt: u, ct: u, dirty: false, synced: false }; }); l.current = 'm0'; l.folders = ['مال', 'سفر', 'أفكار']; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, { T, D });
  const p2 = await ctx.newPage(); await p2.goto('file://' + require('path').resolve(__dirname, '../site/index.html')); await p2.waitForTimeout(3000); await p.close(); var P = p2;
  const build = async (open) => {
    await P.evaluate(open => {
      document.querySelectorAll('.mkblk').forEach(e => e.remove());
      const hm = document.querySelector('.hm'); const heads = [...hm.querySelectorAll('.hm-h')]; const hF = heads.find(h => /المجلدات/.test(h.textContent)), hR = heads.find(h => /أحدث خرائطك/.test(h.textContent));
      const recentList = hR.nextElementSibling; const cards = [...recentList.querySelectorAll('.hm-map, .hm-mm')].length ? null : null;
      // hide the old blocks
      [hF, hF.nextElementSibling, hR, recentList].forEach(e => { e.style.display = 'none'; });
      const oneCard = recentList.children[0];
      const mkCard = (title, meta) => { const c = oneCard.cloneNode(true); const bb = c.querySelector('b'); if (bb) bb.textContent = title; const sm = c.querySelector('small'); if (sm) sm.textContent = meta; return c; };
      const wrap = document.createElement('div'); wrap.className = 'mkblk';
      const css = document.createElement('style'); css.textContent = `.mkblk{margin-top:6px}.mk-t{display:flex;align-items:center;gap:10px;margin:18px 0 10px}.mk-t h2{margin:0;font-size:19px}.mk-t span{color:var(--muted);font-size:13px}.mk-t .sp{margin-inline-start:auto;display:flex;gap:8px}.mk-t button{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:999px;padding:6px 13px;font:600 12.5px var(--font)}
.mk-sub{font:700 13px var(--font);color:var(--muted);margin:2px 2px 8px}
.mk-acc{border:1px solid var(--line);background:var(--surface);border-radius:18px;margin-bottom:10px;overflow:hidden}.mk-ah{display:flex;align-items:center;gap:12px;width:100%;border:0;background:transparent;color:var(--ink);padding:14px 16px;font:700 15.5px var(--font);text-align:start}.mk-ah .fi{width:36px;height:36px;border-radius:11px;background:color-mix(in srgb,var(--c) 18%,transparent);color:var(--c);display:flex;align-items:center;justify-content:center;font-size:18px}.mk-ah small{color:var(--muted);font-weight:500;font-size:12.5px;margin-inline-start:2px}.mk-ah .cv{margin-inline-start:auto;width:10px;height:10px;border-right:2.5px solid currentColor;border-bottom:2.5px solid currentColor;transform:rotate(135deg)}.mk-acc.open .cv{transform:rotate(45deg)}.mk-ab{padding:0 12px 12px}`; document.head.append(css);
      let h = `<div class="mk-t"><h2>خرائطي</h2><span>10 خرائط · 3 مجلدات</span><div class="sp"><button>توسيع الكل</button><button>+ مجلد</button></div></div><div class="mk-sub">الأحدث</div>`;
      wrap.innerHTML = h; const rl = document.createElement('div'); rl.className = 'hm-list'; [mkCard('الميزانية', 'قبل قليل'), mkCard('فواتير الكهرباء', 'أمس'), mkCard('رحلة الصيف', 'قبل يومين')].forEach(c => rl.append(c)); wrap.append(rl);
      const sub2 = document.createElement('div'); sub2.className = 'mk-sub'; sub2.style.marginTop = '16px'; sub2.textContent = 'المجلدات'; wrap.append(sub2);
      const G = [['مال', 4, [['الميزانية', 'قبل قليل'], ['فواتير الكهرباء', 'أمس'], ['ميزانية المنزل', 'قبل 3 أيام'], ['الديون', 'قبل 9 أيام']], 'var(--b0)', '💰'], ['سفر', 2, [['رحلة الصيف', 'قبل يومين'], ['حجوزات الفنادق', 'قبل 8 أيام']], 'var(--b1)', '✈️'], ['أفكار', 2, [['أفكار مشاريع', 'قبل 4 أيام'], ['كتب أريد قراءتها', 'قبل 20 يوماً']], 'var(--b2)', '💡'], ['بدون مجلد', 2, [['قائمة الشراء', 'قبل 6 أيام'], ['ملاحظات اجتماع', 'قبل 15 يوماً']], 'var(--muted)', '🗂️']];
      G.forEach(([n, c, ms, col, em], i) => { const a = document.createElement('section'); a.className = 'mk-acc' + (open === i ? ' open' : ''); a.innerHTML = `<button class="mk-ah" style="--c:${col}"><span class="fi">${em}</span><b>${n}</b><small>${c} خرائط</small><i class="cv"></i></button>`; if (open === i) { const body = document.createElement('div'); body.className = 'mk-ab'; const l = document.createElement('div'); l.className = 'hm-list'; ms.forEach(([t, m]) => l.append(mkCard(t, m))); body.append(l); a.append(body); } wrap.append(a); });
      hF.parentElement.insertBefore(wrap, hF);
    }, open);
    await P.waitForTimeout(300);
  };
  const shot = async (name) => { const hmEl = P.locator('#home'); await P.evaluate(() => document.querySelector('.mkblk').scrollIntoView({ block: 'start' })); await P.waitForTimeout(200); await hmEl.screenshot({ path: `/tmp/home_${name}.png` }); };
  await build(-1); await shot('collapsed'); await build(0); await shot('open');
  await b.close();
})();
