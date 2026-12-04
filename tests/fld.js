const { chromium } = require('playwright');
const A = require('./_acc');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 1100, height: 800 }, deviceScaleFactor: 2, acceptDownloads: true, locale: 'ar-SA' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = []) => ({ id, text, time: '', desc: '', children: ch }); m.template = 'radial'; m.tree = k('root', 'يوميات', [k('a', 'اجتماع'), k('b', 'مهمة'), k('c', 'موعد')]); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2500);
  const open = async id => { await p.locator(`#nodes .tn[data-id="${id}"]`).first().click(); await p.click('#bTools'); await p.waitForTimeout(250); await A.tool(p, 'date'); await p.waitForTimeout(250); };
  const txt = id => p.locator(`#nodes .tn[data-id="${id}"] .t`).innerText();
  await open('a'); await p.click('[data-fin="today"]'); await p.waitForTimeout(300); await p.click('[data-fin="today:day"]'); await p.waitForTimeout(300); await p.click('[data-fin="today:hijri"]'); await p.waitForTimeout(300); await p.click('[data-fin="now"]'); await p.waitForTimeout(400);
  const t1 = (await txt('a')).replace(/\s+/g, ' '); console.log('a:', t1);
  const now = await p.evaluate(() => new Date().toISOString());
  ok(/اجتماع/.test(t1) && /20\d\d/.test(t1) && /هـ/.test(t1) && /(ص|م)/.test(t1), 'live fields rendered with the text (date, day, hijri, time 12h)'); ok(!/[٠-٩]/.test(t1), 'Latin digits only');
  const raw = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps[l.current].tree.children[0].text; }); console.log('raw:', raw); ok(/\{\{today\}\}/.test(raw) && /\{\{now\}\}/.test(raw) && /^اجتماع/.test(raw), 'stored as tokens after the typed words');
  await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  // fixed mode + picked date + countdown
  await open('b'); await p.click('[data-fmode="f"]'); await p.click('[data-fin="today"]'); await p.waitForTimeout(300);
  await p.fill('[data-fdate]', '2026-12-25'); await p.dispatchEvent('[data-fdate]', 'input'); await p.click('[data-fin2="d:hijri"]'); await p.waitForTimeout(300); await p.click('[data-fin2="in"]'); await p.waitForTimeout(300);
  await p.fill('[data-ftime]', '14:30'); await p.dispatchEvent('[data-ftime]', 'input'); await p.click('[data-fin2="t"]'); await p.waitForTimeout(400);
  const raw2 = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps[l.current].tree.children[1].text; }); console.log('raw2:', raw2); const t2 = (await txt('b')).replace(/\s+/g, ' '); console.log('b:', t2);
  ok(/\{\{d:\d{4}-\d\d-\d\d\}\}/.test(raw2) && /\{\{d:2026-12-25:hijri\}\}/.test(raw2) && /\{\{in:2026-12-25\}\}/.test(raw2) && /\{\{t:14:30\}\}/.test(raw2), 'fixed date, picked hijri, countdown and fixed time tokens');
  ok(/2:30 م/.test(t2) && /باقي|منذ|اليوم/.test(t2), '14:30 → 2:30 م, countdown shown');
  await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  // editing shows the raw tokens, cancel restores
  await p.locator('#nodes .tn[data-id="a"]').first().dblclick(); await p.waitForTimeout(400); const ed = await p.locator('#nodes .tn[data-id="a"] .t').innerText(); ok(/\{\{today\}\}/.test(ed), 'editing shows the field codes'); await p.keyboard.press('Escape'); await p.waitForTimeout(400); ok(await p.locator('#nodes .tn[data-id="a"] .fld').count() >= 3, 'after cancel the values are back');
  // library title, markdown export
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); });
  await p.locator('#nodes .tn[data-id="root"]').first().click(); await p.click('#bTools'); await p.waitForTimeout(250); await A.tool(p, 'date'); await p.click('[data-fin="today"]'); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(400);
  const title = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps[l.current].title; }); console.log('title:', title); ok(!/\{\{/.test(title) && /20\d\d/.test(title), 'map title in the library shows the value, not the code');
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), (async () => { await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click('[data-exp="md"]'); })()]);
  const md = require('fs').readFileSync(await d.path(), 'utf8'); ok(!/\{\{/.test(md) && /20\d\d/.test(md), 'Markdown export has plain values');
  await p.screenshot({ path: '/tmp/fld.png' }); console.log(errs.join('\n') || 'no errors'); await b.close();
})();
