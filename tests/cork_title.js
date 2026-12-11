const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 860 } })).newPage(); let bad = 0;
  const url = process.env.APP_URL || 'file://' + require('path').resolve(__dirname, '../src/zakerati.html');
  for (const pb of ['', 'g', 'k', 'w']) {
    await p.goto(url + '#edit'); await p.waitForTimeout(1800);
    await p.evaluate(pb => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.template = 'cork'; m.tree = { id: 'root', text: 'عنوان اللوح', time: '', desc: '', mst: { pb }, children: ['أ', 'ب', 'ج'].map((t, i) => ({ id: 'c' + i, text: t, time: '', desc: '', children: [] })) }; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, pb);
    await p.reload(); await p.waitForTimeout(1800);
    const r = await p.evaluate(() => { const t = document.querySelector('.bigtitle'), bd = document.querySelector('.corkbd'); if (!t || !bd) return null; const a = t.getBoundingClientRect(), c = bd.getBoundingClientRect(), n = [...document.querySelectorAll('.stk')].map(e => e.getBoundingClientRect().top); return { inside: a.top >= c.top && a.bottom <= c.bottom && a.left >= c.left && a.right <= c.right, centered: Math.abs((a.left + a.right) / 2 - (c.left + c.right) / 2) < 4, above: a.bottom <= Math.min(...n) + 8 }; });
    const ok = r && r.inside && r.centered && r.above; if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', 'title inside board', pb || 'cork', JSON.stringify(r));
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
