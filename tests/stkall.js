const { chromium } = require('playwright');
const KEYS = ['radial', 'radialCW', 'radialCCW', 'organic', 'logicL', 'logicR', 'rtl', 'ltr', 'braceL', 'braceR', 'org', 'orgUp', 'orgBoth', 'listR', 'listL', 'fishL', 'fishR', 'arc', 'snake', 'vert', 'horiz', 'vertCards', 'vertTags', 'horizCards', 'horizPins', 'uthick', 'arcUnder', 'zigzag', 'diag', 'pyramid', 'circles', 'stairs', 'matrixC', 'matrixR', 'funnel', 'eisen', 'mandala', 'bmc', 'swim', 'whys', 'treemap', 'iceberg', 'story', 'week', 'tlscale', 'stepper', 'cork', 'grid', 'quad', 'cards3', 'tchart', 'cycle', 'chevrons', 'venn', 'honey', 'bubbles', 'vertAlt', 'decL', 'decR', 'flow', 'kanban', 'gantt', 'calendar', 'journey', 'sunburst', 'concept', 'golden'];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const bad = [];
  for (const key of KEYS) {
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(1200);
    await p.evaluate(key => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = [], x = {}) => Object.assign({ id, text, time: '', desc: '', children: ch }, x);
      m.tree = k('root', 'الموضوع', [1, 2, 3].map(i => k('c' + i, 'قسم ' + i, [1, 2].map(j => k(`g${i}${j}`, `فرع ${i}.${j}`, [], j === 1 ? { stk: 'rocket', ss: i === 2 ? 's' : '' } : {})), { stk: i === 1 ? 'light-bulb' : i === 3 ? 'briefcase' : '', ss: i === 3 ? 'l' : '' }))); m.template = key; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, key);
    await p.reload(); await p.waitForTimeout(1200);
    const r = await p.evaluate(() => { const imgs = [...document.querySelectorAll('#nodes img[data-stkr]')]; return { n: imgs.length, vis: imgs.filter(i => { const q = i.getBoundingClientRect(); return q.width > 5 && q.height > 5; }).length }; });
    if (errs.length || r.n < 3 || r.vis < r.n) bad.push([key, JSON.stringify(r), errs[0] || '']);
    await p.close();
  }
  console.log('templates with a sticker problem:', bad.length, '/', KEYS.length); bad.forEach(x => console.log(x.join(' | '))); await b.close();
})();
