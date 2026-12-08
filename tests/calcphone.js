const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 640 }, deviceScaleFactor: 2, colorScheme: 'dark' }); const p = await c.newPage(); let bad = 0;
  await p.goto('file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(1700);
  await p.click('#bMenu'); await p.evaluate(() => document.querySelector('#mTabC').click()); await p.waitForTimeout(300);
  await p.click('[data-et="c"]'); await p.waitForTimeout(450);
  const r = await p.evaluate(() => { const pn = document.querySelector('[data-etp="c"]').getBoundingClientRect(), ks = [...document.querySelectorAll('.et-keys button')].map(x => x.getBoundingClientRect()), hd = document.querySelector('[data-etp="c"] .et-h').getBoundingClientRect(); return { pb: pn.bottom, kb: Math.max(...ks.map(k => k.bottom)), kh: Math.min(...ks.map(k => k.height)), top: pn.top, vh: innerHeight, hh: hd.height }; });
  console.log(JSON.stringify(r)); if (r.kb > r.pb || r.pb > r.vh || r.kh < 26) bad++;
  await p.screenshot({ path: '/tmp/calc_phone.png' });
  for (const k of ['1', '2', '×', '3']) await p.click(`[data-ck="${k}"]`); await p.click('[data-etp="c"] [data-ea="ins"]'); await p.waitForTimeout(400);
  const n = await p.locator('#nodes').getByText('36').count(); console.log('inserted', n); if (!n) bad++;
  await b.close(); console.log(bad ? 'FAIL' : 'ALL OK'); process.exit(bad);
})();
