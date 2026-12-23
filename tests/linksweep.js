// Every template: a web-link node (lt:'w', lm:'m', picture) must show its card (picture + host footer) inside the page, none hidden.
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const errs = []; const img = 'data:image/png;base64,' + fs.readFileSync('/tmp/img.b64', 'utf8').trim();
  const html = fs.readFileSync(require('path').resolve(__dirname, '../src/zakerati.html')); const srv = require('http').createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(html); }).listen(0); const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const keys = await (async () => { const p = await (await b.newContext()).newPage(); await p.goto(url + '#edit'); await p.waitForTimeout(1500); const k = await p.evaluate(() => Object.keys(TEMPLATES)).catch(() => null); return k; })();
  let tk = keys; if (!tk) { const s = html.toString(); tk = [...s.slice(s.indexOf('const TEMPLATES = {')).split('\n};')[0].matchAll(/^\s{0,4}([a-z0-9]+): \{/gm)].map(m => m[1]); }
  const res = [];
  for (const t of tk) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
    await ctx.addInitScript(([t, img]) => { const L = (i, extra) => Object.assign({ id: 'n' + i, text: 'موقع ' + i, time: '', desc: '', children: [], link: 'https://example.com/page' + i, lt: 'w', lm: 'm', lki: img, lkt: 'عنوان الصفحة ' + i }, extra || {});
      localStorage.setItem('zakerati.v2.local', JSON.stringify({ maps: { m1: { id: 'm1', title: 'ع', template: t, palette: 'default', folder: '', tags: [], updatedAt: Date.now(), ct: Date.now(), dirty: false, synced: false, tree: { id: 'root', text: 'روابط', time: '', desc: '', children: [L(1), L(2), L(3)] } } }, current: 'm1', tomb: [], trash: [], folders: [], foldersT: 0, metaDirty: false })); }, [t, img]);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(t + ': ' + e.message)); await p.goto(url + '#edit'); await p.waitForTimeout(1800);
    const r = await p.evaluate(() => { const vis = e => { const q = e.getBoundingClientRect(); return q.width > 8 && q.height > 8; }; const foot = [...document.querySelectorAll('.lcf')].filter(vis).length, pic = [...document.querySelectorAll('img.lci, .lci')].filter(vis).length; return { foot, pic }; });
    res.push([t, r.pic, r.foot]); await ctx.close();
  }
  console.log('template | pictures | footers'); res.forEach(r => console.log((r[1] >= 3 && r[2] >= 3 ? 'OK   ' : 'MISS ') + r.join(' | ')));
  console.log(errs.join('\n') || 'no errors'); srv.close(); await b.close();
})();
