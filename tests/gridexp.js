const { chromium } = require('playwright'); const fs = require('fs');
// A4 box grid exported: page-sized picture, empty boxes as plain empty boxes (no dashes, no plus)
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  await ctx.addInitScript(() => { window.__saves = []; window.claude = { use: async n => n === 'downloads' ? { save: async o => { const d = o.data; let b64, txt = ''; if (d instanceof Blob) { const u = new Uint8Array(await d.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); b64 = btoa(s); } else { txt = d; b64 = btoa(unescape(encodeURIComponent(d))); } window.__saves.push({ name: o.filename, b64, txt }); } } : null }; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let k = 0; const id = () => 'n' + (k++) + Math.random().toString(36).slice(2, 5); const mk = (t, x) => Object.assign({ id: id(), text: t, time: '', desc: '', children: [] }, x || {});
    const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.template = 'grid';
    m.tree = { id: 'root', text: 'تنظيم أغراض المستودع', time: '', desc: '', sty: { hl: '#FFE27A' }, mst: { po: 'p' }, children: [mk('علبة الفيتامينات', { sty: { hl: '#FF9CB8' } }), mk('علبة التبخير'), mk('علبة النظارات'), mk(''), mk('حقيبة المفاتيح')] }; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2300);
  await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click('[data-exp="png"]'); await p.waitForFunction(() => window.__saves.length >= 1, null, { timeout: 40000 });
  const png = await p.evaluate(() => window.__saves[0].b64); fs.writeFileSync('/tmp/grid-export.png', Buffer.from(png, 'base64'));
  const dim = await p.evaluate(src => new Promise(r => { const i = new Image(); i.onload = () => r([i.width, i.height]); i.src = 'data:image/png;base64,' + src; }), png); console.log('png', dim.join('x'), 'ratio', (dim[1] / dim[0]).toFixed(3)); ok(Math.abs(dim[1] / dim[0] - 1.414) < 0.03, 'the picture has the A4 proportions (1.414)');
  await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click('[data-exp="svg"]'); await p.waitForFunction(() => window.__saves.length >= 2, null, { timeout: 40000 });
  const svg = Buffer.from(await p.evaluate(() => window.__saves[1].b64), 'base64').toString('utf8'); fs.writeFileSync('/tmp/grid-export.svg', svg); const vb = svg.match(/viewBox="0 0 (\d+) (\d+)"/); console.log('svg', vb[1], vb[2], (vb[2] / vb[1]).toFixed(3)); ok(!/＋/.test(svg), 'no plus sign in the svg');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
