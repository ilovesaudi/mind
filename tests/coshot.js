const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const key = process.argv[2]; const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(1200);
  await p.evaluate(key => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = [], x = {}) => Object.assign({ id, text, time: '', desc: '', children: ch }, x);
    const co = i => ({ co: 'وسيلة شرح طويلة نسبياً رقم ' + i + ' لتأخذ سطرين', cp: '' });
    m.tree = k('root', 'الموضوع', [1, 2, 3, 4].map(i => k('c' + i, 'قسم ' + i, [1, 2, 3].map(j => k(`g${i}${j}`, `فرع ${i}.${j}`, [], j === 2 ? co(i * 10 + j) : {})), co(i)))); m.template = key; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, key);
  await p.reload(); await p.waitForTimeout(1500); await p.screenshot({ path: `/tmp/co_${key}.png` });
  const info = await p.evaluate(() => { const nodes = [...document.querySelectorAll('#nodes [data-id]')].map(e => ({ id: e.dataset.id, el: e, r: e.getBoundingClientRect() })).filter(x => x.r.width > 2); const cos = [...document.querySelectorAll('.callout')]; const ov = (a, b, m = 2) => a.left < b.right - m && a.right > b.left + m && a.top < b.bottom - m && a.bottom > b.top + m; const out = []; cos.forEach(c => { const cr = c.getBoundingClientRect(); nodes.forEach(x => { if (x.id !== c.dataset.co && !x.el.contains(c) && !c.contains(x.el) && ov(cr, x.r)) out.push(c.dataset.co + ' over ' + x.id + ' ' + x.el.className.slice(0, 30)); }); }); return out.slice(0, 6); });
  console.log(info); await b.close();
})();
