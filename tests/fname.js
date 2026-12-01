const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 1100, height: 700 }, acceptDownloads: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.title = 'خطة: الرحلة/الصيف؟'; m.tree.text = 'خطة الرحلة'; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2500);
  const names = [];
  for (const id of ['png', 'svg', 'pdfa4', 'pdf', 'md', 'csv', 'json']) {
    await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300);
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click(`[data-exp="${id}"]`)]); names.push(d.suggestedFilename()); await p.waitForTimeout(500);
  }
  console.log(names.join('\n'));
  const re = /^خطة الرحلة الصيف_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}(_كبير)?\.(png|svg|pdf|md|csv|json)$/; ok(names.every(n => re.test(n)), 'every export is named title_date_time (invalid characters removed)');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
