// mockup: sub-maps (parent and children) — library tree, node badge, path bar, tools card, export tree
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const SRC = fs.readFileSync(path.resolve(__dirname, '../src/zakerati.html'), 'utf8'); const ICTXT = SRC.slice(SRC.indexOf('const IC = {'), SRC.indexOf('const ic = (n, s = 22)'));
const NEST = '<rect x="3" y="3" width="18" height="18" rx="3"/><rect x="7" y="8" width="10" height="9" rx="2"/><path d="M12 11v3M10.5 12.5h3"/>';
const CSS = `<style>
.sm-ind{position:relative;margin-inline-start:0}
.sm-row{display:flex;align-items:center;gap:10px;background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:10px 12px;margin:0 0 8px;font-family:var(--font);color:var(--ink)}
.sm-row.l1{margin-inline-start:34px;position:relative}.sm-row.l2{margin-inline-start:68px;position:relative}
.sm-row.l1::before,.sm-row.l2::before{content:"";position:absolute;inset-inline-start:-22px;top:-12px;height:calc(50% + 12px);width:16px;border-inline-start:2px solid var(--line);border-bottom:2px solid var(--line);border-end-start-radius:10px}
.sm-th{width:58px;height:42px;border-radius:10px;background:var(--bg);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;color:var(--ink);flex:none}.sm-row.l1 .sm-th,.sm-row.l2 .sm-th{width:46px;height:34px}
.sm-meta{flex:1;min-width:0}.sm-meta b{display:block;font-size:16px}.sm-meta small{color:var(--muted);font-size:13px}
.sm-car{width:26px;height:26px;border-radius:8px;background:var(--bg);display:flex;align-items:center;justify-content:center;color:var(--muted);flex:none}
.sm-chip{font-size:12.5px;font-weight:700;padding:3px 9px;border-radius:999px;background:var(--accent-soft);color:var(--accent);white-space:nowrap}
.sm-chip.peer{background:rgba(112,72,232,.14);color:var(--rel)}
.sm-row.sub{border-style:dashed}
.sm-badge{position:fixed;z-index:500;display:flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;background:var(--accent);color:#fff;font:700 13px var(--font);box-shadow:0 4px 12px rgba(47,107,255,.4);direction:rtl}
.sm-tip{position:fixed;z-index:500;background:var(--ink);color:var(--bg);font:600 14px var(--font);padding:9px 14px;border-radius:12px;direction:rtl;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:300px;line-height:1.5}
.sm-path{position:fixed;left:50%;transform:translateX(-50%);top:70px;z-index:500;display:flex;align-items:center;gap:6px;background:var(--ink);color:var(--bg);padding:8px 8px 8px 14px;border-radius:999px;font:600 14px var(--font);direction:rtl;box-shadow:var(--shadow);white-space:nowrap}
.sm-path i{opacity:.5;font-style:normal}.sm-path b{background:rgba(255,255,255,.18);border-radius:999px;padding:4px 12px}.sm-path span{opacity:.8}.sm-path em{font-style:normal;background:rgba(255,255,255,.16);border-radius:999px;padding:5px 11px;font-size:13px}
.sm-tree{border:1px solid var(--line);border-radius:16px;padding:12px 14px;margin:0 0 12px;background:var(--bg);font-family:var(--font);direction:rtl}
.sm-tree h4{margin:0 0 8px;font-size:14px;color:var(--muted)}.sm-f{display:flex;align-items:center;gap:8px;padding:5px 0;font-size:15px;color:var(--ink)}.sm-f small{color:var(--muted);font-size:12.5px}.sm-f.i1{margin-inline-start:24px}.sm-f.i2{margin-inline-start:48px}
.sm-note{font-size:13.5px;color:var(--muted);margin:0 0 10px;line-height:1.6}
.sm-li{display:flex;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid var(--line);font-size:15px}.sm-li:last-child{border:0}.sm-li small{color:var(--muted);display:block;font-size:12.5px}.sm-li span{flex:1}.sm-li .cact{flex:none}
</style>`;
const initIcons = `const IC = new Function(ICTXT + '; return IC;')(); const ic = (n, s = 22) => '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + IC[n] + '</svg>';`;
(async () => {
  const b = await chromium.launch(); const url = 'file://' + path.resolve(__dirname, '../site/index.html') + '#edit'; const shots = [];
  const open = async () => { const c = await b.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1.2, isMobile: true, hasTouch: true }); const p = await c.newPage(); await p.goto(url); await p.waitForTimeout(1800);
    await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); l.maps[l.current].template = 'radial'; const m = l.maps[l.current]; const mk = (id, t) => { const r = JSON.parse(JSON.stringify(m)); r.id = id; r.title = t; r.tree.text = t; l.maps[id] = r; }; mk('m2', 'خطة التسويق'); mk('m3', 'دراسة الجدوى'); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }); await p.reload(); await p.waitForTimeout(2000);
    await p.addStyleTag({ content: '#hint,#toast{display:none!important}' }); return p; };
  const inject = (p, fn, arg) => p.evaluate(fn, Object.assign({ ICTXT, CSS, NEST }, arg || {}));
  // ---- A: library tree
  let p = await open(); await p.click('#bMenu'); await p.waitForTimeout(250); await p.click('#mLib'); await p.waitForTimeout(700);
  await inject(p, ({ ICTXT, CSS, NEST }) => {
    const IC = new Function(ICTXT + '; return IC;')(); const ic = (n, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;
    const th = '<svg viewBox="0 0 120 80" width="40" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><rect x="46" y="32" width="28" height="16" rx="8" fill="currentColor" stroke="none"/><path d="M46 40C34 40 38 21 25 21M46 40C34 40 38 59 25 59M74 40C86 40 82 21 95 21M74 40C86 40 82 59 95 59"/></svg>';
    const row = (lv, car, t, sub, chip, o = {}) => `<div class="sm-row ${lv ? 'l' + lv : ''}${lv ? ' sub' : ''}">${car ? `<span class="sm-car">${ic(car === 'o' ? 'down' : 'up', 16)}</span>` : (lv ? '' : '<span class="sm-car" style="opacity:0"></span>')}<span class="sm-th">${th}</span><span class="sm-meta"><b>${t}</b><small>${sub}</small></span>${chip || ''}</div>`;
    const html = CSS + row(0, 'o', 'إطلاق مشروعي', 'خريطة ذهنية · 22 عقدة · الآن', '<span class="sm-chip">3 فرعية</span>')
      + row(1, '', 'تحليل السوق', 'خريطة فرعية · 12 عقدة', '') + row(1, 'o', 'الميزانية', 'خريطة فرعية · 8 عقد', '<span class="sm-chip">1</span>') + row(2, '', 'الربع الأول', 'خريطة فرعية · 6 عقد', '')
      + row(0, 'c', 'خطة التسويق', 'كانبان · 18 عقدة · أمس', '<span class="sm-chip">2 فرعية</span>')
      + row(0, '', 'دراسة الجدوى', 'خريطة ذهنية · 22 عقدة · أمس', '<span class="sm-chip peer">🔗 مرتبطة بـ «إطلاق مشروعي»</span>');
    const ml = document.querySelector('#libBody .mlist'); ml.innerHTML = html;
    document.querySelector('#libCount').textContent = 'خرائطي (3 رئيسية · 5 فرعية)';
  });
  shots.push(['١ · المكتبة: الأم وأبناؤها', await (async () => { const f = '/tmp/sm_a.png'; await p.screenshot({ path: f }); return f; })()]);
  // ---- B: parent map with sub-map badge on a node
  p = await open(); await p.tap('#nodes .tn.lv1 >> nth=0'); await p.waitForTimeout(400);
  const bb = await p.locator('#nodes .tn.lv1').nth(0).boundingBox();
  await inject(p, ({ ICTXT, bb, CSS }) => {
    document.body.insertAdjacentHTML('beforeend', CSS);
    const IC = new Function(ICTXT + '; return IC;')(); const sv = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><rect x="7" y="8" width="10" height="9" rx="2"/></svg>`;
    const d = document.createElement('div'); d.className = 'sm-badge'; d.style.left = (bb.x + 4) + 'px'; d.style.top = (bb.y - 30) + 'px'; d.innerHTML = sv + '12'; document.body.append(d);
    const t = document.createElement('div'); t.className = 'sm-tip'; t.style.left = (bb.x - 160) + 'px'; t.style.top = (bb.y - 120) + 'px'; t.innerHTML = 'شارة «خريطة فرعية» وفيها عدد عقدها.<br>لمسها تفتح الخريطة الفرعية.'; document.body.append(t);
  }, { bb });
  shots.push(['٢ · الخريطة الأم: شارة على العقدة', await (async () => { const f = '/tmp/sm_b.png'; await p.screenshot({ path: f }); return f; })()]);
  // ---- C: sub-map with a path bar
  p = await open(); await inject(p, ({ CSS }) => {
    document.body.insertAdjacentHTML('beforeend', CSS + '<div class="sm-path"><em>↩ رجوع</em><span>إطلاق مشروعي</span><i>›</i><span>البحث</span><i>›</i><b>تحليل السوق</b></div>');
    document.querySelector('#tplName').textContent = 'خريطة ذهنية'; const t = document.querySelector('#nodes .tn.lv0 .t, #nodes .tn.lv0'); if (t) { const e = [...document.querySelectorAll('#nodes .tn.lv0 [data-title], #nodes .tn.lv0 .t')][0]; if (e) e.textContent = 'تحليل السوق'; }
  });
  shots.push(['٣ · الخريطة الفرعية: مسار الأم ‹ العقدة ‹ الفرعية', await (async () => { const f = '/tmp/sm_c.png'; await p.screenshot({ path: f }); return f; })()]);
  // ---- D: tools panel
  p = await open(); await p.tap('#nodes .tn.lv1 >> nth=0'); await p.waitForTimeout(300); await p.tap('#bTools'); await p.waitForTimeout(500);
  await inject(p, ({ ICTXT, CSS, NEST }) => {
    const IC = new Function(ICTXT + '; return IC;')(); const ic = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;
    const g = document.querySelector('#styBody .tgrid'); const first = g.querySelector('.tcard'); const nc = first.cloneNode(true); nc.dataset.tool = 'sub'; nc.className = 'tcard on'; nc.innerHTML = '<em></em><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + NEST + '</svg><span>خريطة فرعية</span>'; g.append(nc);
    g.querySelectorAll('.tcard.on').forEach(e => { if (e !== nc) e.classList.remove('on'); });
    const ed = document.querySelector('#toolEd'); if (ed) ed.remove();
    const mini = document.createElement('div'); mini.className = 'tmini'; mini.innerHTML = CSS + `<div class="t1"><span>خرائط فرعية لـ «البحث»</span><button type="button" class="cact">تم ✓</button></div>
      <div class="sm-li"><span style="flex:none;color:var(--accent)"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${NEST}</svg></span><span><b>تحليل السوق</b><small>12 عقدة · ذهنية</small></span><button type="button" class="cact">فتح</button></div>
      <div class="sm-li"><span style="flex:none;color:var(--accent)"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${NEST}</svg></span><span><b>المقابلات</b><small>8 عقد · كانبان</small></span><button type="button" class="cact">فتح</button></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;padding:10px 0 2px"><button type="button" class="cact">＋ خريطة فرعية جديدة</button><button type="button" class="cact">نقل فروع العقدة إلى خريطة فرعية</button></div>`;
    g.after(mini);
    const cm = [...document.querySelectorAll('#styBody [data-cmd="aMaps"] span')][0]; if (cm) cm.textContent = 'ربط بخريطة أخرى';
  });
  shots.push(['٤ · الأدوات: بطاقة «خريطة فرعية»', await (async () => { const f = '/tmp/sm_d.png'; await p.screenshot({ path: f }); return f; })()]);
  // ---- E: export sheet
  p = await open(); await p.click('#bMenu'); await p.waitForTimeout(250); await p.click('#mExp'); await p.waitForTimeout(600);
  await inject(p, ({ ICTXT, CSS }) => {
    const f = (c, t, s) => `<div class="sm-f ${c}"><span>${t.startsWith('d') ? '📁' : '📄'}</span><span>${t.slice(1)}</span><small>${s || ''}</small></div>`;
    const html = CSS + `<div class="sm-tree"><h4>هكذا يُحفظ الملف (النسخة الاحتياطية والتصدير)</h4>
      ${f('', 'dإطلاق مشروعي', '')}${f('i1', 'fإطلاق مشروعي.json', 'الخريطة الرئيسية')}${f('i1', 'dفرعيات', '')}${f('i2', 'fتحليل السوق.json', '')}${f('i2', 'fالميزانية.json', '')}${f('i2', 'dالميزانية ‹ فرعيات', '')}${f('i2', 'fالميزانية - الربع الأول.json', '')}</div>
      <p class="sm-note">الخريطة الرئيسية تُصدَّر مع خرائطها الفرعية معًا، وعند الاستيراد تعود كما كانت: أمّ وأبناؤها. وكذلك النسخ والتكرار والحذف.</p>`;
    const body = document.querySelector('#expBody'); body.insertAdjacentHTML('afterbegin', html);
  });
  shots.push(['٥ · التصدير والنسخ الاحتياطي', await (async () => { const f2 = '/tmp/sm_e.png'; await p.screenshot({ path: f2 }); return f2; })()]);
  await b.close();
  const html = `<body style="margin:0;background:#E9ECF2;font-family:system-ui;direction:ltr;padding:18px"><div style="display:grid;grid-template-columns:repeat(3,auto);gap:18px;justify-content:start">${shots.map(([t, f]) => `<div><div style="font:700 26px system-ui;direction:rtl;padding:6px 8px 12px;color:#1b1f2a">${t}</div><img src="file://${f}" style="height:900px;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.2)"></div>`).join('')}</div></body>`;
  fs.writeFileSync('/tmp/sm_all.html', html);
  const b2 = await chromium.launch(); const c2 = await b2.newContext({ viewport: { width: 2000, height: 1000 } }); const p2 = await c2.newPage(); await p2.goto('file:///tmp/sm_all.html'); await p2.waitForTimeout(700); await p2.screenshot({ path: '/tmp/sub_mock.png', fullPage: true }); await b2.close();
})();
