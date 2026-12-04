// Detective board template ("الأفكار المترابطة"): ring of paper cards, strings, relations, paper colours, no overlaps
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const url = 'file://' + path.resolve(__dirname, '../site/index.html') + '#edit'; let bad = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) bad++; };
  const c = await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 }); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const seed = async (N, rels) => { await p.goto(url); await p.waitForTimeout(1800); await p.evaluate(([N, rels]) => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = [], x = {}) => Object.assign({ id, text, children: ch }, x);
    const names = ['التسويق', 'المنتج', 'التمويل', 'الفريق', 'الجدول الزمني', 'المخاطر', 'القانونية', 'الشركاء', 'المبيعات', 'الدعم', 'التقنية', 'العلامة'];
    m.template = 'radial'; m.title = 'إطلاق مشروعي'; m.tree = k('root', 'إطلاق مشروعي', Array.from({ length: N }, (_, i) => k('c' + i, names[i % 12] + (i >= 12 ? ' ' + i : ''), [k('c' + i + 'a', 'نقطة أولى طويلة قليلاً للبطاقة'), k('c' + i + 'b', 'نقطة ثانية'), k('c' + i + 'c', 'نقطة ثالثة')].slice(0, 1 + i % 3))));
    if (rels) m.tree.rels = rels.map((r, i) => ({ id: 'r' + i, a: 'c' + r[0], b: 'c' + r[1], t: r[2] }));
    localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, [N, rels]); await p.reload(); await p.waitForTimeout(2200);
    await p.click('#bTpl'); await p.click('[data-tab="dg"]'); await p.click('[data-tpl="board"]'); await p.waitForTimeout(900); };
  const overlap = () => p.evaluate(() => { const r = [...document.querySelectorAll('#nodes .lbl.pap')].map(e => e.getBoundingClientRect()); let n = 0; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i], b = r[j]; if (a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2) n++; } return n; });
  await seed(6, [[0, 3, 'يحتاج فريقاً'], [1, 2, 'يموّله'], [2, 5, 'يهدّده']]);
  ok(await p.locator('#nodes .lbl.pap').count() === 7, '6 cards + the main paper'); ok(await p.locator('#world.boardmode').count() === 1, 'board mode class');
  ok(await p.locator('#links path').count() === 12, '6 strings + 6 shadows'); ok(await p.locator('.rel').count() === 3 && await p.locator('.rlabel').count() === 3, '3 relations drawn with tags');
  ok(await overlap() === 0, 'no overlapping papers (6)'); await p.screenshot({ path: '/tmp/board_real.png' });
  // paper colour
  await p.click('#bSty'); await p.click('[data-stab="map"]'); await p.waitForTimeout(500);
  const st = await p.evaluate(() => { const e = document.querySelectorAll('#nodes .lbl.pap')[1]; return getComputedStyle(e).backgroundColor; });
  ok(!!st, 'card has a paper colour ' + st);
  await p.evaluate(() => { const b = document.querySelector('[data-pc="y"]'); if (b) b.click(); }); await p.waitForTimeout(600);
  const cols = await p.evaluate(() => [...new Set([...document.querySelectorAll('#nodes .lbl.pap')].slice(0, 6).map(e => getComputedStyle(e).backgroundColor))]);
  ok(cols.length === 1 && cols[0] === 'rgb(255, 243, 166)', 'paper colour yellow for all cards ' + cols.join(' | ')); await p.screenshot({ path: '/tmp/board_real_y.png' }); await p.evaluate(() => document.querySelector('[data-pc=""]') && document.querySelector('[data-pc=""]').click()); await p.keyboard.press('Escape');
  for (const N of [1, 2, 3, 9, 14]) { await seed(N); ok(await p.locator('#nodes .lbl.pap').count() === N + 1, N + ' cards render'); ok(await overlap() === 0, 'no overlaps for ' + N); }
  await p.screenshot({ path: '/tmp/board_real14.png' });
  ok(!errs.length, 'no page errors ' + errs.join('|'));
  await b.close(); console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
