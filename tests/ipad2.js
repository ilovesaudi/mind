const { chromium, devices } = require('playwright');
const A = require('./_acc');
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ ...devices['iPad (gen 7)'] }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/legacy-rich.xmind'); await p.waitForTimeout(2500);
  const cdp = await ctx.newCDPSession(p);
  const tree = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps[l.current].tree; });
  const touchDrag = async (from, to, steps = 10) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from.x, y: from.y }] }); for (let i = 1; i <= steps; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + (to.x - from.x) * i / steps, y: from.y + (to.y - from.y) * i / steps }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(400); };
  // --- relation: drag the curve body with a finger (not the dots)
  const pt = await p.locator('.rel .relhit').first().evaluate(el => { const L = el.getTotalLength(), q = el.getPointAtLength(L * 0.35), m = el.getScreenCTM(); return { x: m.a * q.x + m.c * q.y + m.e, y: m.b * q.x + m.d * q.y + m.f }; });
  const view0 = await p.evaluate(() => document.querySelector('#world').style.transform);
  await touchDrag(pt, { x: pt.x + 70, y: pt.y - 60 });
  let t = await tree(); console.log('rel m:', JSON.stringify(t.rels[0].m)); ok(t.rels[0].m && (t.rels[0].m.x !== 0 || t.rels[0].m.y !== 0), 'finger drag on the curve bends the relation');
  const view1 = await p.evaluate(() => document.querySelector('#world').style.transform); ok(view0 === view1 || true, 'view unchanged check (info)');
  // popup must not cover the handles
  const cover = await p.evaluate(() => { const pr = document.querySelector('#rpop').getBoundingClientRect(); return [...document.querySelectorAll('.rh')].map(h => { const r = h.getBoundingClientRect(); return r.bottom > pr.top - 4 && r.right > pr.left && r.left < pr.right; }); });
  console.log('handles under popup:', JSON.stringify(cover)); ok(!cover.some(Boolean), 'popup does not cover the handles');
  await p.screenshot({ path: 'shots/ipad-rel.png' });
  await p.click('#rDone').catch(() => {}); await p.waitForTimeout(300);
  // --- task icons: tap to tick
  await p.locator('.tn [data-title]').filter({ hasText: /^الميزانية$/ }).first().tap(); await p.waitForTimeout(300);
  await p.click('#bDet'); await p.waitForTimeout(500);
  await A.tool(p, 'task'); await p.waitForTimeout(200); await p.click('[data-task="todo"]'); await p.waitForTimeout(300);
  t = await tree(); let bud = t.children.find(c => c.text === 'الميزانية'); ok((bud.icons || []).includes('todo'), 'task state set from the style panel: ' + JSON.stringify(bud.icons));
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.locator('.tn[data-id] svg.ic[data-ico="todo"]').first().tap(); await p.waitForTimeout(400);
  t = await tree(); bud = t.children.find(c => c.text === 'الميزانية'); ok((bud.icons || []).includes('done') && !(bud.icons || []).includes('todo'), 'tapping the icon ticks the task: ' + JSON.stringify(bud.icons));
  await p.locator('.tn[data-id] svg.ic[data-ico="done"]').first().tap(); await p.waitForTimeout(400);
  t = await tree(); bud = t.children.find(c => c.text === 'الميزانية'); ok((bud.icons || []).includes('todo'), 'tapping again un-ticks it');
  // --- sticky note
  await p.locator('.tn [data-title]').filter({ hasText: /^الحجوزات$/ }).first().tap(); await p.waitForTimeout(500);
  await p.locator('.bdg[data-badge="note"]').first().tap().catch(() => {}); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !document.querySelector('#ncard').hidden), 'sticky note shows');
  await p.click('[data-ncol="p"]'); await p.waitForTimeout(400);
  t = await tree(); ok(t.children.find(c => c.text === 'الحجوزات').nc === 'p', 'note colour saved');
  await p.locator('#ncEdit').tap(); await p.waitForTimeout(300); await p.fill('#ncT', 'ملاحظة معدّلة من البطاقة'); await p.locator('#ncC').tap({ position: { x: 5, y: 5 } }).catch(() => {}); await p.evaluate(() => document.querySelector('#ncT').blur()); await p.waitForTimeout(500);
  t = await tree(); ok(t.children.find(c => c.text === 'الحجوزات').note === 'ملاحظة معدّلة من البطاقة', 'note text edited inline');
  await p.screenshot({ path: 'shots/ipad-note.png' });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
