const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const key = process.argv[2] || 'kanban'; const p = await (await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(1500);
  await p.evaluate(key => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = []) => ({ id, text, time: '', desc: '', children: ch });
    const kids = i => [1, 2, 3].map(j => k(`g${i}${j}`, `فرع ${i}.${j} نص أطول قليلاً`));
    const t = k('root', 'الموضوع', [1, 2, 3, 4].map(i => k('c' + i, 'قسم ' + i, kids(i)))); t.sums = [{ id: 's1', a: 'c1', b: 'c2', t: 'ملخص الأول والثاني' }]; t.children[0].sums = [{ id: 's2', a: 'g11', b: 'g12', t: 'ملخص فرعي' }];
    m.tree = t; m.template = key; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, key);
  await p.reload(); await p.waitForTimeout(1800); await p.screenshot({ path: `/tmp/sum_${key}.png` }); await b.close();
})();
