// A map of ~600 KB syncs (the old 230k-character limit blocked it silently); one over 900 KB is flagged, not hidden.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const url = process.env.APP_URL || 'file://' + require('path').resolve(__dirname, '../src/zakerati.html');
  const run = async kb => {
    const ctx = await b.newContext({ viewport: { width: 1100, height: 760 } });
    await ctx.addInitScript(kb => { window.__docs = {};
      const mk = () => ({ docs: Object.entries(window.__docs).map(([id, d]) => ({ id, exists: true, data: () => d })), metadata: { fromCache: false } });
      const col = { doc: id => ({ set: async d => { window.__docs[id] = d; }, delete: async () => { delete window.__docs[id]; } }), onSnapshot: next => { setTimeout(() => next(mk()), 50); return () => {}; } };
      window.claude = { use: async n => n === 'user' ? { id: async () => 'u1', me: async () => ({ name: 'x', avatarUrl: '' }) } : n === 'db' ? { collection: () => col } : null };
      if (!localStorage.getItem('zakerati.v2.u1')) { const img = 'data:image/jpeg;base64,' + 'A'.repeat(kb * 1024 / 5), id = 'big', now = Date.now();
        localStorage.setItem('zakerati.v2.u1', JSON.stringify({ maps: { [id]: { id, title: 'كبيرة', template: 'radial', palette: 'default', folder: '', tags: [], updatedAt: now, ct: now, dirty: true, tree: { id: 'root', text: 'جذر', time: '', desc: '', children: [1, 2, 3, 4, 5].map(i => ({ id: 'c' + i, text: 'ع' + i, time: '', desc: '', img, children: [] })) } } }, current: id, tomb: [], trash: [], folders: [], foldersT: 0, metaDirty: false })); } }, kb);
    const p = await ctx.newPage(); await p.goto(url + '#edit'); await p.waitForTimeout(5000);
    const r = await p.evaluate(() => ({ up: !!window.__docs.big, st: document.querySelector('#sdot').className, tip: document.querySelector('#sdot').parentElement.parentElement.title })); await ctx.close(); return r;
  };
  let r = await run(600); ok(r.up && /s-synced/.test(r.st), '600 KB map reached the cloud: ' + JSON.stringify(r));
  r = await run(1100); ok(!r.up && /s-error/.test(r.st) && /كبيرة/.test(r.tip), '1.1 MB map is flagged, not hidden: ' + JSON.stringify(r));
  await b.close(); process.exit(bad ? 1 : 0);
})();
