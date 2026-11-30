const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1100, height: 760 } })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  const trees = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return Object.values(l.maps).map(m => ({ title: m.title, tree: m.tree })); });
  for (const f of ['zen-rich', 'legacy-rich']) {
    await p.setInputFiles('#fileIn', `xm_test/${f}.xmind`); await p.waitForTimeout(2500);
    const rep = await p.evaluate(() => { const r = document.querySelector('#repBody'); return r && r.offsetParent ? r.innerText.replace(/\s+/g, ' ') : ''; });
    console.log(f, 'report:', rep.slice(0, 300));
    await p.screenshot({ path: `shots/${f}.png` }); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  }
  const all = await trees(); const z = all.find(t => t.title.includes('مشروع التسويق')), l = all.find(t => t.title.includes('خطة الرحلة'));
  const kid = (t, txt) => (t.children || []).find(c => c.text === txt);
  const g = kid(z.tree, 'الأهداف'), ch = kid(z.tree, 'القنوات'), bud = kid(z.tree, 'الميزانية');
  ok(g.color === '#F59F00', 'Zen: fill colour imported'); ok(JSON.stringify(g.icons) === '["p1","done"]', 'Zen: markers -> icons ' + JSON.stringify(g.icons));
  ok(/ملاحظة طويلة/.test(g.note || ''), 'Zen: note'); ok(g.link === 'https://example.com/goals', 'Zen: link');
  ok(kid(g, 'زيادة المبيعات').emoji === '😄' && kid(g, 'زيادة المبيعات').icons[0] === 'flag', 'Zen: emoji + flag');
  ok(kid(g, 'رضا العملاء').desc.includes('مهم'), 'Zen: labels in desc'); ok(kid(g, 'التوسع').color == null, 'Zen: white fill ignored');
  ok(ch.color === '#1098AD', 'Zen: border colour fallback'); ok(ch.collapsed === true, 'Zen: folded'); ok(/^data:image\/jpeg/.test(ch.img || ''), 'Zen: image from zip'); ok(/تعليق: أولوية/.test(ch.desc || ''), 'Zen: callout');
  ok(!bud.link, 'Zen: internal link ignored'); ok(JSON.stringify(bud.icons) === '["person","cal"]', 'Zen: people/month icons');
  ok(g.sums && g.sums.length === 2 && g.sums[0].t === 'أهداف مالية', 'Zen: summary + boundary -> sums ' + JSON.stringify((g.sums || []).map(s => s.t)));
  const nm = {}; const walk = (n) => { nm[n.id] = n.text; (n.children || []).forEach(walk); }; walk(z.tree);
  ok(z.tree.rels && z.tree.rels.length === 2 && nm[z.tree.rels[0].a] === 'زيادة المبيعات' && nm[z.tree.rels[0].b] === 'مواقع التواصل' && z.tree.rels[0].t === 'يعتمد على', 'Zen: relationship mapped');
  ok(z.tree.rels[1].b === 'root', 'Zen: relationship to root fixed');
  const L1 = kid(l.tree, 'الحجوزات'), L2 = kid(l.tree, 'الميزانية');
  ok(L1.color === '#D6336C', 'XMind8: style colour (styles.xml)'); ok(JSON.stringify(L1.icons) === '["p2","flagg"]', 'XMind8: markers ' + JSON.stringify(L1.icons));
  ok(L1.note === 'تذاكر وفنادق', 'XMind8: note'); ok(L2.link === 'https://example.org/plan', 'XMind8: link'); ok(L2.emoji === '😢' && L2.icons[0] === 'doing', 'XMind8: emoji/task');
  ok(/^data:image\/jpeg/.test(kid(L1, 'الفندق').img || ''), 'XMind8: attachment image');
  ok(L1.sums && L1.sums.length === 2 && L1.sums[0].t === 'حجوزات رئيسية', 'XMind8: summary + boundary');
  const nm2 = {}; walk2 = (n) => { nm2[n.id] = n.text; (n.children || []).forEach(walk2); }; walk2(l.tree);
  ok(l.tree.rels && nm2[l.tree.rels[0].a] === 'الطيران' && l.tree.rels[0].t === 'يكلّف', 'XMind8: relationship');
  // views: radial render has icons/img/sums/rels without errors
  await p.screenshot({ path: 'shots/xm2-view.png' });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
