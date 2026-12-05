// mockup: sub-maps on the coloured-cards (home) screen — two ideas
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const CSS = `<style>
.nbk.sub{min-height:92px;border-style:dashed;margin-inline-start:0;opacity:.96}
.nbk.sub b{font-size:14px}.nbk.sub .nbup{font-size:11px;color:#3a3a3a;opacity:.85;display:block}
.smchip{align-self:flex-start;margin:2px 0 4px;display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;background:rgba(255,255,255,.75);color:#1d1a10;font:700 12px var(--font);border:0;z-index:2}
.smchip svg{flex:none}.smchip .car{transition:transform .15s}
.sm-pop{position:absolute;z-index:30;min-width:230px;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:16px;box-shadow:0 12px 32px rgba(0,0,0,.35);padding:8px;font-family:var(--font);direction:rtl}
.sm-pop h4{margin:4px 8px 6px;font-size:13px;color:var(--muted);font-weight:600}.sm-pop div{display:flex;align-items:center;gap:8px;padding:10px 10px;border-radius:10px;font-size:15px;font-weight:600}.sm-pop div:hover{background:var(--accent-soft)}
.sm-pop small{color:var(--muted);font-weight:400;margin-inline-start:auto;font-size:12px}
.sm-note{position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:50;background:var(--ink);color:var(--bg);font:600 15px var(--font);padding:10px 16px;border-radius:14px;direction:rtl;max-width:92%;text-align:center;line-height:1.6}
</style>`;
(async () => {
  const b = await chromium.launch(); const url = 'file://' + path.resolve(__dirname, '../site/index.html') + '#edit'; const shots = [];
  const open = async () => {
    const c = await b.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1.2, isMobile: true, hasTouch: true }); const p = await c.newPage(); await p.goto(url); await p.waitForTimeout(1800);
    await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const cols = ['#FFD6A8', '#FFC9C9', '#BFF2FF', '#B9F0CE', '#D9D3FF'], names = ['تطبيق الإذان', 'شاشات اعلانية', 'الميزانية', 'خريطة افكار'];
      m.folder = 'خطط 2027'; m.nc = cols[0]; m.title = 'الافكار والبرامج'; m.tree.text = m.title; names.forEach((t, i) => { const r = JSON.parse(JSON.stringify(m)); r.id = 'mx' + i; r.title = t; r.tree.text = t; r.nc = cols[i + 1]; r.ct = r.updatedAt = Date.now() - (i + 1) * 3600e3; l.maps['mx' + i] = r; });
      l.folders = ['خطط 2027']; l.foldersT = Date.now(); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); sessionStorage.setItem('zakerati.view', 'home'); });
    await p.reload(); await p.waitForTimeout(1500); await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
    await p.evaluate(() => { const h = document.querySelector('[data-hg]'); if (h && h.getAttribute('aria-expanded') !== 'true') h.click(); }); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector('.hm-groups').scrollIntoView({ block: 'start' })); await p.waitForTimeout(300);
    return p;
  };
  const NEST = '<rect x="3" y="3" width="18" height="18" rx="3"/><rect x="7" y="8" width="10" height="9" rx="2"/>';
  const prep = (p, mode) => p.evaluate(({ CSS, NEST, mode }) => {
    document.body.insertAdjacentHTML('beforeend', CSS);
    const grid = document.querySelector('.hm-groups .lgb.nbgrid'), cards = [...grid.querySelectorAll('.nbk')];
    const par = cards.find(c => /تطبيق الإذان/.test(c.textContent)) || cards[0];
    const ic = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${NEST}</svg>`;
    const meta = par.querySelector('.nbm span'); if (meta) meta.textContent = '14 عقدة · خطط 2027';
    const chip = document.createElement('button'); chip.type = 'button'; chip.className = 'smchip';
    par.style.position = 'relative';
    if (mode === 1) {
      chip.innerHTML = ic + '<span>2 فرعية</span><svg class="car" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>'; par.insertBefore(chip, par.querySelector('.nbm'));
      const subs = [['الادعية والزيارات', '55 عقدة · تقويم'], ['القران الكريم', '8 عقد · كانبان']];
      let after = par; subs.forEach(([t, m]) => { const s = par.cloneNode(false); s.className = 'nbk sub'; s.style.cssText = par.style.cssText; s.removeAttribute('data-hmap'); s.innerHTML = `<b>${t}</b><span class="nbup">↳ تطبيق الإذان</span><span class="nbm"><span>${m}</span></span>`; after.after(s); after = s; });
      const n = document.createElement('div'); n.className = 'sm-note'; n.innerHTML = 'الفكرة ١: الأبناء بطاقات أصغر بحدّ متقطع بجانب الأم (بلون الأم) — السهم يطويها ويفتحها'; n.style.display = 'none'; document.body.append(n);
    } else {
      chip.innerHTML = ic + '<span>2 فرعية</span>'; par.insertBefore(chip, par.querySelector('.nbm'));
      const r = chip.getBoundingClientRect(), pop = document.createElement('div'); pop.className = 'sm-pop'; pop.style.left = Math.max(8, r.left - 20) + 'px'; pop.style.top = (r.bottom + 6 + window.scrollY) + 'px';
      pop.innerHTML = `<h4>الخرائط الفرعية لـ «تطبيق الإذان»</h4><div>${ic}<span>الادعية والزيارات</span><small>55 عقدة</small></div><div>${ic}<span>القران الكريم</span><small>8 عقد</small></div><div style="color:var(--accent)"><span>فتح الخريطة الأم ‹</span></div>`; document.body.append(pop);
      const n = document.createElement('div'); n.className = 'sm-note'; n.innerHTML = 'الفكرة ٢: شارة فقط على بطاقة الأم؛ لمسها تفتح قائمة صغيرة بالأبناء، والشبكة تبقى نظيفة'; n.style.display = 'none'; document.body.append(n);
    }
  }, { CSS, NEST, mode });
  const clipOf = async p => { const r = await p.evaluate(() => { const g = document.querySelector('.hm-groups').getBoundingClientRect(); return { x: 0, y: Math.max(0, g.top - 40), w: window.innerWidth, h: Math.min(window.innerHeight - Math.max(0, g.top - 40), g.height + 260) }; }); return { x: r.x, y: r.y, width: r.w, height: r.h }; };
  let p = await open(); await prep(p, 1); await p.evaluate(() => window.scrollBy(0, 40)); await p.waitForTimeout(200); await p.screenshot({ path: '/tmp/sh1.png', clip: await clipOf(p) }); shots.push(['الفكرة ١: بطاقات الأبناء بجانب الأم', '/tmp/sh1.png']);
  p = await open(); await prep(p, 2); await p.evaluate(() => window.scrollBy(0, 40)); await p.waitForTimeout(200); await p.screenshot({ path: '/tmp/sh2.png', clip: await clipOf(p) }); shots.push(['الفكرة ٢: شارة + قائمة صغيرة', '/tmp/sh2.png']);
  await b.close();
  const html = `<body style="margin:0;background:#E9ECF2;font-family:system-ui;padding:18px"><div style="display:flex;gap:22px;justify-content:center">${shots.map(([t, f]) => `<div><div style="font:700 28px system-ui;direction:rtl;padding:6px 8px 12px;color:#1b1f2a">${t}</div><img src="file://${f}" style="width:940px;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.25)"></div>`).join('')}</div></body>`;
  fs.writeFileSync('/tmp/sh_all.html', html);
  const b2 = await chromium.launch(); const c2 = await b2.newContext({ viewport: { width: 2000, height: 700 } }); const p2 = await c2.newPage(); await p2.goto('file:///tmp/sh_all.html'); await p2.waitForTimeout(700); await p2.screenshot({ path: '/tmp/subhome_mock.png', fullPage: true }); await b2.close();
})();
