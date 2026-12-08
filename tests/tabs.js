const { chromium } = require('playwright'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const c = await b.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: false }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(1800);
  await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
  ok(await p.locator('.et-tab:visible').count() === 0, 'no tabs until enabled');
  await p.click('#bMenu'); await p.click('#mTabP'); await p.click('#bMenu'); await p.click('#mTabC'); await p.waitForTimeout(300);
  ok(await p.locator('.et-tab:visible').count() === 2, 'both tabs appear when enabled from the menu');
  const t0 = await p.locator('[data-et="p"]').boundingBox(), t1 = await p.locator('[data-et="c"]').boundingBox();
  ok(Math.abs(t0.y - t1.y) >= 70, 'tabs do not overlap by default (' + Math.round(t1.y - t0.y) + 'px apart)');
  // open the pad and write
  await p.click('[data-et="p"]'); await p.waitForTimeout(450);
  ok(await p.locator('[data-etp="p"].open').count() === 1, 'pad opens on tap');
  const pb = await p.locator('[data-etp="p"]').boundingBox(); ok(pb.width > 330 && pb.height > 500, 'pad is a roomy area (' + Math.round(pb.width) + '×' + Math.round(pb.height) + ')');
  await p.fill('#etPad', 'فكرة أولى\nفكرة ثانية'); await p.waitForTimeout(900);
  const saved = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps[l.current].pad; });
  ok(saved === 'فكرة أولى\nفكرة ثانية', 'pad text saved with the map');
  await p.screenshot({ path: '/tmp/et_pad.png' });
  // pin keeps it open when touching the map; unpinned folds
  await p.click('[data-ea="pin"]'); await p.mouse.click(700, 500); await p.waitForTimeout(450);
  ok(await p.locator('[data-etp="p"].open').count() === 1, 'pinned pad stays open when the map is touched');
  await p.click('[data-ea="pin"]'); await p.mouse.click(700, 500); await p.waitForTimeout(450);
  ok(await p.locator('[data-etp="p"].open').count() === 0, 'unpinned pad folds when the map is touched');
  // full screen
  await p.click('[data-et="p"]'); await p.waitForTimeout(400); await p.click('[data-ea="full"]'); await p.waitForTimeout(300);
  const fb = await p.locator('[data-etp="p"]').boundingBox(); ok(fb.width > 780, 'full-screen pad fills the width (' + Math.round(fb.width) + ')');
  await p.screenshot({ path: '/tmp/et_full.png' });
  await p.click('[data-ea="full"]'); await p.click('[data-ea="close"]'); await p.waitForTimeout(400);
  // drag the pad tab to the right edge
  const tb = await p.locator('[data-et="p"]').boundingBox();
  await p.mouse.move(tb.x + 18, tb.y + 30); await p.mouse.down(); await p.mouse.move(tb.x + 200, tb.y + 80, { steps: 5 }); await p.mouse.move(790, 300, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(400);
  const pref = await p.evaluate(() => JSON.parse(localStorage.getItem('zakerati.pref')).et);
  ok(pref.p.s === 'r' && Math.abs(pref.p.y - (300 - 30 - 62) / (1180 - 62 - 78)) < .08, 'dragging moves the tab to the other edge and remembers it ' + JSON.stringify(pref.p));
  ok(await p.locator('[data-etp="p"].open').count() === 0, 'a drag does not open the pad');
  const nb = await p.locator('[data-et="p"]').boundingBox(); ok(nb.x > 760, 'tab now sits on the right edge');
  await p.click('[data-et="p"]'); await p.waitForTimeout(450);
  const rb = await p.locator('[data-etp="p"]').boundingBox(); ok(rb.x + rb.width > 815, 'pad slides in from the right edge');
  await p.screenshot({ path: '/tmp/et_right.png' }); await p.click('[data-ea="close"]'); await p.waitForTimeout(400);
  // calculator
  await p.click('[data-et="c"]'); await p.waitForTimeout(450);
  for (const k of ['1', '2', '5', '0', '×', '3', '6', '=']) await p.click(`[data-ck="${k}"]`);
  ok((await p.textContent('#etRes')) === '45,000', 'calculator: 1250 × 36 = ' + await p.textContent('#etRes'));
  for (const k of ['C', '2', '0', '0', '+', '1', '0', '%', '=']) await p.click(`[data-ck="${k}"]`);
  ok((await p.textContent('#etRes')) === '220', 'calculator: 200 + 10% = ' + await p.textContent('#etRes'));
  for (const k of ['C', '5', '÷', '0', '=']) await p.click(`[data-ck="${k}"]`);
  ok((await p.textContent('#etRes')) === 'خطأ', 'division by zero shows an error');
  for (const k of ['C', '1', '2', '5', '0', '×', '3', '6', '=']) await p.click(`[data-ck="${k}"]`);
  await p.screenshot({ path: '/tmp/et_calc.png' });
  const cb0 = await p.locator('[data-etp="c"]').boundingBox(), gb = await p.locator('[data-etp="c"] [data-egrip]').boundingBox();
  await p.mouse.move(gb.x + 15, gb.y + 15); await p.mouse.down(); await p.mouse.move(gb.x + 15 + 120, gb.y + 15 + 120, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(300);
  const cb1 = await p.locator('[data-etp="c"]').boundingBox();
  ok(Math.abs(Math.abs(cb1.width - cb0.width) - 120) < 6 && cb1.height - cb0.height > 100, 'calculator resizes from its corner (' + Math.round(cb0.width) + '×' + Math.round(cb0.height) + ' -> ' + Math.round(cb1.width) + '×' + Math.round(cb1.height) + ')');
  await p.screenshot({ path: '/tmp/et_calc_big.png' });
  await p.click('[data-etp="c"] [data-ea="full"]'); await p.waitForTimeout(300);
  const cf = await p.locator('[data-etp="c"]').boundingBox(); ok(cf.width > 780, 'calculator full-screen (' + Math.round(cf.width) + ')');
  await p.click('[data-ck="C"]'); await p.click('[data-ck="7"]'); ok((await p.textContent('#etRes')) === '7', 'keys still work in full screen');
  await p.click('[data-etp="c"] [data-ea="full"]'); await p.waitForTimeout(200);
  for (const k of ['C', '1', '2', '5', '0', '×', '3', '6', '=']) await p.click(`[data-ck="${k}"]`);
  await p.click('[data-ea="ins"]'); await p.waitForTimeout(500);
  ok(await p.locator('#nodes').getByText('45,000').count() >= 1, 'result inserted as a node');
  // reload keeps everything
  await p.waitForTimeout(600); await p.reload(); await p.waitForTimeout(1800);
  ok(await p.locator('.et-tab:visible').count() === 2, 'tabs still enabled after reload');
  await p.click('[data-et="p"]'); await p.waitForTimeout(450);
  ok((await p.inputValue('#etPad')) === 'فكرة أولى\nفكرة ثانية', 'pad text survives a reload');
  console.log('errors', errs); ok(!errs.length, 'no page errors');
  await b.close(); console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
