const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1100, height: 800 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/deep.json'); await p.waitForTimeout(1200);
  for (const tpl of ['fishL', 'fishR']) {
    await p.click('#bTpl'); await p.waitForTimeout(200); await p.click('[data-tab="maps"]'); await p.click(`[data-tpl="${tpl}"]`); await p.waitForTimeout(800);
    const n = await p.locator('.part[data-id]').count();
    for (let i = 0; i < n; i++) {
      const el = p.locator('.part[data-id]').nth(i); const txt = (await el.textContent()).trim().slice(0, 14);
      const bb = await el.boundingBox(); if (!bb) continue;
      await p.mouse.click(bb.x + bb.width / 2, bb.y + Math.min(bb.height / 2, 12)); await p.waitForTimeout(150);
      const r = await p.evaluate(() => { const e = document.querySelector('.part.sel, .orow.sel'); if (!e) return 'NO SEL'; const c = getComputedStyle(e); return e.className.replace(/\s+/g, '.') + ' | ' + c.boxShadow.slice(0, 40) + ' | ' + c.outlineStyle; });
      if (/NO SEL|none \| none/.test(r) || !/sel/.test(r)) console.log(tpl, i, JSON.stringify(txt), r);
    }
  }
  console.log(errs.join('\n') || 'done'); await b.close();
})();
