const { chromium } = require('playwright'); const fs = require('fs');
// whole-library backup: menu item saves every map into one file; wiping the browser and importing it brings them back
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const init = () => { window.__saves = []; window.claude = { use: async n => n === 'downloads' ? { save: async o => { let d = o.data; if (d instanceof Blob) d = await d.text(); window.__saves.push({ name: o.filename, data: d }); } } : null }; };
  const ctx = await b.newContext({ viewport: { width: 1100, height: 800 } }); await ctx.addInitScript(init);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  const url = 'file://' + require('path').resolve(__dirname, '../src/zakerati.html');
  await p.goto(url); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', ['xm_test/deep.json', 'xm_test/flow.json', 'xm_test/tasks.json']); await p.waitForTimeout(2500);
  const count = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.lib') || localStorage.getItem('zakerati.v2.local') || '{}'); return Object.values(l.maps || {}).filter(m => !m.tmp).length; });
  const n0 = await count(); console.log('maps before', n0);
  await p.evaluate(() => document.querySelector('#scrim').click()); await p.waitForTimeout(500);
  await p.click('#bMenu'); ok(await p.locator('#mBackup').isVisible(), 'backup item is in the menu');
  console.log('label:', await p.locator('#bkWhen').textContent());
  await p.click('#mBackup'); await p.waitForFunction(() => window.__saves.length >= 1, null, { timeout: 15000 });
  const sv = await p.evaluate(() => window.__saves[0]); const data = JSON.parse(sv.data);
  ok(/^zakerati-library-/.test(sv.name) && data.maps.length === n0, `file ${sv.name} holds all ${data.maps.length} maps`);
  await p.click('#bMenu'); console.log('label after:', await p.locator('#bkWhen').textContent());
  fs.writeFileSync('/tmp/bk.json', sv.data);
  // wipe and restore in a fresh browser profile
  const ctx2 = await b.newContext({ viewport: { width: 1100, height: 800 } }); await ctx2.addInitScript(init); const p2 = await ctx2.newPage(); p2.on('pageerror', e => errs.push(e.message));
  await p2.goto(url); await p2.waitForTimeout(2300); await p2.setInputFiles('#fileIn', '/tmp/bk.json'); await p2.waitForTimeout(2500);
  const titles = await p2.evaluate(() => { const k = Object.keys(localStorage).find(k => /lib|local/.test(k)); const l = JSON.parse(localStorage.getItem(k)); return Object.values(l.maps).filter(m => !m.tmp && !m.auto).map(m => m.title); });
  console.log('restored:', titles.length, titles.join(' | ').slice(0, 160)); ok(titles.length >= n0, 'restore brings every map back');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
