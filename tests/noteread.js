const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m); }; const errs = [];
  const html = require('fs').readFileSync(require('path').resolve(__dirname, '../src/zakerati.html')); const srv = require('http').createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(html); }).listen(0);
  const ctx = await b.newContext({ viewport: { width: 1000, height: 800 } });
  await ctx.addInitScript(() => { if (!localStorage.getItem('zakerati.v2.local')) localStorage.setItem('zakerati.v2.local', JSON.stringify({ maps: { m1: { id: 'm1', title: 'ع', template: 'radial', palette: 'default', folder: '', tags: [], updatedAt: Date.now(), ct: Date.now(), dirty: false, synced: false, tree: { id: 'root', text: 'جذر', time: '', desc: '', children: [{ id: 'a', text: 'فرع', time: '', desc: '', note: 'نص الملاحظة', children: [] }] } } }, current: 'm1', tomb: [], trash: [], folders: [], foldersT: 0, metaDirty: false })); });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://127.0.0.1:' + srv.address().port + '/#edit'); await p.waitForTimeout(2500);
  await p.click('[data-id="a"] .t'); await p.waitForTimeout(500);
  ok(await p.isVisible('#ncard'), 'note card shows');
  await p.click('#ncB'); await p.waitForTimeout(300); ok(await p.evaluate(() => document.querySelector('#ncT').hidden), 'tapping the note text does not open editing');
  await p.click('#ncEdit'); await p.waitForTimeout(300); ok(await p.evaluate(() => !document.querySelector('#ncT').hidden && document.activeElement.id === 'ncT'), 'the pencil opens it for writing');
  console.log(errs.join('\n') || 'no errors'); srv.close(); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
