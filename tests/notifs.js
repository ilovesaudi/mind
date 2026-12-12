// Notification centre: a map over the sync limit leaves a lasting entry, a red badge on ⋯, a strip on the home page; it resolves itself when fixed.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m); }; const errs = [];
  const html = require('fs').readFileSync(require('path').resolve(__dirname, '../src/zakerati.html')); const srv = require('http').createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(html); }).listen(0); const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const ctx = await b.newContext({ viewport: { width: 420, height: 860 } });
  await ctx.addInitScript(() => { window.__docs = {};
    const mk = () => ({ docs: Object.entries(window.__docs).map(([id, d]) => ({ id, exists: true, data: () => d })), metadata: { fromCache: false } });
    const col = { doc: id => ({ set: async d => { window.__docs[id] = d; }, delete: async () => { delete window.__docs[id]; } }), onSnapshot: next => { setTimeout(() => next(mk()), 50); return () => {}; } };
    window.claude = { use: async n => n === 'user' ? { id: async () => 'u1', me: async () => ({ name: 'x', avatarUrl: '' }) } : n === 'db' ? { collection: () => col } : null };
    if (localStorage.getItem('zakerati.shrink') === '1') { localStorage.removeItem('zakerati.shrink'); const l = JSON.parse(localStorage.getItem('zakerati.v2.u1')); const m = l.maps.big; m.tree.children.forEach(c => delete c.img); m.updatedAt = Date.now() + 5; m.dirty = true; localStorage.setItem('zakerati.v2.u1', JSON.stringify(l)); }
    if (!localStorage.getItem('zakerati.v2.u1')) { const img = 'data:image/jpeg;base64,' + 'A'.repeat(1100 * 1024 / 5), id = 'big', now = Date.now();
      localStorage.setItem('zakerati.v2.u1', JSON.stringify({ maps: { [id]: { id, title: 'مواقع مهمة', template: 'radial', palette: 'default', folder: '', tags: [], updatedAt: now, ct: now, dirty: true, tree: { id: 'root', text: 'جذر', time: '', desc: '', children: [1, 2, 3, 4, 5].map(i => ({ id: 'c' + i, text: 'ع' + i, time: '', desc: '', img, children: [] })) } } }, current: id, tomb: [], trash: [], folders: [], foldersT: 0, metaDirty: false })); } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(url + '#edit'); await p.waitForTimeout(5000);
  ok(await p.evaluate(() => !!document.querySelector('#bMenu .nbadge')), 'red badge on ⋯');
  await p.click('#bMenu'); ok(await p.evaluate(() => /1/.test(document.querySelector('#mNotif').textContent) && !!document.querySelector('#mNotif .nbadge')), 'menu item shows the count');
  await p.click('#mNotif'); await p.waitForTimeout(500);
  const t = await p.evaluate(() => document.querySelector('#notifBody').innerText); ok(/تجاوزت حد المزامنة/.test(t) && /مواقع مهمة/.test(t) && /افتح الخريطة/.test(t), 'centre lists the map: ' + t.replace(/\n+/g, ' | ').slice(0, 120));
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('zakerati.notif')).length === 1), 'kept in localStorage');
  await p.click('#xNotif'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => !!document.querySelector('#bMenu .nbadge')), 'badge stays while the problem is unresolved');
  // fix: shrink the map
  await p.evaluate(() => localStorage.setItem('zakerati.shrink', '1')); await p.waitForTimeout(800);
  await p.reload(); await p.waitForTimeout(5000);
  ok(await p.evaluate(() => { const n = JSON.parse(localStorage.getItem('zakerati.notif') || '[]'); return n.length === 1 && n[0].ok === 1; }), 'resolved by itself after the map got small');
  ok(await p.evaluate(() => !document.querySelector('#bMenu .nbadge')), 'badge gone');
  // home strip
  await p.evaluate(() => { localStorage.setItem('zakerati.notif', JSON.stringify([{ k: 'space', ty: 'space', ti: 'مساحة', tx: 'x', t: Date.now(), rd: 0, ok: 0 }])); });
  await p.reload(); await p.waitForTimeout(3000);
  await p.evaluate(() => { const b = document.querySelector('#bClose'); if (b) b.click(); }); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => !!document.querySelector('#home .hm-alert') && !!document.querySelector('#hmMenu .nbadge')), 'home shows the red strip and the badge');
  await p.click('.hm-alert'); await p.waitForTimeout(500); ok(await p.evaluate(() => document.querySelector('#shNotif').classList.contains('on')), 'strip opens the centre');
  console.log(errs.join('\n') || 'no errors'); await b.close(); srv.close(); process.exit(bad || errs.length ? 1 : 0);
})();
