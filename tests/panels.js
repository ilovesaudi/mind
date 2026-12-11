// the three panels: الشكل / الأدوات / إعدادات الخريطة
const { chromium } = require('playwright'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); const p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND/.test(m.text())) errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(1800);
  await p.tap('#nodes .tn >> nth=1'); await p.waitForTimeout(300);
  const title = () => p.locator('#shSty h2').textContent(), act = () => p.evaluate(() => [...document.querySelectorAll('#bSty,#bTools,#bMap')].filter(e => e.classList.contains('act')).map(e => e.id).join());
  // shape
  await p.tap('#bSty'); await p.waitForTimeout(400);
  ok(await title() === 'الشكل' && await act() === 'bSty', 'brush opens «الشكل»');
  ok(await p.locator('[data-stab]').count() === 2, 'two tabs');
  ok(await p.locator('.acc').count() === 3 && await p.locator('.acc.open').count() === 1, 'text tab: 3 sections, one open');
  await p.tap('[data-acc="col"]'); await p.waitForTimeout(150); ok(await p.locator('.acc.open').count() === 2, 'section opens without closing the other');
  await p.tap('[data-tc="#E03131"]'); await p.waitForTimeout(300);
  ok(await p.locator('.acc.open').count() === 2, 'open state survives a rebuild'); ok(await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return JSON.stringify(l).includes('#E03131'); }), 'text colour applied');
  await p.tap('[data-stab="deco"]'); await p.waitForTimeout(250); ok(await p.locator('.acc').count() === 4, 'decor tab: stamp, sticker, icons, emoji');
  await p.tap('[data-acc="stamp"]'); await p.fill('[data-pbst]', 'أنجز OK'); await p.waitForTimeout(400); ok(await p.locator('[data-pbst]').inputValue() === 'أنجز OK', 'free stamp text');
  // tools
  await p.tap('#bTools'); await p.waitForTimeout(400);
  ok(await title() === 'الأدوات' && await act() === 'bTools', 'spanner opens «الأدوات»');
  ok(await p.locator('.tgrid [data-tool]').count() === 10 && await p.locator('[data-cmd]').count() === 8, '10 add-ons (with sub-map and the A4 line-start tool) + 8 commands');
  await p.tap('[data-tool="note"]'); await p.waitForTimeout(250); await p.fill('[data-pnote]', 'ملاحظة تجريبية'); await p.waitForTimeout(300);
  ok(await p.locator('#toolEd').count() === 1, 'note editor opens');
  await p.tap('[data-tool="task"]'); await p.waitForTimeout(250); ok(await p.locator('[data-tool="note"] em').count() === 1, 'note dot indicator'); await p.tap('[data-task="todo"]'); await p.waitForTimeout(300); ok(await p.locator('[data-tool="task"] em').count() === 1, 'task dot');
  await p.tap('[data-tool=""]'); await p.waitForTimeout(250); ok(await p.locator('#toolEd').count() === 0, '«تم» closes the editor');
  await p.tap('[data-cmd="aDup"]'); await p.waitForTimeout(500); ok(await p.locator('#shSty.on').count() === 0, 'command closes the sheet and runs');
  // map
  await p.tap('#bMap'); await p.waitForTimeout(400);
  ok(await title() === 'إعدادات الخريطة' && await act() === 'bMap', 'map button opens «إعدادات الخريطة»');
  ok(await p.locator('.acc').count() >= 6, 'map sections');
  await p.fill('[data-mapq]', 'سماكة'); await p.waitForTimeout(250); ok(await p.locator('.acc:visible').count() === 1, 'search keeps only the matching section');
  await p.fill('[data-mapq]', ''); await p.waitForTimeout(250); ok(await p.locator('.acc:visible').count() >= 6, 'clearing search restores');
  await p.tap('[data-acc="m_lines"]'); await p.waitForTimeout(150); await p.tap('[data-acc="m_lines"]'); await p.waitForTimeout(150);
  await p.tap('[data-ls="elbow"]'); await p.waitForTimeout(300); ok(await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('zakerati.v2.local'))).includes('"ls":"elbow"')), 'line shape saved');
  await p.tap('#bMap'); await p.waitForTimeout(400); ok(await p.locator('#shSty.on').count() === 0 && await act() === '', 'tapping the active button closes the panel');
  // dock «محتوى» opens the tools panel
  await p.tap('#nodes .tn >> nth=2'); await p.waitForTimeout(250); await p.tap('#bDet'); await p.waitForTimeout(400); ok(await title() === 'الأدوات', 'dock «محتوى» opens the tools panel');
  ok(errs.length === 0, 'no console errors ' + errs.join(' | ')); console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})();
