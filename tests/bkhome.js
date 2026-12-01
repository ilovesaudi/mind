const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 1000, height: 900 } }); await ctx.addInitScript(() => { window.__saved = []; window.claude = { use: async n => n === 'downloads' ? { save: async o => { window.__saved.push(o.filename); } } : null }; window.__fb = { enabled: false, driveToken: async () => ({ token: 'T' }) }; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const k = (id, t) => ({ id, text: t, time: '', desc: '', children: [] }); l.maps = {}; [['m0', 'ميزانية', 'مال'], ['m1', 'رحلة', 'سفر']].forEach(([id, t, f], i) => { l.maps[id] = { id, title: t, template: 'radial', palette: 'default', tree: k('root', t), folder: f, tags: [], nc: '', updatedAt: Date.now() - i, ct: Date.now() - i, dirty: false, synced: false }; }); l.current = 'm0'; l.folders = ['مال', 'سفر']; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  const p2 = await ctx.newPage(); await p.close(); await p2.goto('file://' + require('path').resolve(__dirname, '../site/index.html')); await p2.waitForTimeout(3000);
  await p2.click('[data-hg="f:مال"]'); await p2.waitForTimeout(300); ok(await p2.locator('[data-hgbk="مال"]').count() === 1 && await p2.locator('[data-hgdr="مال"]').count() === 1, 'open folder shows backup + Drive buttons');
  await p2.click('[data-hgbk="مال"]'); await p2.waitForTimeout(700); const sv = await p2.evaluate(() => window.__saved); ok(sv.length === 1 && /^نسخة مجلد مال_/.test(sv[0]), 'home folder backup: ' + sv[0]);
  ok(await p2.locator('[data-hdrive]').count() === 1, 'footer has the Drive button');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
