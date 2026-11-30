const { chromium } = require('playwright'); const fs = require('fs');
// node shapes (13) and an inner fill colour independent of the border colour
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await ctx.addInitScript(() => { window.__saves = []; window.claude = { use: async n => n === 'downloads' ? { save: async o => { let d = o.data; if (d instanceof Blob) d = await d.text(); window.__saves.push({ name: o.filename, data: typeof d === 'string' ? d : '' }); } } : null }; });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  const SH = ['pill', 'round', 'rect', 'ell', 'line', 'dia', 'hex', 'oct', 'para', 'doc', 'tag', 'chev', 'cloud'];
  await p.evaluate(sh => { const mk = (t, s) => ({ id: 'n' + Math.random().toString(36).slice(2, 8), text: t, time: '', desc: '', children: [], sty: { sh: s } });
    const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.template = 'logicR'; m.tree = { id: 'root', text: 'الأشكال', time: '', desc: '', children: sh.map((s, i) => { const n = mk('شكل ' + s, s); if (i % 3 === 0) n.sty.bg = ['#FFF3BF', '#D0EBFF', '#FFD8E8', '#D3F9D8'][i % 4]; n.children = [mk('فرع داخلي', s)]; return n; }) }; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, SH);
  await p.reload(); await p.waitForTimeout(2300); await p.screenshot({ path: 'shots/shapes.png' });
  ok(await p.locator('#nodes .shp').count() === 16, 'drawn shapes have their outline svg (' + await p.locator('#nodes .shp').count() + ')');
  // UI: select a node, pick shape + fill
  await p.locator('.tn [data-title]').nth(2).click({ force: true }); await p.waitForTimeout(250); await p.click('#bSty'); await p.waitForTimeout(300);
  ok(await p.locator('[data-sh]').count() >= 13, 'shape picker lists ' + await p.locator('[data-sh]').count() + ' shapes');
  await p.click('[data-sh="hex"]'); await p.waitForTimeout(300); await p.click('[data-bg="#E5DBFF"]'); await p.waitForTimeout(400);
  const st = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const o = []; (function w(n) { if (n.sty && n.sty.bg === '#E5DBFF') o.push(n.sty); (n.children || []).forEach(w); })(m.tree); return JSON.stringify(o); }); console.log('sty:', st); ok(/hex/.test(st) && /E5DBFF/.test(st), 'shape and fill saved on the node');
  await p.click('[data-bg=""]'); await p.waitForTimeout(300); ok(!/E5DBFF/.test(await p.evaluate(() => localStorage.getItem('zakerati.v2.local'))), '«تلقائية» removes the fill');
  await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click('[data-exp="svg"]'); await p.waitForFunction(() => window.__saves.length >= 1, null, { timeout: 30000 });
  const sv = await p.evaluate(() => window.__saves[0].data); fs.writeFileSync('shots/shapes.svg', sv); console.log('svg', sv.length, (sv.match(/<path/g) || []).length); ok(sv.length > 1000, 'SVG export works with shapes');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
