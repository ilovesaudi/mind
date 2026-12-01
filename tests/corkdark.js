const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1000, height: 700 }, colorScheme: 'dark' })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, children = []) => ({ id, text, time: '', desc: '', children }); m.template = 'cork';
    m.tree = k('root', 'الميزانية', [k('a', 'سيارة', [k('a1', 'بنزين = 500'), k('a2', 'تأمين', [k('a3', 'تأمين - 278 = 278 ريال')])]), k('b', 'الخدمات', [k('b1', 'كهرباء = 900')])]); m.tree.tot = 1; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2500);
  const cols = await p.evaluate(() => [...document.querySelectorAll('.lbl.stk .orow .t, .lbl.stk .outl')].map(e => getComputedStyle(e).color)); console.log(cols.slice(0, 4));
  ok(cols.length > 0 && cols.every(c => c === 'rgb(36, 31, 11)'), 'all text on the sticky notes is dark in the dark theme');
  await p.screenshot({ path: '/tmp/corkdark.png' }); console.log(errs.join('\n') || 'no errors'); await b.close();
})();
