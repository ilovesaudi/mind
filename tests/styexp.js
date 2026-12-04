const { chromium } = require('playwright');
const A = require('./_acc');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1100, height: 800 } });
  await ctx.addInitScript(() => { window.__saves = []; window.claude = { use: async n => n === 'downloads' ? { save: async o => { let d = o.data; if (d instanceof Blob) d = await d.text(); window.__saves.push({ name: o.filename, data: d }); } } : null }; });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/legacy-rich.xmind'); await p.waitForTimeout(2500);
  const sizes = async () => { await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click('[data-exp="svg"]'); await p.waitForFunction(() => window.__saves.length >= 1, null, { timeout: 30000 }); await p.waitForTimeout(300);
    const d = await p.evaluate(() => { const s = window.__saves.pop(); return s.data; }); return [...d.matchAll(/font-size="([\d.]+)"/g)].map(m => +m[1]).reduce((a, b) => Math.max(a, b), 0); };
  const a = await sizes();
  await p.click('#bSty'); await p.waitForTimeout(300); await p.click('#bMap'); await A.openAll(p); await p.locator('[data-fz="g"]').evaluate(el => { el.value = 160; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(500);
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  const c = await sizes(); console.log('max svg font-size before/after:', a, c, c > a * 1.4 ? 'PASS' : 'FAIL');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
