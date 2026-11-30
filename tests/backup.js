const { chromium } = require('playwright'); const fs = require('fs'); const { execSync } = require('child_process');
// backup = one zip with a json per map; restoring it works, and importing the same files again never duplicates maps
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const init = () => { window.__saves = []; window.claude = { use: async n => n === 'downloads' ? { save: async o => { const d = o.data; let b64; if (d instanceof Blob) { const u = new Uint8Array(await d.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); b64 = btoa(s); } else b64 = btoa(unescape(encodeURIComponent(d))); window.__saves.push({ name: o.filename, b64 }); } } : null }; };
  const url = 'file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit';
  const lib = p => p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('zakerati.v2.local')).maps).filter(m => !m.tmp).map(m => m.title));
  const ctx = await b.newContext({ viewport: { width: 1100, height: 800 } }); await ctx.addInitScript(init);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', ['xm_test/deep.json', 'xm_test/flow.json', 'xm_test/tasks.json']); await p.waitForTimeout(2500);
  const n0 = (await lib(p)).length; console.log('maps', n0);
  // importing the same three files again adds nothing
  await p.evaluate(() => document.querySelector('#scrim').click()); await p.waitForTimeout(400);
  await p.setInputFiles('#fileIn', ['xm_test/deep.json', 'xm_test/flow.json', 'xm_test/tasks.json']); await p.waitForTimeout(2500);
  const n1 = (await lib(p)).length; ok(n1 === n0, `re-importing the same files adds nothing (${n0} -> ${n1})`);
  console.log('toast/report:', (await p.locator('#toast').textContent()) || (await p.locator('#repBody').innerText()).slice(0, 160));
  await p.evaluate(() => { document.querySelector('#scrim').click(); }); await p.waitForTimeout(400);
  await p.click('#bMenu'); await p.click('#mBackup'); await p.waitForFunction(() => window.__saves.length >= 1, null, { timeout: 15000 });
  const sv = await p.evaluate(() => window.__saves[0]); fs.writeFileSync('/tmp/bk.zip', Buffer.from(sv.b64, 'base64'));
  const list = execSync('unzip -l /tmp/bk.zip').toString(); console.log(list.split('\n').slice(3, -3).join('\n'));
  ok(/\.zip$/.test(sv.name) && (list.match(/\.json/g) || []).length === n0, `zip has ${n0} json files`);
  execSync('unzip -tq /tmp/bk.zip'); ok(true, 'zip passes the integrity test');
  // restore into a clean browser, then import the zip again
  const ctx2 = await b.newContext({ viewport: { width: 1100, height: 800 } }); await ctx2.addInitScript(init); const p2 = await ctx2.newPage(); p2.on('pageerror', e => errs.push(e.message));
  await p2.goto(url); await p2.waitForTimeout(2300); await p2.setInputFiles('#fileIn', '/tmp/bk.zip'); await p2.waitForTimeout(2500);
  const t2 = (await lib(p2)).filter(t => t); console.log('restored titles:', t2.join(' | ').slice(0, 150));
  const orig = await lib(p); ok(orig.every(t => t2.includes(t)), 'every original map is back after restoring the zip');
  await p2.evaluate(() => document.querySelector('#scrim').click()); await p2.waitForTimeout(400);
  const c1 = (await lib(p2)).length; await p2.setInputFiles('#fileIn', '/tmp/bk.zip'); await p2.waitForTimeout(2500); const c2 = (await lib(p2)).length;
  ok(c1 === c2, `importing the zip a second time adds nothing (${c1} -> ${c2})`);
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
