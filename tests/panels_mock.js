// mockup: brush (shape) / spanner (tools) / map-settings buttons with collapsible sections
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const SRC = fs.readFileSync(path.resolve(__dirname, '../src/zakerati.html'), 'utf8'); const ICTXT = SRC.slice(SRC.indexOf('const IC = {'), SRC.indexOf('const ic = (n, s = 22)'));
(async () => {
  const b = await chromium.launch(); const url = 'file://' + path.resolve(__dirname, '../site/index.html') + '#edit';
  const shots = [];
  for (const which of ['brush', 'tools', 'map']) {
    const c = await b.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true }); const p = await c.newPage();
    await p.goto(url); await p.waitForTimeout(1800);
    await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); l.maps[l.current].template = 'radial'; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }); await p.reload(); await p.waitForTimeout(2000);
    await p.tap('#nodes .tn >> nth=1'); await p.waitForTimeout(300);
    await p.evaluate(([which, ICTXT]) => {
      const IC = new Function(ICTXT + '; return IC;')(); const ic = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;
      const I = (n, s = 22) => ic(n, s), svg = (d, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
      const G = {
        note: svg('<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7"/>'), cal: svg('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'), text: svg('<path d="M4 6h16M4 12h10M4 18h14"/>'),
        bubble: svg('<path d="M4 5h16v11H11l-4 4v-4H4z"/>'), money: svg('<circle cx="12" cy="12" r="9"/><path d="M14.5 9.2c-.6-1-1.7-1.4-2.7-1.2-1.3.2-2 1.4-1 2.3 1 .8 3.4.7 3.5 2.4.1 1.5-1.8 2.2-3.1 1.7-.8-.3-1.3-.9-1.6-1.6M12 6v2M12 16v2"/>'),
        rel: svg('<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M7.5 16.4C11 14 13 10 16.5 7.6"/>'), sum: svg('<path d="M9 4C6 4 7.5 12 4.5 12 7.5 12 6 20 9 20M15 4c3 0 1.5 8 4.5 8-3 0-1.5 8-4.5 8"/>'), link2: svg('<circle cx="6" cy="12" r="2.4"/><circle cx="18" cy="6" r="2.4"/><circle cx="18" cy="18" r="2.4"/><path d="M8.2 11l7.6-3.8M8.2 13l7.6 3.8"/>'),
        mapg: svg('<circle cx="12" cy="12" r="3.2"/><circle cx="4.5" cy="6" r="1.9"/><circle cx="19.5" cy="6" r="1.9"/><circle cx="12" cy="20" r="1.9"/><path d="M9.5 10.2L5.8 7.2M14.5 10.2l3.7-3M12 15.2v3"/>', 24), stamp: svg('<path d="M8 4h8v7l3 4v2H5v-2l3-4zM5 21h14"/>'), face: svg('<circle cx="12" cy="12" r="9"/><path d="M8.5 14c1 1.6 2 2.2 3.5 2.2s2.5-.6 3.5-2.2M9 9.5h.01M15 9.5h.01"/>'), pic: I('image'), star: svg('<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z"/>'), todo: I('check'), chev: svg('<path d="M6 9l6 6 6-6"/>', 18)
      };
      document.querySelectorAll('#ncard,#hint,.toast').forEach(e => e.remove());
      const hb = (id) => document.querySelector(id); const bar = hb('#bTools'); let mapBtn = document.getElementById('bMapMock');
      if (!mapBtn) { mapBtn = bar.cloneNode(false); mapBtn.id = 'bMapMock'; mapBtn.innerHTML = G.mapg; mapBtn.setAttribute('aria-label', 'إعدادات الخريطة'); bar.after(mapBtn); }
      const act = { brush: '#bSty', tools: '#bTools', map: '#bMapMock' }[which]; ['#bSty', '#bTools', '#bMapMock'].forEach(s => { const e = hb(s); if (e) e.style.background = s === act ? 'var(--accent-soft)' : ''; if (e && s === act) e.style.color = 'var(--accent)'; });
      const css = `<style>.pm{position:fixed;right:10px;top:66px;width:420px;max-height:1090px;background:var(--surface);border:1px solid var(--line);border-radius:24px;box-shadow:0 18px 50px rgba(0,0,0,.28);z-index:400;direction:rtl;font-family:var(--font);color:var(--ink);overflow:hidden;display:flex;flex-direction:column}
        .pm h2{margin:0;font-size:19px}.pmh{display:flex;align-items:center;justify-content:space-between;padding:16px 20px 8px}.pmx{width:34px;height:34px;border-radius:50%;border:0;background:var(--chip,#F1F3F6);display:flex;align-items:center;justify-content:center}
        .pmb{padding:6px 16px 18px;overflow:hidden}.tabs2{display:flex;gap:4px;background:var(--chip,#EEF0F4);border-radius:14px;padding:4px;margin:6px 0 12px}.tabs2 b{flex:1;text-align:center;padding:9px 6px;border-radius:11px;font-size:15px;font-weight:600;color:var(--muted)}.tabs2 b.on{background:var(--surface);color:var(--ink);box-shadow:0 1px 4px rgba(0,0,0,.15)}
        .sch{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;color:var(--muted);font-size:14.5px;margin-bottom:10px}
        .acc{border:1px solid var(--line);border-radius:16px;margin-bottom:8px;overflow:hidden}.ah{display:flex;align-items:center;gap:10px;padding:13px 14px;font-size:15.5px;font-weight:700}.ah small{flex:1;font-weight:500;color:var(--muted);font-size:13.5px;text-align:left;direction:rtl;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-inline-start:6px}.ah .cv{color:var(--muted);display:flex}.acc.open .ah{background:var(--accent-soft)}.acc.open .cv{transform:rotate(180deg);color:var(--accent)}
        .ab{padding:10px 14px 14px;display:flex;flex-direction:column;gap:11px;font-size:14.5px}.ar{display:flex;align-items:center;gap:10px}.ar label{width:96px;color:var(--muted);font-size:14px;flex:none}.sg{display:flex;gap:4px;flex:1}.sg i{font-style:normal;flex:1;text-align:center;border:1px solid var(--line);border-radius:10px;padding:8px 4px;font-size:13.5px;font-weight:600}.sg i.on{background:var(--accent);border-color:var(--accent);color:#fff}
        .dots{display:flex;gap:7px}.dots i{width:24px;height:24px;border-radius:50%;display:block}.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.gb{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 2px 10px;border-radius:14px;background:var(--chip,#F3F4F7);font-size:12.5px;font-weight:600;text-align:center;line-height:1.3}.gb.dis{opacity:.4}.gb em{position:absolute;top:7px;right:10px;width:8px;height:8px;border-radius:50%;background:var(--accent)}
        .sec{font-size:13px;font-weight:700;color:var(--muted);margin:12px 4px 8px}.mini{margin-top:12px;border:1.5px solid var(--accent);border-radius:16px;padding:12px;background:var(--surface);box-shadow:0 6px 18px rgba(47,107,255,.15)}.mini .t1{display:flex;justify-content:space-between;font-weight:700;font-size:14.5px;margin-bottom:8px;color:var(--accent)}.mini .ta{border:1px solid var(--line);border-radius:10px;padding:10px;color:var(--muted);font-size:14px;min-height:54px}
        .tg2{width:46px;height:28px;border-radius:14px;background:#D6D9E0;position:relative;flex:none}.tg2::after{content:"";position:absolute;top:3px;right:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3)}.tg2.on{background:var(--accent)}.tg2.on::after{right:auto;left:3px}.lbl2{position:absolute;left:14px;top:10px;font-size:12.5px;color:var(--muted)}</style>`;
      const acc = (t, sum, body, open) => `<div class="acc${open ? ' open' : ''}"><div class="ah">${t}<small>${open ? '' : sum}</small><span class="cv">${G.chev}</span></div>${open ? `<div class="ab">${body}</div>` : ''}</div>`;
      const seg = (a, on) => `<div class="sg">${a.map((x, i) => `<i class="${i === on ? 'on' : ''}">${x}</i>`).join('')}</div>`;
      const gb = (g, t, o = {}) => `<div class="gb${o.dis ? ' dis' : ''}">${o.dot ? '<em></em>' : ''}${g}${t}</div>`;
      let title, body;
      if (which === 'brush') {
        title = 'الشكل';
        body = `<div class="tabs2"><b class="on">النص</b><b>زخارف</b></div>
          ${acc('الخط والتنسيق', 'الافتراضي · عريض', `<div class="ar"><label>الخط</label><div class="sg"><i style="flex:1;text-align:start;padding:8px 12px">الافتراضي (Plex Arabic) ⌄</i></div></div><div class="ar"><label>التنسيق</label><div class="sg"><i class="on" style="font-weight:900">B</i><i style="font-style:italic">I</i><i style="text-decoration:underline">U</i><i style="text-decoration:line-through">S</i></div></div><div class="ar"><label>الحجم</label><div class="sg"><i>−</i><i style="flex:2">تلقائي</i><i>+</i></div></div>`, 1)}
          ${acc('الألوان', 'النص · التظليل · الخلفية · العقدة', `<div class="ar"><label>لون النص</label><div class="dots"><i style="background:#0F1115"></i><i style="background:#C92A2A"></i><i style="background:#1C7ED6"></i><i style="background:#2B8A3E"></i><i style="background:#E8590C"></i></div></div><div class="ar"><label>لون العقدة</label><div class="dots"><i style="background:#13A3A5"></i><i style="background:#EA5F25"></i><i style="background:#D93C79"></i><i style="background:#7C5CE0"></i></div></div>`, 0)}
          ${acc('المحاذاة والشكل', 'وسط · مدوّر', '', 0)}${acc('ظل وإطار', 'بلا', '', 0)}`;
      } else if (which === 'tools') {
        title = 'الأدوات';
        body = `<div class="sec" style="margin-top:4px">إضافة للعقدة</div><div class="grid4">${gb(G.note, 'ملاحظة', { dot: 1 })}${gb(I('link'), 'رابط', { dot: 1 })}${gb(G.pic, 'صورة')}${gb(G.cal, 'تاريخ ووقت')}${gb(G.text, 'وصف')}${gb(G.bubble, 'وسيلة شرح')}${gb(G.todo, 'مهمة')}${gb(G.money, 'مبلغ')}</div>
          <div class="mini"><div class="t1"><span>ملاحظة</span><span>تم ✓</span></div><div class="ta">اكتب ملاحظة تظهر عند لمس العقدة…</div></div>
          <div class="sec">أوامر</div><div class="grid4">${gb(I('copy'), 'نسخ')}${gb(I('cut'), 'قص')}${gb(I('paste'), 'لصق', { dis: 1 })}${gb(I('sib'), 'تكرار')}${gb(G.rel, 'علاقة')}${gb(G.sum, 'ملخّص')}${gb(I('focus'), 'تركيز')}${gb(G.link2, 'ربط بخريطة')}</div>`;
      } else {
        title = 'إعدادات الخريطة';
        body = `<div class="sch">${I('search', 18)}<span>ابحث عن خيار… مثل: لون، خط، أعمدة</span></div>
          ${acc('الخطوط بين الفروع', 'منحنٍ · متصل · متوسط', `<div class="ar"><label>الشكل</label>${seg(['كالقالب', 'منحنٍ', 'زاوية', 'مستقيم'], 1)}</div><div class="ar"><label>النمط</label>${seg(['متصل', 'متقطع', 'منقط'], 0)}</div><div class="ar"><label>فروع ملوّنة</label><span class="tg2 on"></span></div>`, 1)}
          ${acc('خط الخريطة', 'الافتراضي', '', 0)}${acc('إعدادات القالب', 'لون الورق: متنوع · اللوح: فلين', '', 0)}${acc('المبالغ والمعادلات', 'Σ مخفي · ƒ مخفي', '', 0)}${acc('المهام', 'تصل النسبة إلى المستوى 2', '', 0)}${acc('وسائل الشرح', 'دائماً', '', 0)}
          <div class="sec">أدوات الخريطة</div><div class="grid4">${gb(I('search'), 'بحث')}${gb(G.text, 'تحرير كنص')}${gb(I('list'), 'ترقيم الفروع')}${gb(I('expand'), 'ملء الشاشة')}</div>`;
      }
      const d = document.createElement('div'); d.innerHTML = css + `<div class="pm"><div class="pmh"><h2>${title}</h2><button class="pmx">${I('x', 18)}</button></div><div class="pmb">${body}</div></div>`; document.body.append(d);
    }, [which, ICTXT]);
    await p.waitForTimeout(400); const f = `/tmp/pm_${which}.png`; await p.screenshot({ path: f }); shots.push(f); await c.close();
  }
  const c = await b.newContext({ viewport: { width: 2150, height: 1000 } }); const p = await c.newPage();
  fs.writeFileSync('/tmp/pm_all.html',`<body style="margin:0;background:#E9ECF2;display:flex;gap:18px;padding:18px;direction:ltr">${shots.map(f => `<img src="file://${f}" style="height:964px;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.2)">`).join('')}</body>`); await p.goto('file:///tmp/pm_all.html'); await p.waitForTimeout(600);
  await p.screenshot({ path: '/tmp/panels_mock.png', fullPage: true }); await b.close();
})();
