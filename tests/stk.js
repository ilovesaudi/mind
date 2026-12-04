const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const A = require('./_acc');
const root = path.resolve(__dirname, '../site'); const mime = { html: 'text/html', js: 'text/javascript', svg: 'image/svg+xml', css: 'text/css', json: 'application/json', woff2: 'font/woff2', png: 'image/png', webmanifest: 'application/json' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': mime[f.split('.').pop()] || 'application/octet-stream' }); r.end(d); }); });
(async () => {
  await new Promise(r => srv.listen(8765, r)); const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, acceptDownloads: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('requestfailed', r => { if (/stickers/.test(r.url())) errs.push('failed ' + r.url()); });
  await p.goto('http://localhost:8765/#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = []) => ({ id, text, time: '', desc: '', children: ch }); m.template = 'radial'; m.tree = k('root', 'خطة المشروع', [k('a', 'الإطلاق'), k('b', 'الميزانية'), k('c', 'الفريق'), k('d', 'الأفكار')]); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2500);
  const pick = async (id, key, size) => { await p.locator(`#nodes .tn[data-id="${id}"]`).first().click(); await p.click('#bSty'); await p.waitForTimeout(250); await p.click('[data-stab="deco"]'); await A.openAll(p); await p.waitForTimeout(250);
    await p.fill('#stkQ', key); await p.waitForTimeout(250); await p.locator('.stkb').first().click(); await p.waitForTimeout(300); if (size) { await p.click(`[data-ss="${size}"]`); await p.waitForTimeout(200); } await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300); };
  await p.locator('#nodes .tn[data-id="root"]').first().click(); await p.click('#bSty'); await p.waitForTimeout(250); await p.click('[data-stab="deco"]'); await A.openAll(p); await p.waitForTimeout(250);
  ok(await p.locator('.stkb').count() >= 180, 'picker lists the stickers (' + await p.locator('.stkb').count() + ')');
  await p.fill('#stkQ', 'rocket'); await p.waitForTimeout(200); ok(await p.locator('.stkb').count() === 1, 'English search: rocket → 1'); await p.fill('#stkQ', 'صاروخ'); await p.waitForTimeout(200); ok(await p.locator('.stkb').count() === 1, 'Arabic search: صاروخ → 1');
  await p.fill('#stkQ', ''); await p.click('[data-stkc="health"]'); await p.waitForTimeout(200); const hc = await p.locator('.stkb').count(); ok(hc > 5 && hc < 40, 'category filter: health = ' + hc); await p.click('[data-stkc=""]');
  await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  await pick('root', 'مصباح', 'l'); await pick('a', 'صاروخ'); await pick('b', 'كيس'); await pick('c', 'مصافحة', 's'); await pick('d', 'دماغ');
  ok(await p.locator('#nodes img[data-stkr]').count() === 5, 'five stickers on the map');
  const sizes = await p.evaluate(() => [...document.querySelectorAll('#nodes .tn')].map(t => [t.dataset.id, t.querySelector('img[data-stkr]') ? Math.round(t.querySelector('img[data-stkr]').getBoundingClientRect().width) : 0]));
  console.log(JSON.stringify(sizes)); const S = Object.fromEntries(sizes); ok(S.root > S.a && S.a > S.c, 'sizes: large > medium > small');
  const ok2 = await p.evaluate(async () => { const imgs = [...document.querySelectorAll('#nodes img[data-stkr]')]; return imgs.every(i => i.complete && i.naturalWidth > 0); }); ok(ok2, 'all sticker files load');
  await p.screenshot({ path: '/tmp/stk_real.png' });
  // persistence, clean data
  const saved = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree; return [t.stk, t.ss, t.children[0].stk, t.children[2].ss, JSON.stringify(t).length]; }); console.log(JSON.stringify(saved)); ok(saved[0] === 'light-bulb' && saved[1] === 'l' && saved[2] === 'rocket' && saved[3] === 's', 'saved as ids only (' + saved[4] + ' bytes for the whole tree)');
  await p.reload(); await p.waitForTimeout(2500); ok(await p.locator('#nodes img[data-stkr]').count() === 5, 'persists after reload');
  // remove
  await p.locator('#nodes .tn[data-id="d"]').first().click(); await p.click('#bSty'); await p.waitForTimeout(250); await p.click('[data-stab="deco"]'); await A.openAll(p); await p.click('[data-stkdel]'); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  ok(await p.locator('#nodes img[data-stkr]').count() === 4, 'remove button works');
  // exports: SVG and PNG carry the stickers
  const dl = async id => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 90000 }), (async () => { await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click(`[data-exp="${id}"]`); })()]); return await d.path(); };
  const svg = fs.readFileSync(await dl('svg'), 'utf8'); ok((svg.match(/<image href="data:image\/svg\+xml/g) || []).length === 4, 'SVG export embeds the 4 stickers');
  const png = await dl('png'); ok(fs.statSync(png).size > 20000, 'PNG export made (' + fs.statSync(png).size + ' bytes)'); fs.copyFileSync(png, '/tmp/stk_export.png');
  console.log(errs.join('\n') || 'no errors'); await b.close(); srv.close();
})();
