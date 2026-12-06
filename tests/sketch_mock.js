// mockup: "sketch mind map" look (hand-drawn / sketchnote) on the real radial map — two flavours
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const FILT = `<svg width="0" height="0" style="position:absolute"><defs><filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4.5"/></filter><filter id="rough2"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="9" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="6"/></filter></defs></svg>`;
const A = `<style>
body,#vp,.vp,#stage,#world{background:#FBF4EA!important}
#vp{background-image:none!important}
.tn{font-family:'Playpen Sans Arabic','Cairo',sans-serif!important;filter:url(#rough)}
.tn.lv0{background:#fff!important;color:#1f3a5f!important;border:3px solid #1f3a5f;border-radius:48% 52% 46% 54%/60% 56% 44% 40%;padding:20px 34px;font-size:26px!important;box-shadow:0 0 0 6px #FBF4EA,0 0 0 8px #1f3a5f33}
.tn.lv1{background:color-mix(in srgb,var(--c) 22%,#fff)!important;color:color-mix(in srgb,var(--c) 70%,#000)!important;border:2.5px solid var(--c);border-radius:14px;font-size:17px!important}
.tn.lv2{background:color-mix(in srgb,var(--c) 10%,#fff)!important;color:#3b3b3b!important;border:2px solid color-mix(in srgb,var(--c) 70%,#fff);border-radius:16px;font-weight:500}
#links path{stroke-width:3px!important;stroke-linecap:round;opacity:.9;filter:url(#rough)}
</style>`;
const B = `<style>
body,#vp,#stage,#world{background:#F7F5EF!important}
#vp{background-image:repeating-linear-gradient(0deg,transparent 0 31px,#d9d4c7 31px 32px)!important}
.tn{font-family:'Playpen Sans Arabic','Cairo',sans-serif!important;filter:url(#rough2);box-shadow:none!important}
.tn.lv0{background:transparent!important;color:#2a2a2a!important;border:4px solid #3a3a3a;border-radius:60px;padding:16px 36px;font-size:30px!important;font-weight:800;outline:3px solid #3a3a3a;outline-offset:5px}
.tn.lv1{background:transparent!important;color:#2a2a2a!important;border:0;border-bottom:3px solid var(--c);border-radius:4px;font-size:19px!important;text-decoration:underline wavy var(--c) 1.5px;text-underline-offset:7px}
.tn.lv2{background:transparent!important;color:#444!important;border:0;font-size:15px!important;font-weight:500}
#links path{stroke:#3a3a3a!important;stroke-width:2.2px!important;stroke-linecap:round;filter:url(#rough2)}
.bdgwrap,.tn .tg{display:none}
</style>`;
(async () => {
  const b = await chromium.launch(); const url = 'file://' + path.resolve(__dirname, '../site/index.html') + '#edit'; const shots = [];
  for (const [name, css, f] of [['١ · «رسم ناعم» ملوّن (مثل الصورة الأخيرة)', A, '/tmp/sk1.png'], ['٢ · «كراسة رسم» بالقلم (مثل الصورة الأولى)', B, '/tmp/sk2.png']]) {
    const c = await b.newContext({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 1.2 }); const p = await c.newPage(); await p.goto(url); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#hint,#toast,.tools-bar,#sel{display:none!important}' }); await p.evaluate(({ FILT, css }) => { document.body.insertAdjacentHTML('beforeend', FILT + css); }, { FILT, css }); await p.waitForTimeout(800);
    await p.screenshot({ path: f }); shots.push([name, f]); await c.close();
  }
  await b.close();
  const html = `<body style="margin:0;background:#E9ECF2;font-family:system-ui;padding:18px"><div style="display:flex;gap:20px;justify-content:center;flex-wrap:wrap">${shots.map(([t, f]) => `<div><div style="font:700 26px system-ui;direction:rtl;padding:6px 8px 10px;color:#1b1f2a">${t}</div><img src="file://${f}" style="width:760px;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.25)"></div>`).join('')}</div></body>`;
  fs.writeFileSync('/tmp/sk_all.html', html);
  const b2 = await chromium.launch(); const p2 = await (await b2.newContext({ viewport: { width: 1620, height: 700 } })).newPage(); await p2.goto('file:///tmp/sk_all.html'); await p2.waitForTimeout(700); await p2.screenshot({ path: '/tmp/sketch_mock.png', fullPage: true }); await b2.close();
})();
