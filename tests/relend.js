const { chromium, devices } = require('playwright');
// the two end handles of a relation sit on top of the nodes now: a finger drag re-attaches the end
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ ...devices['iPad (gen 7)'] }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/legacy-rich.xmind'); await p.waitForTimeout(2500); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  const cdp = await ctx.newCDPSession(p);
  const rel = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree, nm = {}; (function w(n) { nm[n.id] = n.text; (n.children || []).forEach(w); })(t); const r = (t.rels || [])[0]; return r ? [nm[r.a], nm[r.b]] : null; });
  const before = await rel(); console.log('before', JSON.stringify(before));
  const hit = await p.locator('.rel .relhit').first().evaluate(el => { const L = el.getTotalLength(), pt = el.getPointAtLength(L * 0.3), m = el.getScreenCTM(); return { x: m.a * pt.x + m.c * pt.y + m.e, y: m.b * pt.x + m.d * pt.y + m.f }; });
  await p.touchscreen.tap(hit.x, hit.y); await p.waitForTimeout(600);
  // is the end handle really on top of the node boxes?
  const info = await p.evaluate(() => { const c = [...document.querySelectorAll('#relh .rhhit')]; return c.map(e => { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); return { which: e.dataset.rh, x, y, topIsHandle: !!(top && top.closest('[data-rh]')) }; }); });
  console.log(JSON.stringify(info)); ok(info.length === 3 && info.every(i => i.topIsHandle), 'all three handles are the topmost element at their position (nothing covers them)');
  const endH = info.find(i => i.which === 'b'); const target = await p.evaluate(() => { const rows = [...document.querySelectorAll('#nodes .tn[data-id]')]; const mid = e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, t: e.textContent.trim() }; }; const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree; const rl = t.rels[0]; const cand = rows.filter(e => e.dataset.id !== rl.a && e.dataset.id !== rl.b).map(mid); return cand[0]; });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: endH.x, y: endH.y }] }); for (let i = 1; i <= 10; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: endH.x + (target.x - endH.x) * i / 10, y: endH.y + (target.y - endH.y) * i / 10 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(600);
  const after = await rel(); console.log('after', JSON.stringify(after), 'target', target.t.slice(0, 20)); ok(after && after[1] !== before[1], 'dragging the end handle onto another node re-attaches the arrow');
  // version label
  await p.click('#bMenu'); await p.waitForTimeout(300); const vt = await p.locator('#menuVer').innerText(); console.log('menu:', vt); ok(/نسخة [a-f0-9]{6}/.test(vt), 'the menu shows the build number');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
