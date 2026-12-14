const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m); }; const errs = [];
  const html = require('fs').readFileSync(require('path').resolve(__dirname, '../src/zakerati.html')); const srv = require('http').createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(html); }).listen(0);
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.addInitScript(() => { if (!localStorage.getItem('zakerati.v2.local')) { const long = 'عقدة فيها نص طويل جداً يلتف عادة على أكثر من سطر عند عرض ثلاثمئة بكسل تقريباً'; const k = i => ({ id: 'k' + i, text: long + ' ' + i, time: '', desc: '', children: [{ id: 'g' + i, text: 'فرع قصير', time: '', desc: '', children: [] }] });
    localStorage.setItem('zakerati.v2.local', JSON.stringify({ maps: { m1: { id: 'm1', title: 'ع', template: 'radial', palette: 'default', folder: '', tags: [], updatedAt: Date.now(), ct: Date.now(), dirty: false, synced: false, tree: { id: 'root', text: 'جذر', time: '', desc: '', children: [k(1), k(2)] } } }, current: 'm1', tomb: [], trash: [], folders: [], foldersT: 0, metaDirty: false })); } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://127.0.0.1:' + srv.address().port + '/#edit'); await p.waitForTimeout(2500);
  const w = id => p.evaluate(id => { const e = document.querySelector(`[data-id="${id}"]`); return e ? Math.round(e.getBoundingClientRect().width / (parseFloat(getComputedStyle(document.querySelector('#world')||document.body).zoom)||1)) : 0; }, id);
  const w0 = await w('k1'); const h0 = await p.evaluate(() => document.querySelector('[data-id="k1"]').offsetHeight);
  console.log('auto width', w0, 'height', h0);
  // drive through the real tool UI
  await p.click('[data-id="k1"] .t'); await p.waitForTimeout(500);
  await p.click('#bTools'); await p.waitForTimeout(500);
  await p.click('[data-tool="nw"]'); await p.waitForTimeout(300);
  await p.click('[data-nwm="f"]'); await p.waitForTimeout(500);
  const h1 = await p.evaluate(() => document.querySelector('[data-id="k1"]').offsetHeight), w1 = await p.evaluate(() => document.querySelector('[data-id="k1"]').offsetWidth);
  ok(h1 < h0 && w1 > 300, `fit: wider (${w1}) and one line (h ${h0} -> ${h1})`);
  ok(await p.evaluate(() => { const n = JSON.parse(localStorage.getItem('zakerati.v2.local')).maps.m1.tree.children[0]; return n.nw === 'f'; }), 'saved on the node');
  ok(await p.evaluate(() => document.querySelector('[data-id="k2"]').offsetWidth <= 300), 'other node untouched');
  await p.click('[data-nws="a"]'); await p.click('[data-nwm="f"]'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => document.querySelector('[data-id="k2"]').offsetWidth > 300), 'scope «all» reaches every node');
  await p.click('[data-nwm="w"]'); await p.waitForTimeout(300);
  await p.evaluate(() => { const r = document.querySelector('[data-nwr]'); r.value = 420; r.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(400);
  ok(await p.evaluate(() => document.querySelector('[data-id="k2"]').offsetWidth === 420), 'free width 420 applied: ' + await p.evaluate(() => document.querySelector('[data-id="k2"]').offsetWidth));
  await p.click('[data-nwm=""]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.querySelector('[data-id="k2"]').offsetWidth <= 300), 'auto restores the usual width');
  console.log(errs.join('\n') || 'no errors'); srv.close(); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
