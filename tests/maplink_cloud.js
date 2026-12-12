// On a device that has not got the map yet, #m/<id> waits for the account's maps and then opens it.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const html = require('fs').readFileSync(require('path').resolve(__dirname, '../src/zakerati.html')); const srv = require('http').createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(html); }).listen(0); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const run = async (hash, remote) => { const ctx = await b.newContext({ viewport: { width: 420, height: 860 } });
    await ctx.addInitScript(remote => { const tree = JSON.stringify({ id: 'root', text: 'من الحساب', children: [{ id: 'k1', text: 'فرع', children: [] }] });
      window.__docs = remote ? { cloudmap1: { title: 'من الحساب', template: 'radial', palette: 'default', folder: '', nc: '', tags: [], tree, updatedAt: Date.now(), ct: Date.now() } } : {};
      const mk = () => ({ docs: Object.entries(window.__docs).map(([id, d]) => ({ id, exists: true, data: () => d })), metadata: { fromCache: false } });
      const col = { doc: id => ({ set: async d => { window.__docs[id] = d; }, delete: async () => {} }), onSnapshot: next => { setTimeout(() => next(mk()), 300); return () => {}; } };
      window.claude = { use: async n => n === 'user' ? { id: async () => 'u9', me: async () => ({ name: 'x', avatarUrl: '' }) } : n === 'db' ? { collection: () => col } : null }; }, remote);
    const p = await ctx.newPage(); await p.goto(base + hash); await p.waitForTimeout(3500);
    const r = await p.evaluate(() => ({ home: !document.querySelector('#home').hidden, text: document.body.innerText.includes('من الحساب'), hash: location.hash })); await ctx.close(); return r; };
  let r = await run('#m/cloudmap1', true); ok(!r.home && r.text && r.hash === '#m/cloudmap1', 'map from the account opens after sync: ' + JSON.stringify(r));
  r = await run('#m/zzzzzz', true); ok(r.home && r.hash === '', 'a link to a map the account does not have lands on home: ' + JSON.stringify(r));
  srv.close(); await b.close(); process.exit(bad ? 1 : 0);
})();
