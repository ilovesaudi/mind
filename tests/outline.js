const { chromium } = require('playwright');
// map as text: shows the outline, edits apply (renames keep notes), indent/outdent buttons, pasted text becomes a new map
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1000, height: 900 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/deep.json'); await p.waitForTimeout(1500); await p.evaluate(() => document.querySelector('#scrim').click()); await p.waitForTimeout(300);
  const tree = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = Object.values(l.maps).find(x => x.title === 'منصة التعلم'); return m.tree; });
  // give a node a note + colour so we can check it survives
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = Object.values(l.maps).find(x => x.title === 'منصة التعلم'); m.tree.children[0].note = 'ملاحظة مهمة'; m.tree.children[0].color = 3; l.current = m.id; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2300);
  await p.click('#bMenu'); await p.click('#mText'); await p.waitForTimeout(700);
  await p.screenshot({ path: 'shots/outline.png' }); const txt = await p.inputValue('#txtArea'); console.log(txt.split('\n').slice(0, 8).join('\n'));
  ok(txt.startsWith('منصة التعلم\n    المحتوى\n'), 'outline starts with the root then indented children');
  ok(/\n {8}الدروس/.test(txt), 'grandchildren are indented one more level');
  const t0 = await tree(); const lines0 = txt.split('\n').length; ok(lines0 === 1 + JSON.stringify(t0).split('"text"').length - 2, `one line per node (${lines0})`);
  // edit: rename المحتوى -> المحتوى التعليمي, add a child, mark a task, delete a line
  let e = txt.replace('    المحتوى\n', '    المحتوى التعليمي\n        [x] درس جديد\n').split('\n'); const di = e.findIndex(l => /^    الدعم$/.test(l)); e.splice(di, 1);
  await p.fill('#txtArea', e.join('\n')); await p.click('#txtApply'); await p.waitForTimeout(900);
  const t1 = await tree(); const c0 = t1.children[0];
  ok(c0.text === 'المحتوى التعليمي' && c0.note === 'ملاحظة مهمة' && c0.color === 3, 'a renamed node keeps its note and colour');
  ok(c0.children.some(c => c.text === 'درس جديد' && (c.icons || []).includes('done')), 'new child added with the done marker');
  ok(!t1.children.some(c => c.text === 'الدعم'), 'a deleted line removes the node');
  // indent button
  await p.click('#bMenu'); await p.click('#mText'); await p.waitForTimeout(500);
  await p.evaluate(() => { const t = document.querySelector('#txtArea'); t.value = 'جذر\nأ\nب'; t.focus(); t.setSelectionRange(4, 5); }); await p.click('#txtIn'); const v = await p.inputValue('#txtArea'); ok(v === 'جذر\n    أ\nب', 'the indent button indents the selected line');
  // pasted text -> new map
  await p.fill('#txtArea', 'رحلة\n- حجز\n  - طيران\n  - فندق\n- أمتعة\n\t- ملابس'); await p.click('#txtNew'); await p.waitForTimeout(1200);
  const cur = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; return { title: m.title, n: JSON.stringify(m.tree).split('"text"').length - 1, top: (m.tree.children || []).map(c => c.text) }; });
  ok(cur.title === 'رحلة' && cur.n === 6 && cur.top.join() === 'حجز,أمتعة', 'pasted outline became a new map: ' + JSON.stringify(cur));
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
