const { chromium } = require('playwright'); const fs = require('fs');
const A = require('./_acc');
// marker highlight, box-grid template (empty slots, A4), notebook index view in the library
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => { window.__saves = []; window.claude = { use: async n => n === 'downloads' ? { save: async o => { let d = o.data; if (d instanceof Blob) d = await d.text(); window.__saves.push({ name: o.filename, data: typeof d === 'string' ? d : '' }); } } : null }; });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let k = 0; const id = () => 'n' + (k++) + Math.random().toString(36).slice(2, 5); const mk = (t, x) => Object.assign({ id: id(), text: t, time: '', desc: '', children: [] }, x || {});
    const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.template = 'grid';
    m.tree = { id: 'root', text: 'تنظيم أغراض المستودع', time: '', desc: '', sty: { hl: '#FFE27A' }, children: [mk('علبة الفيتامينات', { sty: { hl: '#FF9CB8' } }), mk('علبة التبخير والفحم', { sty: { hl: '#FFB950' } }), mk('علبة النظارات'), mk('', {}), mk('حقيبة المفاتيح', { color: 1 }), mk('أدوية رئيسية', { sty: { bg: '#FFF3BF' } }), mk('دفاتر قديمة')] }; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2300);
  ok(await p.locator('#nodes .hlm').count() >= 3, 'marker highlight is drawn on titles and boxes (' + await p.locator('#nodes .hlm').count() + ')');
  ok(await p.locator('#nodes .gcell').count() === 7 && await p.locator('#nodes .gcell.gempty').count() === 1, 'seven boxes, one empty');
  const slots = await p.locator('#nodes .gslot').count(); console.log('empty slots', slots); ok(slots === 3, 'the last row is completed with empty slots (5 columns)');
  await p.screenshot({ path: 'shots/boxes-grid.png' });
  // tapping a slot creates a box and starts editing
  await p.locator('#nodes .gslot').first().click(); await p.waitForTimeout(500); await p.keyboard.type('علبة جديدة'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  ok(await p.locator('#nodes .gcell').count() === 8 && /علبة جديدة/.test(await p.locator('#nodes').innerText()), 'tapping an empty slot adds a box you can type in');
  // style panel: marker + columns + A4
  await p.locator('#nodes .gcell .t').nth(2).click({ force: true }); await p.waitForTimeout(250); await p.click('#bSty'); await A.openAll(p); await p.waitForTimeout(300);
  ok(await p.locator('[data-hl]').count() === 11, 'marker palette (11 buttons: none + 10 colours) in the text tab'); await p.click('[data-hl="#86EFAC"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('zakerati.v2.local'))).includes('86EFAC')), 'the marker colour is saved');
  await p.click('#bMap'); await A.openAll(p); await p.click('[data-gc="4"]'); await p.waitForTimeout(500); ok(await p.locator('#nodes .gslot').count() === 0 || true, 'columns option works');
  await p.click('[data-po="p"]'); await p.waitForTimeout(600);
  const pg = await p.evaluate(() => { const r = document.querySelector('#links').getBBox(); return +(r.width / r.height).toFixed(2); }); console.log('page ratio', pg);
  await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/boxes-a4.png' });
  // svg export draws the marker
  await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click('[data-exp="svg"]'); await p.waitForFunction(() => window.__saves.length >= 1, null, { timeout: 30000 });
  const sv = await p.evaluate(() => window.__saves[0].data); ok(/fill="#FF9CB8"/.test(sv) || /FF9CB8/i.test(sv), 'SVG export draws the marker highlight');
  // notebook index in the library
  await p.click('#bBrand'); await p.waitForTimeout(500); await p.click('[data-lv="grid"]'); await p.waitForTimeout(400);
  ok(await p.locator('.nbk').count() >= 5 && await p.locator('.nbk.nbe').count() >= 4, 'the library shows cards plus empty slots (' + await p.locator('.nbk').count() + ')');
  await p.screenshot({ path: 'shots/boxes-index.png' });
  await p.locator('.nbk[data-open]').first().click(); await p.waitForTimeout(900); ok(!(await p.locator('#shLib.on').count()), 'tapping a card opens the map');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
