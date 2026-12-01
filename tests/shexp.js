const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 1100, height: 820 }, deviceScaleFactor: 2, acceptDownloads: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = [], x = {}) => Object.assign({ id, text, time: '', desc: '', children: ch }, x);
    m.template = 'radial'; m.tree = k('root', 'أشكال', [k('a', 'قلب', [], { sty: { sh: 'heart' } }), k('b', 'اقتباس', [], { sty: { sh: 'qt' } }), k('c', 'قاعدة', [], { sty: { sh: 'cyl' } }), k('d', 'زوايا', [], { sty: { sh: 'cn' } })]); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2500);
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), (async () => { await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click('[data-exp="svg"]'); })()]);
  const svg = fs.readFileSync(await d.path(), 'utf8'); ok(/>“</.test(svg) || /“/.test(svg), 'SVG keeps the quote marks as text'); ok((svg.match(/<path/g) || []).length > 6, 'shape outlines are in the SVG (' + (svg.match(/<path/g) || []).length + ' paths)'); ok(/قاعدة/.test(svg), 'texts present');
  const [d2] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), (async () => { await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click('[data-exp="png"]'); })()]);
  fs.copyFileSync(await d2.path(), '/tmp/shapes_export.png'); ok(fs.statSync('/tmp/shapes_export.png').size > 15000, 'PNG export works');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
