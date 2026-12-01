const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1100, height: 700 } }); const p = await ctx.newPage();
  await ctx.addInitScript(() => { window.__names = []; window.claude = { use: async n => n === 'downloads' ? { save: async o => { window.__names.push(o.filename); } } : null }; });
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.title = 'خطة: الرحلة/الصيف؟'; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2500);
  for (const id of ['png', 'svg', 'pdfa4', 'pdf', 'md', 'csv', 'json']) { await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); const n0 = await p.evaluate(() => window.__names.length); await p.click(`[data-exp="${id}"]`); await p.waitForFunction(n => window.__names.length > n, n0, { timeout: 60000 }); }
  console.log((await p.evaluate(() => window.__names)).join('\n')); await b.close();
})();
