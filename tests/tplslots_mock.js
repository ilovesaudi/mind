// mockup only: three "ready slots" templates (comparison table, habit tracker, day plan) drawn over the real app to preview the look
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '/tmp';
const CSS = `<style>
.mk{position:fixed;inset:64px 0 0 0;z-index:30;background:var(--bg);direction:rtl;font-family:var(--font);color:var(--ink);padding:18px 16px 84px;box-sizing:border-box;overflow:hidden}
.mk h2{margin:0 0 14px;text-align:center;font-size:24px}
.cap{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:60;background:var(--ink);color:var(--bg);font:600 15px var(--font);padding:10px 16px;border-radius:14px;direction:rtl;max-width:92%;text-align:center;line-height:1.6}
.box{border-radius:12px;padding:9px 10px;font-size:14.5px;line-height:1.4;border:1.5px solid var(--c);background:color-mix(in srgb,var(--c) 12%,var(--surface));min-height:22px}
.hd{background:var(--c);color:#fff;font-weight:700;text-align:center;border-color:var(--c)}
.rl{font-weight:700;border-color:var(--c);background:color-mix(in srgb,var(--c) 22%,var(--surface))}
.tbl{display:grid;gap:8px}
.tg2{display:inline-block;font-size:12px;color:var(--muted)}
.dot{width:100%;aspect-ratio:1;max-width:46px;margin:auto;border-radius:50%;border:2px solid var(--line);display:grid;place-items:center;font-weight:800;color:#fff;background:var(--surface)}
.dot.on{background:var(--c);border-color:var(--c)}
.prog{height:8px;border-radius:6px;background:var(--line);overflow:hidden}.prog i{display:block;height:100%;background:var(--c)}
.sec{border:1.5px solid var(--c);border-radius:16px;padding:10px;background:color-mix(in srgb,var(--c) 7%,var(--surface))}
.sec b.t{display:block;text-align:center;color:#fff;background:var(--c);border-radius:10px;padding:6px;margin-bottom:8px;font-size:15px}
.tm{display:grid;grid-template-columns:56px 1fr;gap:6px;margin-bottom:6px}.tm span{font-size:12.5px;color:var(--muted);text-align:center;padding-top:8px}
</style>`;
const A = '#2F6BFF', G = '#2e9e5b', O = '#EA5F25', P = '#8b5cf6', T = '#0e9aa7', R = '#d94a6a';
const compare = `<h2>أي جوال أشتري؟</h2>
<div class="tbl" style="grid-template-columns:96px repeat(4,minmax(0,1fr))">
 <div></div><div class="box hd" style="--c:${A}">السعر</div><div class="box hd" style="--c:${G}">الكاميرا</div><div class="box hd" style="--c:${O}">البطارية</div><div class="box hd" style="--c:${P}">الشاشة</div>
 <div class="box rl" style="--c:${T}">جوال أ</div><div class="box" style="--c:${A}">2,400</div><div class="box" style="--c:${G}">ممتازة</div><div class="box" style="--c:${O}">يومان</div><div class="box" style="--c:${P}">6.7"</div>
 <div class="box rl" style="--c:${R}">جوال ب</div><div class="box" style="--c:${A}">1,900</div><div class="box" style="--c:${G}">جيدة</div><div class="box" style="--c:${O}">يوم</div><div class="box" style="--c:${P}">6.1"</div>
 <div class="box rl" style="--c:${O}">جوال ج</div><div class="box" style="--c:${A}">1,500</div><div class="box" style="--c:${G}">عادية</div><div class="box" style="--c:${O}">يوم ونصف</div><div class="box" style="--c:${P}">6.5"</div>
 <div class="box rl" style="--c:${G}">+ خيار</div><div class="box" style="--c:${A};opacity:.45">＋</div><div class="box" style="--c:${G};opacity:.45">＋</div><div class="box" style="--c:${O};opacity:.45">＋</div><div class="box" style="--c:${P};opacity:.45">＋</div>
</div>
<p class="tg2" style="margin-top:14px">كل خانة عقدة تُحرَّر باللمس، ويمكن إضافة صف أو عمود بزر ＋</p>`;
const dn = ['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'];
const hab = (n, col, on) => `<div class="box rl" style="--c:${col}">${n}</div>` + dn.map((_, i) => `<div style="--c:${col}"><div class="dot${on.includes(i) ? ' on' : ''}">${on.includes(i) ? '✓' : ''}</div></div>`).join('') + `<div style="--c:${col};align-self:center"><div class="prog" style="--c:${col}"><i style="width:${Math.round(on.length / 7 * 100)}%"></i></div><span class="tg2">${on.length}/7</span></div>`;
const habit = `<h2>عاداتي — هذا الأسبوع</h2>
<div class="tbl" style="grid-template-columns:92px repeat(7,minmax(0,1fr)) 70px;align-items:center">
 <div></div>${dn.map(d => `<div class="box hd" style="--c:${A};padding:6px 2px;font-size:13px">${d}</div>`).join('')}<div></div>
 ${hab('الورد اليومي', G, [0, 1, 2, 3, 4])}${hab('رياضة', O, [0, 2, 4])}${hab('قراءة ٣٠ دقيقة', P, [0, 1, 2, 3, 4, 5, 6])}${hab('شرب الماء', T, [1, 2, 5])}${hab('نوم مبكر', R, [0, 1])}
</div>
<p class="tg2" style="margin-top:14px">المس الدائرة لتصير ✓ ، ويُحسب الالتزام آلياً لكل عادة</p>`;
const hrs = [6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4].map((h, i) => `<div class="tm"><span>${h}${i < 6 ? ' ص' : ' م'}</span><div class="box" style="--c:${A};min-height:18px;${i === 3 ? '' : 'opacity:.55'}">${{ 3: 'اجتماع الفريق', 4: 'كتابة التقرير', 7: 'غداء + قيلولة' }[i] || ''}</div></div>`).join('');
const day = `<h2>خطة الخميس</h2>
<div style="display:grid;grid-template-columns:1.25fr 1fr;gap:12px">
 <div class="sec" style="--c:${A}"><b class="t">الجدول</b>${hrs}</div>
 <div style="display:grid;gap:12px;align-content:start">
  <div class="sec" style="--c:${O}"><b class="t">أهم ٣ مهام</b><div class="box" style="--c:${O}">١. إنهاء التقرير</div><div class="box" style="--c:${O};margin-top:6px">٢. الاتصال بالمورد</div><div class="box" style="--c:${O};margin-top:6px">٣. مراجعة الميزانية</div></div>
  <div class="sec" style="--c:${G}"><b class="t">ملاحظات وأفكار</b><div class="box" style="--c:${G}">فكرة: قالب جدول مقارنة</div><div class="box" style="--c:${G};margin-top:6px;opacity:.5">＋</div></div>
  <div class="sec" style="--c:${P}"><b class="t">امتنان / مراجعة اليوم</b><div class="box" style="--c:${P};min-height:54px"></div></div>
 </div></div>`;
(async () => {
  const b = await chromium.launch(); const url = 'file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit';
  const shots = [['compare', compare, 'جدول مقارنة: صفوف الخيارات × أعمدة المعايير'], ['habit', habit, 'متتبّع العادات: المس الدائرة فتصير ✓'], ['day', day, 'خطة اليوم: ساعات + أهم ٣ مهام + ملاحظات']];
  for (const [k, html, cap] of shots) {
    const c = await b.newContext({ viewport: { width: 820, height: 760 }, deviceScaleFactor: 1.4, hasTouch: true }); const p = await c.newPage(); await p.goto(url); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
    await p.evaluate(({ CSS, html, cap }) => { document.body.insertAdjacentHTML('beforeend', CSS + '<div class="mk">' + html + '</div><div class="cap">' + cap + '</div>'); }, { CSS, html, cap });
    await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/slots_${k}.png` }); await c.close();
  }
  await b.close();
})();
