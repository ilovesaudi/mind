const { chromium } = require('playwright');
const KEYS = ['radial', 'radialCW', 'radialCCW', 'organic', 'logicL', 'logicR', 'rtl', 'ltr', 'braceL', 'braceR', 'org', 'orgUp', 'orgBoth', 'listR', 'listL', 'fishL', 'fishR', 'arc', 'snake', 'vert', 'horiz', 'vertCards', 'vertTags', 'horizCards', 'horizPins', 'uthick', 'arcUnder', 'zigzag', 'diag', 'pyramid', 'circles', 'stairs', 'matrixC', 'matrixR', 'funnel', 'eisen', 'mandala', 'bmc', 'swim', 'whys', 'treemap', 'iceberg', 'story', 'week', 'tlscale', 'stepper', 'cork', 'grid', 'quad', 'cards3', 'tchart', 'cycle', 'chevrons', 'venn', 'honey', 'bubbles', 'vertAlt', 'decL', 'decR', 'flow', 'kanban', 'gantt', 'calendar', 'journey', 'sunburst', 'concept', 'golden'];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const only = process.argv[2] ? process.argv[2].split(',') : KEYS; const bad = []; let worse = 0;
  for (const key of only) {
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(1200);
    await p.evaluate(key => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = [], x = {}) => Object.assign({ id, text, time: '', desc: '', children: ch }, x);
      const co = i => ({ co: 'وسيلة شرح طويلة نسبياً رقم ' + i + ' لتأخذ سطرين', cp: '' });
      m.tree = k('root', 'الموضوع', [1, 2, 3, 4].map(i => k('c' + i, 'قسم ' + i, [1, 2, 3].map(j => k(`g${i}${j}`, `فرع ${i}.${j}`, [], j === 2 ? co(i * 10 + j) : {})), co(i)))); m.template = key; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, key);
    const t0 = Date.now(); await p.reload(); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => {
      const nodes = [...document.querySelectorAll('#nodes [data-id]')].map(e => ({ id: e.dataset.id, el: e, r: e.getBoundingClientRect() })).filter(x => x.r.width > 2);
      const cos = [...document.querySelectorAll('.callout')].map(e => ({ id: e.dataset.co, el: e, r: e.getBoundingClientRect() }));
      const ov = (a, b, m = 2) => a.left < b.right - m && a.right > b.left + m && a.top < b.bottom - m && a.bottom > b.top + m; let n = 0;
      cos.forEach((c, i) => { nodes.forEach(x => { if (x.id !== c.id && !x.el.contains(c.el) && !c.el.contains(x.el) && ov(c.r, x.r)) n++; }); cos.forEach((d, j) => { if (j > i && ov(c.r, d.r)) n++; }); });
      return { bubbles: cos.length, overlaps: n };
    });
    if (r.overlaps) bad.push([key, r.bubbles + ' bubbles', r.overlaps + ' overlaps']);
    if (errs.length) bad.push([key, 'JS error', errs[0]]);
    await p.close();
  }
  console.log('templates with a bubble overlapping something:', bad.length, '/', only.length); bad.forEach(x => console.log(x.join(' | '))); await b.close();
})();
