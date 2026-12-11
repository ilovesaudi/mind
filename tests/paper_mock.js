// mockup only: the "A4 page" template (map shown as a printed sheet), three paper styles, drawn over the real app with the real sample map
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '/tmp';
const CSS = `<style>
.desk{position:fixed;inset:64px 0 0 0;z-index:30;background:color-mix(in srgb,var(--ink) 9%,var(--bg));direction:rtl;font-family:var(--font);color:#1b1d22;overflow:hidden;display:flex;flex-direction:column;align-items:center;padding-top:10px}
.chips{display:flex;gap:8px;margin:2px 0 12px}.chips b{padding:7px 16px;border-radius:999px;background:var(--surface);color:var(--ink);font:600 13.5px var(--font);border:1px solid var(--line)}.chips b.on{background:var(--accent);color:#fff;border-color:var(--accent)}
.page{position:relative;width:600px;height:768px;background:#fff;box-shadow:0 10px 34px rgba(0,0,0,.22);padding:32px 52px 40px 46px;box-sizing:border-box;overflow:hidden}
.page.lined{background:repeating-linear-gradient(to bottom,transparent 0 31px,#cfe0f2 31px 32px),#fff}
.page.lined::before{content:"";position:absolute;top:0;bottom:0;right:38px;width:1.5px;background:#f3a6a6}
.page.grid{background-image:linear-gradient(#dfe7f0 1px,transparent 1px),linear-gradient(90deg,#dfe7f0 1px,transparent 1px);background-size:32px 32px;background-position:0 -1px}
.ttl{text-align:center;font-size:30px;font-weight:800;margin:0;line-height:64px}
.rl{height:32px;display:flex;align-items:center;justify-content:center}.rule{height:3px;width:120px;background:var(--accent);border-radius:3px}
.sec{margin:0}.sh{display:flex;align-items:center;gap:10px;height:32px}
.num{width:26px;height:26px;border-radius:50%;background:var(--c);color:#fff;font-weight:800;font-size:14px;display:grid;place-items:center;flex:none}
.sh h3{margin:0;font-size:19px;font-weight:800;color:var(--c)}.tm{font-size:11.5px;color:#6b7280;background:#f1f3f6;border-radius:999px;padding:2px 10px;margin-inline-start:auto}
.ds{margin:0 36px 0 0;font-size:13.5px;color:#4b5563;line-height:32px;height:32px;overflow:hidden;white-space:nowrap}
.sec ul{margin:0;padding:0 36px 0 0;list-style:none}.sec li{position:relative;font-size:15px;line-height:32px;height:32px;padding-right:16px;list-style:none}.sec li::before{content:"";position:absolute;right:0;top:12px;width:7px;height:7px;border-radius:50%;background:var(--c)}
.sec li ul{padding-right:10px}.sec li li{font-size:13.5px;color:#374151}.sec li li::before{width:5px;height:5px;background:none;border:1.5px solid var(--c)}
.pf{position:absolute;bottom:14px;left:0;right:0;display:flex;justify-content:space-between;padding:0 46px;font-size:11.5px;color:#9ca3af}
.cap{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:60;background:var(--ink);color:var(--bg);font:600 15px var(--font);padding:10px 16px;border-radius:14px;direction:rtl;max-width:92%;text-align:center;line-height:1.6}
</style>`;
const COLS = ['#0e9aa7', '#EA5F25', '#8b5cf6', '#2e9e5b', '#d94a6a', '#2F6BFF'];
const AR = '٠١٢٣٤٥٦٧٨٩', ar = n => String(n).replace(/\d/g, d => AR[d]);
(async () => {
  const b = await chromium.launch(); const url = 'file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit';
  for (const [st, cap] of [['', 'ورقة A4 بيضاء'], ['lined', 'ورقة مسطّرة'], ['grid', 'ورقة مربعات']]) {
    const c = await b.newContext({ viewport: { width: 820, height: 1000 }, deviceScaleFactor: 1.3, hasTouch: true }); const p = await c.newPage(); await p.goto(url); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
    await p.evaluate(({ CSS, st, cap, COLS, ar: _a }) => {
      const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const T = l.maps[l.current].tree; const AR = '٠١٢٣٤٥٦٧٨٩', ar = n => String(n).replace(/\d/g, d => AR[d]);
      const li = n => `<li>${n.text}${(n.children || []).length ? '<ul>' + (n.children || []).map(li).join('') + '</ul>' : ''}</li>`;
      const cnt = n => 1 + (n.children || []).reduce((a, k) => a + cnt(k), 0), rows = n => 1 + (n.desc ? 1 : 0) + (n.children || []).reduce((a, k) => a + cnt(k), 0); let used = 0, pgs = 1, shown = []; (T.children || []).forEach((n, i) => { if (used + rows(n) > 20) { pgs++; used = 0; if (pgs > 1 && shown.length) { shown.__more = true; } } if (pgs === 1) { shown.push([n, i]); } used += rows(n); });
      const secs = shown.map(([n, i]) => `<div class="sec" style="--c:${COLS[i % 6]}"><div class="sh"><span class="num">${ar(i + 1)}</span><h3>${n.text}</h3>${n.time ? `<span class="tm">${n.time}</span>` : ''}</div>${n.desc ? `<p class="ds">${n.desc}</p>` : ''}${(n.children || []).length ? '<ul>' + (n.children || []).map(li).join('') + '</ul>' : ''}</div>`).join('');
      const chips = [['', 'أبيض'], ['lined', 'مسطّر'], ['grid', 'مربعات']].map(([k, t]) => `<b class="${k === st ? 'on' : ''}">${t}</b>`).join('');
      document.body.insertAdjacentHTML('beforeend', CSS + `<div class="desk"><div class="chips">${chips}<b>طباعة / PDF</b></div><div class="page ${st}"><h1 class="ttl">${T.text}</h1><div class="rl"><div class="rule"></div></div>${secs}<div class="pf"><span>${T.text}</span><span>${pgs > 1 ? 'تتمة في الصفحة ٢ ◂ ' : ''}ورقة ١ من ${ar(pgs)}</span></div></div></div><div class="cap">${cap}: العناوين والأفكار مرتّبة كصفحة حقيقية</div>`);
    }, { CSS, st, cap, COLS, ar: 0 });
    await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/paper_${st || 'white'}.png` }); await c.close();
  }
  await b.close();
})();
