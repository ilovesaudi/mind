// mockup only: the A4 page with a picture beside a heading, a wide picture, a web card (with a QR code for print) and marker highlights
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '/tmp', OG = process.env.OG_IMG; const og = 'data:image/jpeg;base64,' + fs.readFileSync(OG).toString('base64');
const CSS = `<style>
.desk{position:fixed;inset:64px 0 0 0;z-index:30;background:color-mix(in srgb,var(--ink) 9%,var(--bg));direction:rtl;font-family:var(--font);color:#1b1d22;overflow:hidden;display:flex;flex-direction:column;align-items:center;padding-top:8px}
.chips{display:flex;gap:7px;margin:0 0 7px;align-items:center}.chips span{font:700 12.5px var(--font);color:var(--muted);margin-inline-end:2px}.chips b{padding:6px 13px;border-radius:999px;background:var(--surface);color:var(--ink);font:600 13px var(--font);border:1px solid var(--line)}.chips b.on{background:var(--accent);color:#fff;border-color:var(--accent)}
.chips i{width:26px;height:26px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1.5px var(--line);display:inline-block}.chips i.on{box-shadow:0 0 0 2.5px var(--accent)}
.page{position:relative;width:600px;height:768px;background:#fff;box-shadow:0 10px 34px rgba(0,0,0,.22);padding:32px 52px 40px 46px;box-sizing:border-box;overflow:hidden}
.page.lined{background:repeating-linear-gradient(to bottom,transparent 0 31px,#cfe0f2 31px 32px),#fff}.page.lined::before{content:"";position:absolute;top:0;bottom:0;right:38px;width:1.5px;background:#f3a6a6}
.ttl{text-align:center;font-size:30px;font-weight:800;margin:0;line-height:64px}.rl{height:32px;display:flex;align-items:center;justify-content:center}.rule{height:3px;width:120px;background:var(--accent);border-radius:3px}
.sec{margin:0}.sh{display:flex;align-items:center;gap:10px;height:32px}.num{width:26px;height:26px;border-radius:50%;background:var(--c);color:#fff;font-weight:800;font-size:14px;display:grid;place-items:center;flex:none}
.sh h3{margin:0;font-size:19px;font-weight:800;color:var(--c)}.tm{font-size:11.5px;color:#6b7280;background:#f1f3f6;border-radius:999px;padding:2px 10px;margin-inline-start:auto}
.ds{margin:0 36px 0 0;font-size:13.5px;color:#4b5563;line-height:32px;height:32px;white-space:nowrap}
.sec ul{margin:0;padding:0 36px 0 0;list-style:none}.sec li{position:relative;font-size:15px;line-height:32px;height:32px;padding-right:16px}.sec li::before{content:"";position:absolute;right:0;top:12px;width:7px;height:7px;border-radius:50%;background:var(--c)}
mark{color:inherit;padding:0 3px;margin:0 -1px;border-radius:3px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
mark.y{background:linear-gradient(transparent 14%,#fde047 14% 90%,transparent 90%)}mark.g{background:linear-gradient(transparent 14%,#86efac 14% 90%,transparent 90%)}mark.p{background:linear-gradient(transparent 14%,#f9a8d4 14% 90%,transparent 90%)}mark.b{background:linear-gradient(transparent 14%,#93c5fd 14% 90%,transparent 90%)}
.side{float:left;width:112px;height:96px;border-radius:10px;overflow:hidden;margin:0 0 0 0;box-shadow:0 0 0 1px #d6dbe3}.side svg,.wide svg{display:block;width:100%;height:100%}
.wide{margin:0 36px 0 0;height:96px;border-radius:10px;overflow:hidden;box-shadow:0 0 0 1px #d6dbe3}.cap2{margin:0 36px 0 0;font-size:12px;color:#6b7280;line-height:32px;height:32px}
.wc{margin:0 36px 0 0;height:96px;border:1.5px solid #d6dbe3;border-radius:12px;display:flex;align-items:center;gap:10px;padding:8px;box-sizing:border-box;background:#fff}
.wc img{width:128px;height:78px;object-fit:cover;border-radius:8px;flex:none}.wc .tx{flex:1;min-width:0}.wc h4{margin:0;font-size:15px;font-weight:800}.wc p{margin:1px 0 0;font-size:12px;color:#6b7280;line-height:1.4}.wc small{display:block;direction:ltr;text-align:right;font-size:11.5px;color:var(--accent);margin-top:3px}
.qr{width:78px;text-align:center;font-size:9.5px;color:#6b7280;flex:none}.qr svg{display:block;width:70px;height:70px;margin:0 auto 1px}
.pf{position:absolute;bottom:14px;left:0;right:0;display:flex;justify-content:space-between;padding:0 46px;font-size:11.5px;color:#9ca3af}
.cap{position:fixed;left:50%;transform:translateX(-50%);bottom:12px;z-index:60;background:var(--ink);color:var(--bg);font:600 14.5px var(--font);padding:9px 16px;border-radius:14px;direction:rtl;max-width:94%;text-align:center;line-height:1.6}
</style>`;
const qr = () => { let s = 12345, r = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, d = ''; const N = 21, fin = (x, y) => (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let on; if (fin(x, y)) { const lx = x % 14 % 7, ly = y % 14 % 7, e = lx === 0 || lx === 6 || ly === 0 || ly === 6, c = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4; on = e || c; } else on = r() > .52; if (on) d += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`; }
  return `<svg viewBox="0 0 21 21" fill="#111" shape-rendering="crispEdges">${d}</svg>`; };
const photo = `<svg viewBox="0 0 112 96" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dbeafe"/><stop offset="1" stop-color="#fde68a"/></linearGradient></defs><rect width="112" height="96" fill="url(#g1)"/><circle cx="84" cy="26" r="11" fill="#fbbf24"/><path d="M0 82 30 46 50 66 70 40 112 84V96H0Z" fill="#0e9aa7"/><path d="M0 90 36 62 62 82 90 58 112 76V96H0Z" fill="#0b6e77"/></svg>`;
const wire = `<svg viewBox="0 0 400 96" preserveAspectRatio="xMidYMid slice"><rect width="400" height="96" fill="#f3f4f6"/><rect x="14" y="12" width="110" height="72" rx="8" fill="#fff" stroke="#d1d5db"/><rect x="22" y="22" width="60" height="8" rx="4" fill="#EA5F25"/><rect x="22" y="38" width="92" height="6" rx="3" fill="#d1d5db"/><rect x="22" y="50" width="80" height="6" rx="3" fill="#d1d5db"/><rect x="22" y="66" width="40" height="12" rx="6" fill="#2F6BFF"/><rect x="140" y="12" width="110" height="72" rx="8" fill="#fff" stroke="#d1d5db"/><rect x="148" y="20" width="94" height="30" rx="5" fill="#8b5cf6" opacity=".7"/><rect x="148" y="58" width="70" height="6" rx="3" fill="#d1d5db"/><rect x="148" y="68" width="50" height="6" rx="3" fill="#d1d5db"/><rect x="266" y="12" width="120" height="72" rx="8" fill="#fff" stroke="#d1d5db"/><circle cx="296" cy="40" r="14" fill="#2e9e5b"/><rect x="318" y="30" width="56" height="7" rx="3" fill="#d1d5db"/><rect x="318" y="44" width="40" height="6" rx="3" fill="#d1d5db"/></svg>`;
const page = (st) => `<div class="desk">
 <div class="chips"><span>ماركر:</span><i class="on" style="background:#fde047"></i><i style="background:#86efac"></i><i style="background:#f9a8d4"></i><i style="background:#93c5fd"></i><b>ممحاة</b></div>
 <div class="chips"><span>الطباعة:</span><b class="on">مع الأسطر</b><b>بدون أسطر</b><b>PDF</b></div>
 <div class="page ${st}"><h1 class="ttl">إطلاق مشروعي</h1><div class="rl"><div class="rule"></div></div>
  <div class="sec" style="--c:#0e9aa7"><div class="sh"><span class="num">١</span><h3>البحث</h3><span class="tm">الأسبوع 1</span></div><div class="side">${photo}</div><p class="ds">فهم الجمهور وتحليل <mark class="g">المنافسين</mark></p>
   <ul><li>مقابلات <mark class="y">العملاء المحتملين</mark></li><li>تحليل المنافسين</li><li><mark class="p">تحديد المشكلة الأساسية</mark></li></ul></div>
  <div class="sec" style="--c:#EA5F25"><div class="sh"><span class="num">٢</span><h3>التصميم</h3><span class="tm">الأسبوع 2</span></div><div class="wide">${wire}</div><div class="cap2">الشكل ١: النموذج الأولي للواجهة</div></div>
  <div class="sec" style="--c:#8b5cf6"><div class="sh"><span class="num">٣</span><h3>الإطلاق</h3><span class="tm">الأسبوع 6</span></div>
   <div class="wc"><img src="${og}" alt=""><div class="tx"><h4>تطبيق الأذان</h4><p>أذان .. وعبادة وأكثر</p><small>adhan.qatif.link ↗</small></div><div class="qr">${qr()}امسح للفتح</div></div>
   <ul><li>صفحة الهبوط</li><li>الحملة <mark class="b">الإعلانية</mark> <mark class="y">قبل الإطلاق بأسبوع</mark></li></ul></div>
  <div class="pf"><span>إطلاق مشروعي</span><span>ورقة ١ من ٢</span></div></div></div>`;
(async () => {
  const b = await chromium.launch(); const url = 'file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit';
  for (const [st, cap] of [['', 'صورة بجانب العنوان، وصورة عريضة بتعليق، وبطاقة ويب برمز QR للطباعة، وتظليل بالماركر'], ['lined', 'نفس الصفحة على ورقة مسطّرة: التظليل والصور تبقى منسّقة مع الأسطر']]) {
    const c = await b.newContext({ viewport: { width: 820, height: 1000 }, deviceScaleFactor: 1.3, hasTouch: true }); const p = await c.newPage(); await p.goto(url); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
    await p.evaluate(({ CSS, html, cap }) => { document.body.insertAdjacentHTML('beforeend', CSS + html + `<div class="cap">${cap}</div>`); }, { CSS, html: page(st), cap });
    await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/paper2_${st || 'white'}.png` }); await c.close();
  }
  await b.close();
})();
