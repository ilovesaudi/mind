const { chromium } = require('playwright'); const fs = require('fs');
const dir = '/tmp/fe/svg/'; const uri = f => 'data:image/svg+xml;base64,' + fs.readFileSync(dir + f).toString('base64');
const files = fs.readdirSync(dir); const by = {}; files.forEach(f => { const c = f.split('__')[0]; (by[c] = by[c] || []).push(f); });
const U = Object.fromEntries(files.map(f => [f, uri(f)]));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 });
  const MAP = { root: 'edu__light_bulb.svg', a: 'tech__rocket.svg', b: 'business__money_bag.svg', c: 'business__handshake.svg', d: 'edu__brain.svg', a1: 'tech__bug.svg', a2: 'mood__check_mark_button.svg', b1: 'mood__warning.svg' };
  await ctx.addInitScript(({ MAP, U }) => {
    const css = document.createElement('style'); css.textContent = `.tn .emo{display:block;font-size:46px;line-height:1.05;text-align:center;margin:0 auto 6px}.tn[data-id="root"] .emo{font-size:60px}.tn[data-id="a1"] .emo,.tn[data-id="a2"] .emo,.tn[data-id="b1"] .emo{display:inline-block;font-size:22px;margin:0 0 0 6px;vertical-align:middle}img.stk{width:1em;height:1em;display:block}.tn[data-id="a1"] img.stk,.tn[data-id="a2"] img.stk,.tn[data-id="b1"] img.stk{display:inline-block}.tn[data-id="a"],.tn[data-id="b"],.tn[data-id="d"]{flex-direction:column!important;align-items:center;gap:2px;padding-top:10px!important}.tn[data-id="a"] .emo,.tn[data-id="b"] .emo,.tn[data-id="d"] .emo{margin:0 auto 2px}`;
    document.addEventListener('DOMContentLoaded', () => { document.head.append(css); const fix = () => document.querySelectorAll('#nodes .tn').forEach(t => { const f = MAP[t.dataset.id]; const e = t.querySelector('.emo'); if (f && e && !e.querySelector('img')) { e.innerHTML = `<img class="stk" src="${U[f]}" alt="">`; } }); new MutationObserver(fix).observe(document.body, { childList: true, subtree: true }); fix(); });
  }, { MAP, U });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = [], emoji) => ({ id, text, time: '', desc: '', children: ch, emoji: emoji || '🙂' });
    m.template = 'radial'; m.tree = k('root', 'خطة المشروع', [k('a', 'الإطلاق', [k('a1', 'اختبار الأخطاء'), k('a2', 'جاهز للنشر')]), k('b', 'الميزانية', [k('b1', 'تنبيه التكلفة')]), k('c', 'الفريق'), k('d', 'الأفكار')]); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2800); await p.evaluate(() => { document.querySelector('#scrim')?.click(); }); await p.waitForTimeout(500);
  await p.screenshot({ path: '/tmp/stk_map.png' });
  // the picker (as a sheet beside the map), real stickers, Arabic tabs
  await p.evaluate(({ by, U }) => {
    const cats = [['business', 'الأعمال'], ['edu', 'التعليم'], ['tech', 'التقنية'], ['mood', 'الحالة المزاجية'], ['life', 'الحياة']];
    const d = document.createElement('div'); d.id = 'stkpanel'; d.style.cssText = 'position:fixed;top:70px;left:14px;width:392px;bottom:14px;background:var(--surface);border:1px solid var(--line);border-radius:26px;box-shadow:0 18px 50px rgba(0,0,0,.18);padding:16px 16px 0;z-index:90;display:flex;flex-direction:column;overflow:hidden;direction:rtl;font-family:var(--font)';
    d.innerHTML = `<div style="display:flex;background:var(--bg);border-radius:14px;padding:4px;gap:4px;margin-bottom:12px"><span style="flex:1;text-align:center;padding:8px;border-radius:11px;font:600 14px var(--font);color:var(--muted)">الرموز</span><span style="flex:1;text-align:center;padding:8px;border-radius:11px;background:var(--surface);font:700 14px var(--font);box-shadow:0 1px 3px rgba(0,0,0,.12)">ملصقات</span><span style="flex:1;text-align:center;padding:8px;font:600 14px var(--font);color:var(--muted)">إيموجي</span></div>
    <div style="display:flex;gap:8px;margin-bottom:10px"><div style="flex:1;border:1px solid var(--line);border-radius:12px;padding:9px 12px;color:var(--muted);font:500 14px var(--font)">🔎 ابحث عن ملصق…</div></div>
    <div style="display:flex;gap:8px;overflow:hidden;margin-bottom:10px">${['الكل'].concat(cats.map(c => c[1])).map((t, i) => `<span style="flex:none;padding:6px 13px;border-radius:999px;font:600 13px var(--font);${i === 0 ? 'background:var(--ink);color:var(--bg)' : 'border:1px solid var(--line)'}">${t}</span>`).join('')}</div>
    <div style="overflow:auto;flex:1;padding-bottom:14px">${cats.map(([k, t]) => `<div style="font:700 13px var(--font);color:var(--muted);margin:10px 4px 8px">${t}</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">${(by[k] || []).slice(0, 12).map(f => `<div style="aspect-ratio:1;display:flex;align-items:center;justify-content:center;border-radius:14px;background:var(--bg)"><img src="${U[f]}" style="width:46px;height:46px" alt=""></div>`).join('')}</div>`).join('')}</div>`;
    document.body.append(d);
  }, { by, U });
  await p.waitForTimeout(400); await p.screenshot({ path: '/tmp/stk_panel.png' });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
