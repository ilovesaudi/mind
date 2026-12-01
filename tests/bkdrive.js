const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 1000, height: 900 }, acceptDownloads: true }); await ctx.addInitScript(() => { window.__saved = []; window.claude = { use: async n => n === 'downloads' ? { save: async o => { window.__saved.push({ f: o.filename, pk: o.data && o.data.length ? String.fromCharCode(o.data[0], o.data[1]) : '' }); } } : null }; window.__fb = { enabled: false, driveToken: async () => ({ token: 'TOK123' }) }; }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const calls = []; await p.route('https://www.googleapis.com/**', async r => { const q = r.request(), u = q.url(); const rec = { m: q.method(), u: u.slice(0, 140), auth: q.headers()['authorization'], ct: q.headers()['content-type'], body: q.postDataBuffer() }; calls.push(rec);
    if (q.method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ files: [] }) });
    if (/upload/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 'U1', name: 'x' }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 'F1' }) }); });
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const k = (id, t) => ({ id, text: t, time: '', desc: '', children: [{ id: id + 'a', text: 'فرع', time: '', desc: '', children: [] }] }); l.maps = {};
    [['m0', 'ميزانية', 'مال'], ['m1', 'فواتير', 'مال'], ['m2', 'رحلة', 'سفر']].forEach(([id, t, f], i) => { l.maps[id] = { id, title: t, template: 'radial', palette: 'default', tree: k('root', t), folder: f, tags: [], nc: '', updatedAt: Date.now() - i, ct: Date.now() - i, dirty: false, synced: false }; }); l.current = 'm0'; l.folders = ['مال', 'سفر']; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2500);
  // folder backup (zip download) from the library
  await p.click('#bBrand'); await p.waitForTimeout(400); await p.click('[data-fold="مال"]'); await p.waitForTimeout(300);
  await p.click('#libFBk'); await p.waitForTimeout(800); const sv = await p.evaluate(() => window.__saved); console.log(JSON.stringify(sv));
  ok(sv.length === 1 && /^نسخة مجلد مال_\d{4}-\d\d-\d\d_\d\d-\d\d\.zip$/.test(sv[0].f), 'folder backup saves a zip named after the folder');
  // Drive upload with a mocked token and mocked Drive
  await p.click('#libFDr'); await p.waitForTimeout(1500);
  const up = calls.find(c => /upload/.test(c.u)); ok(calls.some(c => c.m === 'GET') && calls.some(c => c.m === 'POST' && !/upload/.test(c.u)) && up, 'looked for the folder, created it, uploaded (' + calls.map(c => c.m).join(',') + ')');
  ok(up && up.auth === 'Bearer TOK123' && /multipart\/related/.test(up.ct), 'upload is authorised and multipart');
  const body = up.body.toString('latin1'); ok(/"parents":\["F1"\]/.test(body) && /PK/.test(body), 'metadata names the folder, body carries the zip');
  ok(/%D8%B0%D8%A7%D9%83%D8%B1%D8%AA%D9%8A|ذاكرتي/.test(calls[0].u) || /name%3D/.test(calls[0].u), 'folder searched by name');
  // whole-library from the menu, and a failure (API not enabled)
  calls.length = 0; await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300); await p.click('#bMenu'); await p.waitForTimeout(300); ok(await p.locator('#mDrive').isVisible(), 'menu shows «إلى Google Drive»');
  await p.unroute('https://www.googleapis.com/**'); await p.route('https://www.googleapis.com/**', r => r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ error: { code: 403, message: 'Google Drive API has not been used in project 1 before or it is disabled.', errors: [{ reason: 'accessNotConfigured' }] } }) }));
  await p.click('#mDrive'); await p.waitForTimeout(1500); const toast = await p.locator('#toast').innerText(); console.log(toast); ok(/Google Drive API/.test(toast), 'when Drive API is off the toast says what to enable');
  // home folder bar
  await p.reload(); await p.waitForTimeout(2800); await p.evaluate(() => { document.querySelector('#bClose') && document.querySelector('#bClose').click(); }); await p.waitForTimeout(500);
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
