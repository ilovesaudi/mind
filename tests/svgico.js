const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1100, height: 800 } });
  await ctx.addInitScript(() => { window.__saves = []; window.claude = { use: async n => n === 'downloads' ? { save: async o => { let d = o.data; if (d instanceof Blob) d = await d.text(); window.__saves.push(d); } } : null }; });
  const p = await ctx.newPage(); await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/legacy-rich.xmind'); await p.waitForTimeout(2500);
  await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click('[data-exp="svg"]'); await p.waitForFunction(() => window.__saves.length >= 1, null, { timeout: 30000 });
  const d = await p.evaluate(() => window.__saves[0]); const sc = [...d.matchAll(/scale\(([\d.]+) ([\d.]+)\)/g)].map(m => +m[1]);
  console.log('icon scales:', [...new Set(sc.map(v => v.toFixed(2)))].join(','), sc.every(v => v > 1 && v < 1.3) ? 'PASS' : 'CHECK');
  require('fs').writeFileSync('svgout/ico.svg', d); await b.close();
})();
