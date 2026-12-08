// mockup: edge tabs (scratch pad + calculator) sliding in from the map's edge
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const CSS = `<style>
.et{position:fixed;left:0;z-index:40;display:flex;flex-direction:column;gap:8px;direction:rtl;font-family:var(--font)}
.et .tab{width:34px;height:64px;border:1px solid var(--line);border-left:0;border-radius:0 14px 14px 0;background:var(--surface);color:var(--ink);box-shadow:2px 3px 12px rgba(0,0,0,.14);display:flex;align-items:center;justify-content:center}
.et .tab.on{background:var(--accent);color:#fff;border-color:var(--accent)}
.etp{box-sizing:border-box;position:fixed;left:0;z-index:39;width:318px;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-left:0;border-radius:0 22px 22px 0;box-shadow:6px 8px 34px rgba(0,0,0,.28);direction:rtl;font-family:var(--font);padding:14px 16px 16px 16px}
.etp h5{margin:0 0 10px;font-size:15px;display:flex;align-items:center;gap:8px}.etp h5 small{margin-inline-start:auto;color:var(--muted);font-weight:500;font-size:12px}
.etp .pad{width:100%;box-sizing:border-box;height:250px;border:1px dashed var(--line);border-radius:14px;background:repeating-linear-gradient(transparent,transparent 31px,var(--line) 32px);background-position:0 8px;padding:6px 12px;font:16px/32px var(--font);color:var(--ink);white-space:pre-wrap;overflow:hidden}
.etp .ft{display:flex;gap:8px;margin-top:10px;font-size:12.5px;color:var(--muted);align-items:center}
.etp .ft b{margin-inline-start:auto;font-weight:600;border:1px solid var(--line);border-radius:999px;padding:5px 11px;color:var(--ink)}
.disp{border:1px solid var(--line);border-radius:14px;padding:8px 14px;background:var(--bg);text-align:left;direction:ltr}.disp small{display:block;color:var(--muted);font-size:13px;height:18px}.disp div{font:700 34px var(--font)}
.keys{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px;direction:ltr}
.keys i{font-style:normal;height:46px;border-radius:12px;border:1px solid var(--line);display:flex;align-items:center;justify-content:center;font:700 19px var(--font);background:var(--bg)}
.keys i.op{background:var(--accent-soft);color:var(--accent)}.keys i.eq{background:var(--accent);color:#fff;border-color:var(--accent)}
.ins{margin-top:10px;display:flex;justify-content:center;align-items:center;gap:8px;height:42px;border-radius:12px;border:1px solid var(--accent);color:var(--accent);font:700 14.5px var(--font)}
.cap{position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:60;background:var(--ink);color:var(--bg);font:600 15px var(--font);padding:10px 16px;border-radius:14px;direction:rtl;max-width:92%;text-align:center;line-height:1.6}
</style>`;
const I = { note: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 11h8M8 15h5"/>', calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7h8M8 12h2M12 12h4M8 16h2M12 16h4"/>' };
const ic = (k, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg>`;
(async () => {
  const b = await chromium.launch(); const url = 'file://' + path.resolve(__dirname, '../site/index.html') + '#edit'; const shots = [];
  const shot = async (mode, cap, out) => {
    const c = await b.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1.2, isMobile: true, hasTouch: true }); const p = await c.newPage(); await p.goto(url); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
    await p.evaluate(({ CSS, mode, cap, ic1, ic2 }) => {
      document.body.insertAdjacentHTML('beforeend', CSS);
      const top = Math.round(window.innerHeight * 0.36);
      const et = document.createElement('div'); et.className = 'et'; et.style.top = top + 'px';
      et.innerHTML = `<div class="tab ${mode === 'pad' ? 'on' : ''}">${ic1}</div><div class="tab ${mode === 'calc' ? 'on' : ''}">${ic2}</div>`;
      document.body.appendChild(et);
      if (mode !== 'none') {
        const pn = document.createElement('div'); pn.className = 'etp'; pn.style.top = (top - 6) + 'px';
        pn.innerHTML = mode === 'pad'
          ? `<h5>${ic1} خربشة<small>تُحفظ تلقائياً</small></h5><div class="pad">احجز قاعة الاجتماع
- مقارنة أسعار الشاشات
- سؤال الشيخ عن النص
الميزانية تقريباً ٤٥٠٠٠
فكرة: تطبيق للأذان مع تذكير الورد
اتصل بمصمم الشعار ←</div><div class="ft"><span>7 أسطر · 112 كلمة</span><b>مسح</b></div>`
          : `<h5>${ic2} حاسبة<small>تنطوي إذا لمستَ الخريطة</small></h5><div class="disp"><small>1,250 × 36</small><div>45,000</div></div><div class="keys"><i class="op">C</i><i class="op">±</i><i class="op">%</i><i class="op">÷</i><i>7</i><i>8</i><i>9</i><i class="op">×</i><i>4</i><i>5</i><i>6</i><i class="op">−</i><i>1</i><i>2</i><i>3</i><i class="op">+</i><i>0</i><i>.</i><i>⌫</i><i class="eq">=</i></div><div class="ins">＋ أدرج الناتج كعقدة</div>`;
        document.body.appendChild(pn); et.style.left = '318px';
      }
      const n = document.createElement('div'); n.className = 'cap'; n.innerHTML = cap; document.body.appendChild(n);
    }, { CSS, mode, cap, ic1: ic('note'), ic2: ic('calc') });
    await p.waitForTimeout(300); await p.screenshot({ path: out }); await c.close(); shots.push([cap, out]);
  };
  await shot('none', 'منطوية: لسانان صغيران على حافة الخريطة لا يزاحمانها', '/tmp/et1.png');
  await shot('pad', 'لمس لسان الخربشة: تنزلق مساحة نص حر', '/tmp/et2.png');
  await shot('calc', 'لسان الحاسبة + «أدرج الناتج كعقدة»', '/tmp/et3.png');
  await b.close();
  const html = `<body style="margin:0;background:#E9ECF2;padding:16px;display:flex;gap:16px;justify-content:center">${shots.map(([t, f]) => `<img src="file://${f}" style="width:480px;border-radius:14px;box-shadow:0 4px 20px rgba(0,0,0,.2)">`).join('')}</body>`;
  fs.writeFileSync('/tmp/et_all.html', html);
  const b2 = await chromium.launch(); const c2 = await b2.newContext({ viewport: { width: 1560, height: 780 } }); const p2 = await c2.newPage(); await p2.goto('file:///tmp/et_all.html'); await p2.waitForTimeout(700); await p2.screenshot({ path: '/tmp/edgetabs_mock.png' }); await b2.close();
})();
