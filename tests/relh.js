const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  for (const [label, opts] of [['desk', { viewport: { width: 1100, height: 800 } }], ['ipad', { ...devices['iPad (gen 7)'] }]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(label + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(label + ' ' + m.text()); });
    await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
    await p.setInputFiles('#fileIn', 'xm_test/legacy-rich.xmind'); await p.waitForTimeout(2500);
    const rels = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps[l.current].tree.rels; });
    const names = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree, nm = {}; (function w(n) { nm[n.id] = n.text; (n.children || []).forEach(w); })(t); return (t.rels || []).map(r => nm[r.a] + '>' + nm[r.b]); });
    const c = await p.client ? null : null;
    const cdp = await ctx.newCDPSession(p);
    const toClient = async (sel) => { const bb = await p.locator(sel).first().boundingBox(); return { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 }; };
    const drag = async (from, to) => {
      if (label === 'ipad') { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from.x, y: from.y }] }); for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + (to.x - from.x) * i / 8, y: from.y + (to.y - from.y) * i / 8 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
      else { await p.mouse.move(from.x, from.y); await p.mouse.down(); await p.mouse.move(to.x, to.y, { steps: 10 }); await p.mouse.up(); }
      await p.waitForTimeout(400);
    };
    // select the relation by tapping its curve
    const hit = await p.locator('.rel .relhit').first().evaluate(el => { const L = el.getTotalLength(), pt = el.getPointAtLength(L * 0.3), m = el.getScreenCTM(); return { x: m.a * pt.x + m.c * pt.y + m.e, y: m.b * pt.x + m.d * pt.y + m.f }; });
    if (label === 'ipad') await p.touchscreen.tap(hit.x, hit.y); else await p.mouse.click(hit.x, hit.y); await p.waitForTimeout(500);
    const nh = await p.locator('.rh').count(); ok(nh === 3, label + ': three handles when selected (' + nh + ')');
    // 1) drag the middle handle
    const before = (await rels())[0].m; const mh = await p.locator('.rhm').first().evaluate(el => { const bb = el.getBoundingClientRect(); return { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 }; });
    await drag(mh, { x: mh.x + 60, y: mh.y - 70 });
    const after = (await rels())[0].m; console.log(label, 'm before/after', JSON.stringify(before), JSON.stringify(after)); ok(after && (!before || after.x !== before.x), label + ': middle handle bends the curve');
    // 2) re-attach the end handle to another node
    const nm0 = (await names())[0];
    const bh = await p.locator('circle.rhhit[data-rh="b"]').first().evaluate(el => { const bb = el.getBoundingClientRect(); return { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 }; });
    const target = await p.locator('.tn [data-title]').filter({ hasText: /^السيارة$/ }).first().evaluate(el => { const bb = el.getBoundingClientRect(); return { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 }; });
    await drag(bh, target); const nm1 = (await names())[0]; console.log(label, nm0, '->', nm1); ok(/>السيارة$/.test(nm1), label + ': end re-attached to another node');
    await p.screenshot({ path: `shots/relh-${label}.png` });
    await ctx.close();
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
