const { chromium } = require('playwright'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const errs = []; const c = await b.newContext({ viewport: { width: 1000, height: 800 } }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(process.env.APP_URL || ('file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit')); await p.waitForTimeout(2200);
  await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
  const txt = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree; const r = []; (function w(n) { r.push(n.text); (n.children || []).forEach(w); })(t); return r; });
  await p.click('#nodes .tn'); await p.keyboard.press('Tab'); await p.waitForTimeout(300);
  // type, Shift+Enter, type, Enter
  await p.keyboard.type('السطر الأول'); await p.keyboard.press('Shift+Enter'); await p.keyboard.type('السطر الثاني'); await p.waitForTimeout(200);
  ok(await p.locator('#nlbtn:not([hidden])').count() === 1, 'the round new-line button shows while writing');
  await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  let t = await txt(); ok(t.includes('السطر الأول\nالسطر الثاني'), 'Shift+Enter keeps a line break inside the node: ' + JSON.stringify(t[t.length - 1]));
  ok(await p.locator('#nlbtn:not([hidden])').count() === 0, 'the button hides after the edit');
  const h = await p.locator('#nodes .t', { hasText: 'السطر الأول' }).first().evaluate(e => e.getBoundingClientRect().height); const h1 = await p.locator('#nodes .tn .t').first().evaluate(e => e.getBoundingClientRect().height);
  ok(h > 40, 'the node shows two lines (' + Math.round(h) + 'px vs ' + Math.round(h1) + 'px)');
  // the button: tap, write, tap, write
  await p.locator('#nodes .t', { hasText: 'السطر الأول' }).first().dblclick(); await p.waitForTimeout(300);
  await p.keyboard.press('End'); await p.keyboard.press('Control+End');
  await p.click('#nlbtn'); await p.keyboard.type('الثالث'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => !!document.querySelector('.t.editing')), 'tapping the button does not end the edit');
  await p.keyboard.press('Enter'); await p.waitForTimeout(400); t = await txt(); ok(t.some(x => /السطر الثاني\nالثالث$/.test(x)), 'the button adds a line: ' + JSON.stringify(t[t.length - 1]));
  // Enter alone still saves; Escape cancels
  await p.locator('#nodes .t', { hasText: 'السطر الأول' }).first().dblclick(); await p.waitForTimeout(250); await p.keyboard.press('Control+End'); await p.keyboard.press('Shift+Enter'); await p.keyboard.type('x'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  t = await txt(); ok(!t.some(x => /x$/.test(x) && /الأول/.test(x)), 'Escape cancels the new line');
  // reload keeps it; A4 sheet shows it too
  await p.reload(); await p.waitForTimeout(2000); t = await txt(); ok(t.some(x => /الأول\nالسطر الثاني\nالثالث/.test(x)), 'saved text survives a reload');
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); l.maps[l.current].template = 'page'; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }); await p.reload(); await p.waitForTimeout(2200);
  const hp = await p.locator('#nodes .pgt .t', { hasText: 'الثالث' }).first().evaluate(e => e.getBoundingClientRect().height); ok(hp > 50, 'the A4 sheet keeps the lines (' + Math.round(hp) + 'px)');
  ok(errs.length === 0, 'no page errors ' + errs.join('|')); console.log(fails ? 'FAILS ' + fails : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})();
