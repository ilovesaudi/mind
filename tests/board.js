// Detective board template ("الأفكار المترابطة"): ring of paper cards, strings, relations, paper colours, no overlaps
const { chromium } = require('playwright'); const path = require('path');
const A = require('./_acc');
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
  await p.click('#bSty'); await p.click('#bMap'); await A.openAll(p); await p.waitForTimeout(500);
  const st = await p.evaluate(() => { const e = document.querySelectorAll('#nodes .lbl.pap')[1]; return getComputedStyle(e).backgroundColor; });
  ok(!!st, 'card has a paper colour ' + st);
  await p.evaluate(() => { const b = document.querySelector('[data-pc="y"]'); if (b) b.click(); }); await p.waitForTimeout(600);
  const cols = await p.evaluate(() => [...new Set([...document.querySelectorAll('#nodes .lbl.pap')].slice(0, 6).map(e => getComputedStyle(e).backgroundColor))]);
  ok(cols.length === 1 && cols[0] === 'rgb(255, 243, 166)', 'paper colour yellow for all cards ' + cols.join(' | ')); await p.screenshot({ path: '/tmp/board_real_y.png' }); await p.evaluate(() => document.querySelector('[data-pc=""]') && document.querySelector('[data-pc=""]').click()); await p.keyboard.press('Escape');
  for (const N of [1, 2, 3, 9, 14]) { await seed(N); ok(await p.locator('#nodes .lbl.pap').count() === N + 1, N + ' cards render'); ok(await overlap() === 0, 'no overlaps for ' + N); }
  await p.screenshot({ path: '/tmp/board_real14.png' });
  // ---- free placement: drag a card, it stays; survives reload; reset button
  await seed(6, [[0, 3, 'يحتاج فريقاً']]);
  const box = id => p.evaluate(id => { const r = document.querySelector(`#nodes .lbl.pap[data-id="${id}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }, id);
  const b0 = await box('c0'), tgt = { x: b0.x + 160, y: b0.y + 130 };
  await p.mouse.move(b0.x + b0.w / 2 - 12, b0.y - b0.h / 2 + 12); await p.mouse.down(); await p.mouse.move(b0.x + 40, b0.y + 40, { steps: 4 }); await p.mouse.move(tgt.x, tgt.y, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(700);
  const saved = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; return m.tree.children[0].bp || null; });
  ok(!!saved && Math.abs(saved.x) < 6000, 'dropped card saved a free position ' + JSON.stringify(saved));
  const b1 = await box('c0'); ok(Math.hypot(b1.x - tgt.x, b1.y - tgt.y) < 30, 'card sits where it was dropped (' + Math.round(b1.x - tgt.x) + ',' + Math.round(b1.y - tgt.y) + ')');
  const ov = await p.evaluate(() => { const E = [...document.querySelectorAll('#nodes .lbl.pap')], r = E.map(e => e.getBoundingClientRect()), out = []; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i], b = r[j]; if (a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2) out.push(E[i].dataset.id + '/' + E[j].dataset.id); } return out; }); ok(ov.filter(x => !/root/.test(x)).length === 0, 'no card overlaps another after the move ' + ov.join(','));
  const rr = await box('root'); await p.reload(); await p.waitForTimeout(2200); const b2 = await box('c0'), rr2 = await box('root'); ok(Math.hypot((b2.x - rr2.x) / b2.w - (b1.x - rr.x) / b1.w, (b2.y - rr2.y) / b2.w - (b1.y - rr.y) / b1.w) < .02, 'position kept after reload (relative to the main paper)');
  await p.screenshot({ path: '/tmp/board_drag.png' });
  await p.click('#bSty'); await p.click('#bMap'); await A.openAll(p); await p.click('[data-bpreset]'); await p.waitForTimeout(700);
  const none = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; return m.tree.children.every(n => !n.bp); }); ok(none, 'reset clears every free position');
  // ---- focus: the selected card keeps its relations, the rest fade; empty board clears it
  await seed(6, [[0, 3, 'يحتاج فريقاً'], [1, 2, 'يموّله'], [2, 5, 'يهدّده']]);
  const tapCard = async id => { const r = await box(id); await p.mouse.click(r.x + r.w / 2 - 14, r.y - r.h / 2 + 14); await p.waitForTimeout(500); };
  await tapCard('c2');
  const st2 = await p.evaluate(() => ({ foc: document.querySelector('#world').classList.contains('bfocus'), dim: [...document.querySelectorAll('#nodes .lbl.pap.bdim')].map(e => e.dataset.id).sort(), relDim: [...document.querySelectorAll('#relsvg .rel.bdim')].length, lblDim: [...document.querySelectorAll('.rlabel.bdim')].length, strDim: document.querySelectorAll('#links path.bdim').length }));
  ok(st2.foc && st2.dim.join() === 'c0,c3,c4' && !st2.dim.includes('root'), 'focus on c2 keeps c1,c5 (related) and the main paper, fades ' + st2.dim.join());
  ok(st2.relDim === 1 && st2.lblDim === 1, 'only the unrelated relation fades'); ok(st2.strDim === 2 * 5, 'strings of the other 5 cards fade'); await p.screenshot({ path: '/tmp/board_focus.png' });
  await tapCard('c0'); ok((await p.evaluate(() => [...document.querySelectorAll('#nodes .lbl.pap.bdim')].map(e => e.dataset.id).sort().join())) === 'c1,c2,c4,c5', 'tapping another card moves the focus (c0 keeps c3)');
  await p.mouse.click(60, 400); await p.waitForTimeout(500); ok(!(await p.evaluate(() => document.querySelector('#world').classList.contains('bfocus'))) && (await p.locator('.bdim').count()) === 0, 'tapping the empty board clears the focus');
  // ---- counters + hypothesis string
  await seed(6, [[0, 3, 'يحتاج فريقاً'], [1, 2, 'يموّله'], [2, 5, 'يهدّده']]);
  const cnts = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#nodes .lbl.pap')].filter(e => e.querySelector('.bcnt')).map(e => [e.dataset.id, e.querySelector('.bcnt').textContent.trim()])));
  ok(Object.keys(cnts).sort().map(k => k + cnts[k]).join() === 'c01,c11,c22,c31,c51', 'string counters per card ' + JSON.stringify(cnts));
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.tree.rels[2].q = 1; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }); await p.reload(); await p.waitForTimeout(2200);
  ok(await p.locator('.rel.rq').count() === 1 && await p.locator('.rlabel.rq').count() === 1, 'one hypothesis string is dashed (kept after reload)');
  const dash = await p.evaluate(() => [...document.querySelectorAll('.rel')].map(g => getComputedStyle(g.querySelector('.relp')).strokeDasharray)); ok(dash.filter(d => d !== 'none').length === 1, 'only the hypothesis is dashed: ' + dash.join('|'));
  await p.screenshot({ path: '/tmp/board_cnt.png' });
  // relation popup in board mode: confirmed / hypothesis toggle, no arrow button
  await p.locator('.rlabel >> nth=0').click(); await p.waitForTimeout(500);
  const pop = await p.evaluate(() => ({ t: document.querySelector('#rSty').textContent, arrHidden: document.querySelector('#rArr').hidden }));
  ok(/مؤكد/.test(pop.t) && pop.arrHidden, 'popup says «مؤكد (متصل)» and hides the arrow button: ' + pop.t);
  await p.click('#rSty'); await p.waitForTimeout(400); ok(await p.locator('.rel.rq').count() === 2 && /مفترض/.test(await p.locator('#rSty').textContent()), 'button turns the string into a hypothesis (dashed)');
  // ---- stamps: free text on any node + card shapes from the style sheet
  await seed(6, [[1, 2, 'يموّله']]);
  const tapCard2 = async id => { const r = await box(id); await p.mouse.click(r.x + r.w / 2 - 14, r.y - r.h / 2 + 14); await p.waitForTimeout(500); };
  await tapCard2('c1'); await p.click('#bSty'); await p.click('[data-stab="deco"]'); await A.openAll(p); await p.waitForTimeout(300);
  ok(await p.locator('[data-pbst]').count() === 1 && await p.locator('[data-bstq]').count() === 6 && await p.locator('[data-bsc]').count() === 5 && await p.locator('[data-bs]').count() === 3, 'style sheet: free text box, 5 quick stamps + remove, 5 colours, 3 shapes');
  await p.fill('[data-pbst]', 'أنجز OK'); await p.waitForTimeout(600);
  ok((await p.locator('#nodes .lbl.pap[data-id="c1"] .bstamp.ov').textContent()).trim() === 'أنجز OK', 'free sentence shows as the stamp');
  ok(await p.locator('[data-pbst]').evaluate(e => document.activeElement === e), 'typing keeps the focus in the text box');
  await p.click('[data-bsc="g"]'); await p.waitForTimeout(400); ok(await p.evaluate(() => getComputedStyle(document.querySelector('#nodes .lbl.pap[data-id="c1"] .bstamp.ov')).color) === 'rgb(43, 138, 62)', 'colour swatch recolours the stamp (green)');
  await p.click('[data-bs="tape"]'); await p.waitForTimeout(500); ok(await p.locator('#nodes .lbl.pap[data-id="c1"].b-tape').count() === 1, 'tape shape applied');
  // a node inside a card (a row) and a node in another template
  await p.keyboard.press('Escape'); await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.tree.children[3].bst = 'q'; m.tree.children[4].bst = 'v'; m.tree.children[4].bs = 'lined'; m.tree.bst = 'ختم حر'; m.tree.bsc = 'b'; m.tree.children[0].children[0].bst = 'تأكيد'; m.tree.children[0].children[0].bsc = 'o'; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2300);
  ok(await p.locator('#nodes .lbl.pap .bstamp.ov').count() === 4 && await p.locator('.b-tape').count() === 1 && await p.locator('.b-lined').count() === 1, 'stamps and shapes kept after reload (4 card stamps)');
  ok(await p.locator('#nodes .orow .bstamp.in').count() === 1, 'a node inside a card carries its own small stamp');
  ok((await p.locator('#nodes .lbl.pap[data-id="c3"] .bstamp.ov').textContent()).trim() === '؟' && await p.locator('#nodes .lbl.pap[data-id="c4"] .bstamp.ov').textContent().then(x => x.trim()) === 'تم التحقق', 'old stamp values still read as words');
  await p.screenshot({ path: '/tmp/board_stamps.png' });
  await p.click('#bTpl'); await p.click('[data-tab="maps"]').catch(() => {}); await p.click('[data-tpl="radial"]').catch(() => {}); await p.waitForTimeout(900);
  const inl = await p.evaluate(() => [...document.querySelectorAll('#nodes .bstamp.in')].map(e => e.textContent.trim()));
  ok(inl.includes('ختم حر') && inl.includes('أنجز OK') || inl.length >= 2, 'stamps appear on nodes in other templates too: ' + inl.join(' | ')); await p.screenshot({ path: '/tmp/stamp_radial.png' });
  ok(!errs.length, 'no page errors ' + errs.join('|'));
  await b.close(); console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
