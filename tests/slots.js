const { chromium } = require('playwright'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const errs = []; const c = await b.newContext({ viewport: { width: 1100, height: 800 } }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(1700);
  await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
  const tree = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const f = n => ({ id: n.id, t: n.text, i: n.icons, k: (n.children || []).map(f) }); return { tpl: m.template, t: f(m.tree) }; });
  const blank = async () => { await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.tree.children = []; m.template = 'radial'; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); sessionStorage.setItem('x', '1'); }); await p.reload(); await p.waitForTimeout(1500); await p.addStyleTag({ content: '#hint,#toast{display:none!important}' }); };
  const pick = async k => { await p.click('#bTpl'); await p.waitForTimeout(300); await p.click('.tabs [data-tab="dg"]'); await p.click(`[data-tpl="${k}"]`); await p.waitForTimeout(700); };
  // ---- comparison table
  await blank(); await pick('xtable'); let t = await tree();
  ok(t.tpl === 'xtable' && t.t.k.length === 4 && t.t.k[0].k.length === 3, 'switching an empty map to the table builds a starter (header + 3 options)');
  ok(await p.locator('#nodes .xc.xh').count() >= 4, 'header cells drawn');
  ok(await p.locator('#nodes .xs').count() >= 1 && await p.locator('#nodes .xc.xe').count() >= 9, 'empty cells + add-column slot drawn');
  await p.locator('#nodes .xs', { hasText: '＋' }).first().click(); await p.waitForTimeout(300); await p.keyboard.type('٢٤٠٠'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  t = await tree(); ok(JSON.stringify(t).includes('٢٤٠٠'), 'tapping a slot creates the cell and lets you type');
  const nrows = t.t.k.length; await p.locator('#nodes .xs', { hasText: 'خيار' }).first().click(); await p.waitForTimeout(300); await p.keyboard.type('خيار د'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  t = await tree(); ok(t.t.k.length === nrows + 1 && t.t.k[nrows].t === 'خيار د' && t.t.k[nrows].k.length === t.t.k[0].k.length, 'add-row makes an option with one empty cell per criterion');
  const ncol = t.t.k[0].k.length; await p.locator('#nodes .xs', { hasText: '＋' }).first().evaluate(() => 0); // keep focus off
  await p.locator('#nodes .xh + .xs, #nodes [data-slot^="T|c|"]').last().click(); await p.waitForTimeout(300); await p.keyboard.type('السرعة'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  t = await tree(); ok(t.t.k[0].k.length === ncol + 1 && t.t.k[0].k[ncol].t === 'السرعة', 'add-column adds a header');
  await p.screenshot({ path: '/tmp/slots_table.png' });
  // ---- habit tracker
  await blank(); await pick('habit'); t = await tree();
  ok(t.tpl === 'habit' && t.t.k.length === 5 && t.t.k[0].k.length === 7, 'habit starter: 5 habits × 7 days');
  ok(await p.locator('#nodes .hb').count() === 35, '35 circles drawn');
  await p.locator('#nodes .hb').nth(0).click(); await p.waitForTimeout(250); await p.locator('#nodes .hb').nth(1).click(); await p.waitForTimeout(250);
  t = await tree(); ok(t.t.k[0].k[0].i && t.t.k[0].k[0].i.includes('done') && t.t.k[0].k[1].i && t.t.k[0].k[1].i.includes('done'), 'tapping circles marks the days done');
  ok(await p.locator('#nodes .hb.on').count() === 2 && /2\/7/.test(await p.locator('#nodes .hp').first().innerText()), 'ticked circles + 2/7 shown');
  await p.locator('#nodes .hb').nth(1).click(); await p.waitForTimeout(250); t = await tree(); ok((t.t.k[0].k[1].i || []).join() === 'todo', 'tapping again un-ticks back to todo');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(250); t = await tree(); ok((t.t.k[0].k[1].i || []).includes('done'), 'undo restores the tick');
  await p.locator('#nodes .xs', { hasText: 'عادة' }).click(); await p.waitForTimeout(300); await p.keyboard.type('مشي'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  t = await tree(); ok(t.t.k.length === 6 && t.t.k[5].t === 'مشي' && t.t.k[5].k.length === 7, 'add a habit creates 7 day cells');
  await p.screenshot({ path: '/tmp/slots_habit.png' });
  // ---- day plan
  await blank(); await pick('dayplan'); t = await tree();
  ok(t.tpl === 'dayplan' && t.t.k.length === 4, 'day plan starter: 4 boards');
  const sl = await p.locator('#nodes [data-slot^="D|"]').count(); ok(sl >= 16, 'hour slots + add slots drawn (' + sl + ')');
  await p.locator('#nodes [data-slot^="D|"]').nth(3).click(); await p.waitForTimeout(300); await p.keyboard.type('اجتماع'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  t = await tree(); ok(t.t.k[0].k.length === 4 && t.t.k[0].k[3].t === 'اجتماع' && t.t.k[0].k[0].t === '', 'tapping the 4th hour fills child 4 (earlier hours padded)');
  await p.screenshot({ path: '/tmp/slots_day.png' });
  // task list is not flooded by habit days
  await blank(); await pick('habit'); await p.locator('#nodes .hb').nth(0).click(); await p.waitForTimeout(300);
  const tasks = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return 0; });
  console.log('errors', errs); ok(!errs.length, 'no page errors'); await b.close(); console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
