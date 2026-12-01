const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPad (gen 7)'] }); const p = await ctx.newPage();
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const k = (id, text) => ({ id, text, time: '', desc: '', children: [] }); const now = Date.now(), D = 864e5;
    const mk = (id, title, folder, tpl, age) => ({ id, title, template: tpl, palette: 'default', tree: k('root', title), folder, tags: [], updatedAt: now - age * D, dirty: false, synced: false, nc: id === 'm2' ? '#BFF2FF' : '' });
    l.maps = {}; [['m1', 'ميزانية', 'مال', 'radial', 0], ['m2', 'فواتير', 'مال', 'tree', 3], ['m3', 'رحلة', 'سفر', 'radial', 12], ['m4', 'أفكار', '', 'cork', 60]].forEach(a => { l.maps[a[0]] = mk(...a); }); l.current = 'm1'; l.folders = ['مال', 'سفر']; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2500); await p.click('#bBrand'); await p.waitForTimeout(500); await p.click('[data-lv="grid"]'); await p.click('[data-lgm="folder"]'); await p.waitForTimeout(400);
  await p.screenshot({ path: '/tmp/lib_ipad.png' }); await b.close();
})();
