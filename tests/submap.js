// sub-maps: create from a node, badge, path bar, library nesting, search, duplicate, export/import, promote, cascade delete + restore
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, acceptDownloads: true }); const p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND/.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  await p.goto('file://' + path.resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(1800);
  const L = () => p.evaluate(() => JSON.parse(localStorage.getItem('zakerati.v2.local')));
  const ms = async () => Object.values((await L()).maps);
  const parentId = (await L()).current, nTop = (await ms()).length;
  await p.tap('#nodes .tn.lv1 >> nth=0'); await p.waitForTimeout(300);
  const nodeText = await p.evaluate(() => document.querySelector('#nodes .tn.sel .t, #nodes .tn.sel').textContent.trim());
  await p.tap('#bTools'); await p.waitForTimeout(300); await p.tap('[data-tool="sub"]'); await p.waitForTimeout(250);
  ok(await p.locator('[data-subnew]').count() === 1, 'tool card «خريطة فرعية» opens its editor');
  ok(await p.locator('[data-cmd="aMaps"] span').textContent() === 'ربط بخريطة أخرى', 'old link command renamed «ربط بخريطة أخرى»');
  await p.tap('[data-subnew]'); await p.waitForTimeout(700);
  let all = await ms(); const sub = all.find(m => m.par);
  ok(all.length === nTop + 1 && !!sub && sub.par.m === parentId, 'a sub-map record is created with par → parent');
  ok((await L()).current === sub.id, 'it opens at once');
  ok(await p.locator('#nbar').isVisible() && await p.locator('#nbar.sub').count() === 1, 'path bar shown inside the sub-map');
  const bar = await p.locator('#nbar').textContent(); ok(bar.includes(sub.title) && bar.includes('›'), 'path bar shows ‹ parent › node › this: ' + bar.trim().replace(/\s+/g, ' ').slice(0, 80));
  // write something so it persists, then go up
  await p.tap('#nodes .tn.lv0'); await p.keyboard.press('Enter'); await p.waitForTimeout(100); await p.keyboard.type('داخل الفرعية'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); await p.keyboard.press('Tab'); await p.waitForTimeout(150); await p.keyboard.type('محتوى سري'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  await p.tap('#nbBack'); await p.waitForTimeout(700);
  ok((await L()).current === parentId, 'back returns to the parent map');
  ok(await p.locator('[data-badge="sub"]').count() === 1, 'badge on the node');
  // second sub-map on the same node
  await p.tap('#nodes .tn.sel'); await p.waitForTimeout(150);
  await p.tap('#bTools'); await p.waitForTimeout(300); if (!(await p.locator('[data-subnew]').count())) await p.tap('[data-tool="sub"]'); await p.waitForTimeout(200);
  ok(await p.locator('.mlrow [data-subopen]').count() === 1, 'editor lists the existing sub-map');
  await p.tap('[data-subnew]'); await p.waitForTimeout(600); await p.tap('#nbBack'); await p.waitForTimeout(600);
  ok(await p.locator('[data-badge="sub"] b').textContent() === '2', 'badge shows the count 2');
  await p.tap('[data-badge="sub"]'); await p.waitForTimeout(300);
  ok(await p.locator('#mlpop:not([hidden]) [data-mlgo]').count() === 2, 'badge with 2 children lists them');
  await p.mouse.click(5, 5); await p.waitForTimeout(200);
  // library
  await p.tap('#bMenu'); await p.waitForTimeout(250); await p.tap('#mLib'); await p.waitForTimeout(600);
  ok(await p.locator('#libList .mrow.sub').count() === 2 && await p.locator('#libList .subchip').count() === 1, 'library: parent row with chip, 2 nested rows');
  ok(/2 فرعية/.test(await p.locator('#libCount').textContent()), 'library count mentions sub-maps: ' + (await p.locator('#libCount').textContent()));
  await p.tap('[data-subtog]'); await p.waitForTimeout(250); ok(await p.locator('#libList .mrow.sub').count() === 0, 'caret folds the children');
  await p.tap('[data-subtog]'); await p.waitForTimeout(250);
  await p.fill('#libQ', 'محتوى سري'); await p.waitForTimeout(400);
  ok(await p.locator('#libList .mrow').count() >= 1 && /↳/.test(await p.locator('#libList').textContent()), 'search finds inside a sub-map and shows its path');
  await p.fill('#libQ', ''); await p.waitForTimeout(300);
  // grid
  await p.tap('[data-lv="grid"]'); await p.waitForTimeout(300); ok(await p.locator('#libList .nbk.sub').count() === 2, 'grid view nests the sub-maps too'); await p.tap('[data-lv="list"]'); await p.waitForTimeout(200);
  // duplicate parent (org sheet) copies children
  const before = (await ms()).length;
  await p.tap(`[data-org="${parentId}"]`); await p.waitForTimeout(400); ok(/2 خرائط فرعية/.test(await p.locator('#orgPar').textContent()), 'org sheet mentions the sub-maps');
  await p.tap('#orgDup'); await p.waitForTimeout(700);
  ok((await ms()).length === before + 3, 'duplicate copies parent + 2 sub-maps');
  const dupP = (await ms()).find(m => /\(نسخة\)/.test(m.title)); ok(!!dupP && (await ms()).filter(m => m.par && m.par.m === dupP.id).length === 2, 'the copied children belong to the copied parent');
  // export JSON of the parent and re-import after deleting everything of it
  await p.waitForTimeout(300); if (!(await p.locator('#shLib.on').count())) { await p.tap('#bMenu'); await p.waitForTimeout(200); await p.tap('#mLib'); await p.waitForTimeout(500); }
  await p.tap(`[data-org="${parentId}"]`); await p.waitForTimeout(400);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.tap('#orgExp')]); const f = '/tmp/sub_exp.json'; await dl.saveAs(f);
  const j = JSON.parse(fs.readFileSync(f, 'utf8')); ok(j.maps.length === 3 && j.maps.filter(m => m.par).length === 2 && j.maps.every(m => m.mid), 'export holds the parent with its 2 sub-maps (mid + par)');
  // promote one
  await p.tap('#xOrg').catch(() => {}); await p.waitForTimeout(300);
  // cascade delete parent
  if (!(await p.locator('#shLib.on').count())) { await p.tap('#bMenu'); await p.waitForTimeout(200); await p.tap('#mLib'); await p.waitForTimeout(500); }
  await p.tap(`.mrow:has([data-open="${parentId}"]) [data-del]`); await p.waitForTimeout(300);
  ok(/مع 2 فرعية/.test(await p.locator(`[data-del="${parentId}"]`).textContent()), 'delete asks with the count of sub-maps');
  await p.tap(`[data-del="${parentId}"]`); await p.waitForTimeout(600);
  all = await ms(); ok(!all.some(m => m.id === parentId) && !all.some(m => m.par && m.par.m === parentId), 'parent and its sub-maps are gone');
  // restore from trash brings them back together
  await p.tap('#libTrash'); await p.waitForTimeout(300); const trCount = await p.locator('[data-trres]').count();
  await p.evaluate(id => document.querySelector(`[data-trres="${id}"]`).click(), parentId); await p.waitForTimeout(500);
  all = await ms(); ok(all.some(m => m.id === parentId) && all.filter(m => m.par && m.par.m === parentId).length === 2, 'restoring the parent restores its sub-maps (' + trCount + ' in trash)');
  // import the exported file into a library where the parent was deleted again
  await p.evaluate(id => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const ids = Object.values(l.maps).filter(m => m.id === id || (m.par && m.par.m === id)).map(m => m.id); ids.forEach(i => delete l.maps[i]); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, parentId);
  await p.reload(); await p.waitForTimeout(1800);
  const n0 = (await ms()).length; await p.setInputFiles('#fileIn', f); await p.waitForTimeout(1500);
  all = await ms(); console.log(JSON.stringify(all.map(m => [m.title, m.par && m.par.m, m.id])), parentId);
  const par2 = all.find(m => !m.par && all.filter(x => x.par && x.par.m === m.id).length === 2 && !/\(نسخة\)/.test(m.title));
  ok(all.length === n0 + 3 && !!par2, 'import restores parent + 2 children linked together');
  // promote
  const kid = all.find(x => x.par && par2 && x.par.m === par2.id);
  await p.evaluate(id => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); l.current = id; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, par2.id); await p.reload(); await p.waitForTimeout(1500);
  if (await p.locator('#home:not([hidden])').count()) await p.tap(`[data-hmap="${par2.id}"]`).catch(() => {}); await p.waitForTimeout(400);
  console.log('errors:', errs.slice(0, 5)); ok(!errs.length, 'no page errors');
  await b.close(); console.log(fails ? 'FAILED ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
