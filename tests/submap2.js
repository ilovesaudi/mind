// sub-maps: zip backup hierarchy + re-import from the zip, home screen with sub-maps
const { chromium } = require('playwright'); const path = require('path'); const { execSync } = require('child_process');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, acceptDownloads: true }); const p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + path.resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(1800);
  const L = () => p.evaluate(() => JSON.parse(localStorage.getItem('zakerati.v2.local'))), ms = async () => Object.values((await L()).maps);
  const root = (await L()).current;
  // three levels: root -> A (from node 1) -> B (from A's root)
  await p.tap('#nodes .tn.lv1 >> nth=0'); await p.tap('#bTools'); await p.tap('[data-tool="sub"]'); await p.tap('[data-subnew]'); await p.waitForTimeout(700);
  await p.tap('#nodes .tn.lv0'); await p.tap('#bTools'); await p.waitForTimeout(300); if (!(await p.locator('[data-subnew]').count())) await p.tap('[data-tool="sub"]'); await p.tap('[data-subnew]'); await p.waitForTimeout(700);
  const all = await ms(); const A = all.find(m => m.par && m.par.m === root), B = all.find(m => m.par && A && m.par.m === A.id);
  ok(!!A && !!B, 'nesting two levels works'); ok(/›/.test(await p.locator('#nbar').textContent()) && (await p.locator('#nbS').textContent()).split('›').length >= 3, 'path bar shows the whole chain: ' + (await p.locator('#nbS').textContent()));
  await p.tap('#nbBack'); await p.waitForTimeout(500); ok((await L()).current === A.id, 'back goes up one level only');
  // home
  await p.tap('#bClose'); await p.waitForTimeout(700);
  const homeOn = await p.locator('#home:not([hidden])').count(); ok(homeOn === 1, 'home opens');
  if (homeOn) { ok(await p.locator('#home .hm-num').first().textContent() === '1', 'home counts only top-level maps (1)'); ok(await p.locator('#home .lgb .nbk[data-hmap]').count() === 1, 'home lists only the parent card'); ok(/فرعية/.test(await p.locator('#home .lgb .nbk[data-hmap]').first().textContent()), 'home card mentions sub-maps'); }
  // zip backup
  const [z] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => document.querySelector('[data-hbackup]').click())]);
  const f = '/tmp/sub_bk.zip'; await z.saveAs(f);
  const names = execSync(`python3 -c "import zipfile,sys;print('\\n'.join(zipfile.ZipFile('${f}').namelist()))"`).toString().trim().split('\n');
  console.log(names);
  ok(names.length === 3 && names.filter(n => n.includes('فرعيات/')).length === 2, 'zip: parent file + «فرعيات» folders');
  ok(names.some(n => (n.match(/فرعيات\//g) || []).length === 2), 'zip: nested level inside nested folder');
  // wipe then import the zip
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); l.maps = Object.fromEntries(Object.entries(l.maps).slice(0, 0)); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }); await p.reload(); await p.waitForTimeout(1800);
  const n0 = (await ms()).length; await p.setInputFiles('#fileIn', f); await p.waitForTimeout(2500); console.log('REPORT', (await p.locator('#repBody').textContent().catch(() => '')).slice(0, 300), n0);
  const a2 = await ms(); const r2 = a2.filter(m => !m.par && /إطلاق/.test(m.title)); const A2 = a2.find(m => m.par && r2.some(r => r.id === m.par.m)), B2 = a2.find(m => m.par && A2 && m.par.m === A2.id);
  ok(!!r2.length && !!A2 && !!B2, 'zip import restores the 3-level hierarchy (' + (a2.length - n0) + ' added)');
  console.log('errors:', errs.slice(0, 5)); ok(!errs.length, 'no page errors');
  await b.close(); console.log(fails ? 'FAILED ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
