// A link to one of my own maps: #m/<id> opens it for editing; the address follows the open map; the link sheet offers copy.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m); }; const errs = [];
  const html = require('fs').readFileSync(require('path').resolve(__dirname, '../src/zakerati.html')); const srv = require('http').createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(html); }).listen(0); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const ctx = await b.newContext({ viewport: { width: 420, height: 860 }, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.addInitScript(() => { if (!localStorage.getItem('zakerati.v2.local')) { const mk = (id, t, ch) => ({ id, title: t, template: 'radial', palette: 'default', folder: '', tags: [], updatedAt: Date.now(), ct: Date.now(), dirty: false, synced: false, tree: { id: 'root', text: t, time: '', desc: '', children: ch.map((x, i) => ({ id: id + i, text: x, time: '', desc: '', children: [] })) } });
    localStorage.setItem('zakerati.v2.local', JSON.stringify({ maps: { mapaaa: mk('mapaaa', 'الأولى', ['أ']), mapbbb: mk('mapbbb', 'الثانية', ['ب', 'ج']) }, current: 'mapaaa', tomb: [], trash: [], folders: [], foldersT: 0, metaDirty: false })); } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(base + '#m/mapbbb'); await p.waitForTimeout(2500);
  ok(await p.evaluate(() => document.querySelector('.bigtitle, .t') && /الثانية/.test(document.body.innerText) && document.querySelector('#home').hidden), 'the link opens the map (not the home screen)');
  ok(await p.evaluate(() => location.hash === '#m/mapbbb' && document.title === 'الثانية'), 'address and tab name follow the map: ' + await p.evaluate(() => location.hash + ' ' + document.title));
  await p.click('#bMenu'); ok(await p.evaluate(() => !document.querySelector('#mLink').hidden), 'menu has the link item');
  await p.click('#mLink'); await p.waitForTimeout(400);
  const u = await p.evaluate(() => document.querySelector('#lkUrl').value); ok(/#m\/mapbbb$/.test(u), 'link sheet shows the map link: ' + u);
  await p.click('[data-lk="copy"]'); await p.waitForTimeout(300); ok(await p.evaluate(() => navigator.clipboard.readText()) === u, 'copy puts the link on the clipboard');
  await p.click('#xLink'); await p.waitForTimeout(300);
  await p.click('#bClose'); await p.waitForTimeout(1000);
  ok(await p.evaluate(() => location.hash === '' && document.title === 'ذاكرتي'), 'home screen clears the address and the name');
  await p.click('#hmMenu'); ok(await p.evaluate(() => document.querySelector('#mLink').hidden), 'no link item on the home screen');
  const p2 = await ctx.newPage(); await p2.goto(base + '#m/nope1234'); await p2.waitForTimeout(2500);
  ok(await p2.evaluate(() => !document.querySelector('#home').hidden), 'an unknown map link lands on the home screen');
  console.log(errs.join('\n') || 'no errors'); srv.close(); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
