// mockup v2: sketch mind map with more "spirit" — doodles, stickers, numbered badges, sticky note, banner
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const SRC = fs.readFileSync(path.resolve(__dirname, 'sketch_mock.js'), 'utf8');
const grab = (re) => SRC.match(re)[0];
const FILT = eval('`' + grab(/const FILT = `([\s\S]*?)`;/).slice(14, -2) + '`');
const A_CSS = eval('`' + grab(/const A = `([\s\S]*?)`;/).slice(11, -2) + '`');
const B_CSS = eval('`' + grab(/const B = `([\s\S]*?)`;/).slice(11, -2) + '`');
const ST = n => 'file://' + path.resolve(__dirname, '../site/stickers/' + n + '.svg');
const ICON = { 'البحث': 'magnifying-glass-tilted-left', 'التصميم': 'pencil', 'البناء': 'hammer-and-wrench', 'الاختبار': 'test-tube', 'الإطلاق': 'rocket', 'المتابعة': 'chart-increasing' };
const DOODLE = {
  sparkle: c => `<svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"><path d="M17 3c1 8 3 11 14 14-11 3-13 6-14 14-1-8-3-11-14-14 11-3 13-6 14-14Z"/></svg>`,
  star: c => `<svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3l3.4 7.6 8.2.9-6.1 5.6 1.7 8.1L15 21l-7.2 4.2 1.7-8.1L3.4 11.5l8.2-.9Z"/></svg>`,
  curl: c => `<svg width="70" height="60" viewBox="0 0 70 60" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8c20-6 40 0 36 18s-26 8-18-4 30-8 36 22"/><path d="M52 40l8 8 4-12"/></svg>`,
  heart: c => `<svg width="26" height="24" viewBox="0 0 26 24" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 21C4 14 2 9 5 5c3-3 7-1 8 2 1-3 5-5 8-2 3 4 1 9-8 16Z"/></svg>`,
  leaf: c => `<svg width="60" height="70" viewBox="0 0 60 70" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M30 68C28 48 30 30 34 8"/><path d="M31 52c-12-2-18-10-18-20 12 0 18 8 18 20ZM32 36c10-2 16-9 16-18-11 0-16 8-16 18Z"/></svg>`,
  zig: c => `<svg width="180" height="14" viewBox="0 0 180 14" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8l9-6 9 10 9-10 9 10 9-10 9 10 9-10 9 10 9-10 9 10 9-10 9 10 9-10 9 10"/></svg>`
};
const DS = Object.fromEntries(Object.entries(DOODLE).map(([k, f]) => [k, f('@C@')]));
async function shot(b, mode, f) {
  const c = await b.newContext({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 1.2 }); const p = await c.newPage(); await p.goto('file://' + path.resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(1800);
  await p.addStyleTag({ content: '#hint,#toast,#sel{display:none!important}' });
  await p.evaluate(({ FILT, css }) => document.body.insertAdjacentHTML('beforeend', FILT + css), { FILT, css: mode === 'A' ? A_CSS : B_CSS }); await p.waitForTimeout(700);
  await p.evaluate(({ mode, ICON, DS, STB }) => {
    const ST = n => STB + n + '.svg';
    const D = (k, c) => DS[k].split('@C@').join(c);
    const L = document.createElement('div'); L.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;font-family:"Playpen Sans Arabic","Cairo",sans-serif;direction:rtl'; document.body.append(L);
    const R = e => e.getBoundingClientRect(), put = (html, x, y, st = '') => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:${x}px;top:${y}px;${st}`; d.innerHTML = html; L.append(d); return d; };
    const ink = mode === 'A' ? '#e0a63b' : '#555', col = e => getComputedStyle(e).getPropertyValue('--c').trim() || '#555';
    const c0 = R(document.querySelector('.tn.lv0')); const l1 = [...document.querySelectorAll('.tn.lv1')];
    l1.forEach((n, i) => { const r = R(n), t = n.textContent.trim().replace(/\s+/g, ' '), key = Object.keys(ICON).find(k => t.includes(k)), cc = col(n) || '#888';
      if (mode === 'A') {
        put(`<div style="width:30px;height:30px;border-radius:50%;background:${cc};color:#fff;font:800 16px/30px 'Playpen Sans Arabic';text-align:center;box-shadow:0 0 0 3px #FBF4EA">${i + 1}</div>`, r.right - 18, r.top - 14);
        if (key) put(`<img src="${ST(ICON[key])}" width="34" height="34" style="filter:drop-shadow(0 2px 0 rgba(0,0,0,.08))">`, r.left + r.width / 2 - 17, r.top - 36, 'transform:rotate(' + (i % 2 ? -8 : 8) + 'deg)');
      } else {
        put(`<div style="font:800 18px 'Playpen Sans Arabic';color:#3a3a3a">${i + 1}.</div>`, r.right + 6, r.top - 2);
        if (key) put(`<img src="${ST(ICON[key])}" width="30" height="30" style="filter:grayscale(1) contrast(1.3) opacity(.8)">`, r.left - 34, r.top - 4, 'transform:rotate(' + (i % 2 ? -10 : 10) + 'deg)');
      }
    });
    // doodles around the centre
    const cx = c0.left + c0.width / 2, cy = c0.top + c0.height / 2;
    put(D('sparkle',ink), cx - 190, cy - 70); put(D('star',ink), cx + 150, cy - 84, 'transform:rotate(14deg)'); put(D('sparkle',ink), cx + 175, cy + 62, 'transform:scale(.7)'); put(D('heart',mode === 'A' ? '#e46a8a' : '#555'), cx - 130, cy + 78, 'transform:rotate(-10deg)');
    if (mode === 'A') {
      put(`<div style="border:2px dashed #1f3a5f66;border-radius:12px;padding:3px 14px;font:600 13px 'Playpen Sans Arabic';color:#1f3a5f;background:#fff">من الفكرة إلى الإطلاق</div>`, cx - 78, c0.bottom + 8);
      put(`<img src="${ST('mountain')}" width="44" height="44">`, cx - 22, c0.top - 52); put(`<img src="${ST('chequered-flag')}" width="26" height="26">`, cx + 8, c0.top - 66, 'transform:rotate(8deg)');
      put(D('leaf','#7aa36a'), 38, 740, 'transform:rotate(-12deg)'); put(D('leaf','#d9a05b'), 1080, 700, 'transform:scaleX(-1) rotate(-8deg)');
      put(`<div style="position:relative;background:#FFF1C4;border:2px dashed #d8b45a;border-radius:12px;padding:12px 18px;width:270px;text-align:center;font:600 15px/1.6 'Playpen Sans Arabic';color:#5a4a1c;transform:rotate(-1.5deg);box-shadow:0 3px 0 #d8b45a55"><img src="${ST('pushpin')}" width="26" style="position:absolute;top:-16px;left:50%;margin-left:-13px">تذكّر: كل خطوة صغيرة تقرّبك من الإطلاق ✨</div>`, cx - 135, 790);
      put(`<div style="font:600 13px 'Playpen Sans Arabic';color:#9a8a6a;letter-spacing:.5px">ذاكرتي · خريطتك الذهنية</div>`, 24, 856);
    } else {
      put(D('curl','#555'), cx - 300, cy + 60, 'transform:rotate(200deg) scaleX(-1)'); put(D('curl','#555'), cx + 190, cy - 160, 'transform:rotate(-20deg)');
      put(`<div style="font:800 26px 'Playpen Sans Arabic';color:#3a3a3a">*</div>`, cx + 120, cy - 120);
      put(`<div style="border:2px solid #555;border-radius:6px;padding:10px 14px;width:200px;font:600 13px/1.6 'Playpen Sans Arabic';color:#444;background:repeating-linear-gradient(-45deg,transparent 0 6px,#0000000a 6px 7px)">${D('zig','#555')}<div style="margin-top:6px">رموز فارغة نملؤها نحن بالمعنى</div></div>`, 30, 700, 'transform:rotate(-1.5deg)');
      put(`<div style="font:700 17px 'Playpen Sans Arabic';color:#333;text-align:center;width:640px">بسيط  ·  لا يُنسى  ·  قابل للتطوير  ·  مناسب</div>`, cx - 320, 830);
      put(D('star','#555'), 1090, 690, 'transform:rotate(10deg)'); put(D('sparkle','#555'), 900, 770, 'transform:scale(.8)');
    }
  }, { mode, ICON, DS, STB: 'file://' + path.resolve(__dirname, '../site/stickers/') + '/' });
  await p.waitForTimeout(400); await p.screenshot({ path: f }); await c.close();
}
(async () => {
  const b = await chromium.launch(); await shot(b, 'A', '/tmp/sk3.png'); await shot(b, 'B', '/tmp/sk4.png'); await b.close();
  const html = `<body style="margin:0;background:#E9ECF2;font-family:system-ui;padding:18px"><div style="display:flex;gap:20px;justify-content:center;flex-wrap:wrap">${[['١ · رسم ناعم + روح', '/tmp/sk3.png'], ['٢ · كراسة رسم + روح', '/tmp/sk4.png']].map(([t, f]) => `<div><div style="font:700 26px system-ui;direction:rtl;padding:6px 8px 10px;color:#1b1f2a">${t}</div><img src="file://${f}" style="width:760px;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.25)"></div>`).join('')}</div></body>`;
  fs.writeFileSync('/tmp/sk2_all.html', html);
  const b2 = await chromium.launch(); const p2 = await (await b2.newContext({ viewport: { width: 1620, height: 700 } })).newPage(); await p2.goto('file:///tmp/sk2_all.html'); await p2.waitForTimeout(700); await p2.screenshot({ path: '/tmp/sketch_mock2.png', fullPage: true }); await b2.close();
})();
