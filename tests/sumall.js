const { chromium } = require('playwright');
const KEYS = ['radial', 'radialCW', 'radialCCW', 'organic', 'logicL', 'logicR', 'rtl', 'ltr', 'braceL', 'braceR', 'org', 'orgUp', 'orgBoth', 'listR', 'listL', 'fishL', 'fishR', 'arc', 'snake', 'vert', 'horiz', 'vertCards', 'vertTags', 'horizCards', 'horizPins', 'uthick', 'arcUnder', 'zigzag', 'diag', 'pyramid', 'circles', 'stairs', 'matrixC', 'matrixR', 'funnel', 'eisen', 'mandala', 'bmc', 'swim', 'whys', 'treemap', 'iceberg', 'story', 'week', 'tlscale', 'stepper', 'cork', 'grid', 'quad', 'cards3', 'tchart', 'cycle', 'chevrons', 'venn', 'honey', 'bubbles', 'vertAlt', 'decL', 'decR', 'flow', 'kanban', 'gantt', 'calendar', 'journey', 'sunburst', 'concept', 'golden'];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const only = process.argv[2] ? process.argv[2].split(',') : KEYS; const bad = [];
  for (const key of only) {
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(1500);
    await p.evaluate(key => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = []) => ({ id, text, time: '', desc: '', children: ch });
      const kids = i => [1, 2, 3].map(j => k(`g${i}${j}`, `فرع ${i}.${j} نص أطول قليلاً`));
      const t = k('root', 'الموضوع', [1, 2, 3, 4].map(i => k('c' + i, 'قسم ' + i, kids(i)))); t.sums = [{ id: 's1', a: 'c1', b: 'c2', t: 'ملخص الأول والثاني' }]; t.children[0].sums = [{ id: 's2', a: 'g11', b: 'g12', t: 'ملخص فرعي' }];
      m.tree = t; m.template = key; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, key);
    await p.reload(); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => {
      const nodes = [...document.querySelectorAll('#nodes [data-id]')].map(e => ({ id: e.dataset.id, r: e.getBoundingClientRect(), cls: e.className }));
      const out = []; const own = { s1: new Set(['root', 'c1', 'c2', 'g11', 'g12', 'g13', 'g21', 'g22', 'g23']), s2: new Set(['c1', 'g11', 'g12']) };
      const ov = (a, b, m = 1) => a.left < b.right - m && a.right > b.left + m && a.top < b.bottom - m && a.bottom > b.top + m;
      document.querySelectorAll('.sumg').forEach(g => { const id = g.dataset.sum, bb = g.querySelector('.sump').getBoundingClientRect(), lab = document.querySelector(`.sumn[data-sum="${id}"]`).getBoundingClientRect();
        nodes.forEach(n => { if (own[id].has(n.id)) { if (id === 's1' && ov(bb, n.r, 2)) out.push(['bracket crosses its own node', id, n.id]); return; } if (ov(bb, n.r, 2)) out.push(['bracket on node', id, n.id]); if (ov(lab, n.r, 2)) out.push(['label on node', id, n.id]); if (own[id].has(n.id)) return; });
        nodes.forEach(n => { if (own[id].has(n.id) && ov(lab, n.r, 2)) out.push(['label on own node', id, n.id]); }); });
      return { sums: document.querySelectorAll('.sumg').length, out };
    });
    if (r.out.length) bad.push([key, r.sums, [...new Set(r.out.map(x => x[0] + ' ' + x[1] + '→' + x[2]))].slice(0, 4).join('; ')]);
    if (errs.length) bad.push([key, 'JS error', errs[0]]);
    await p.close();
  }
  console.log('templates with overlap:', bad.length, '/', only.length); bad.forEach(x => console.log(x.join(' | '))); await b.close();
})();
