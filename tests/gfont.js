const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const A = require('./_acc');
// Google fonts: pick a font in the map style panel, check it really loads and is embedded in exports (needs the built site/)
(async () => {
  const srv = spawn('node', ['serve.js', '../site', '8110'], { cwd: __dirname, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 1100, height: 760 } });
  await ctx.addInitScript(() => { window.__saves = []; window.claude = { use: async n => n === 'downloads' ? { save: async o => { let d = o.data; if (d instanceof Blob) d = await d.text(); window.__saves.push({ name: o.filename, data: typeof d === 'string' ? d : '' }); } } : null }; });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:8110/'); await p.waitForTimeout(2500);
  await p.setInputFiles('#fileIn', 'xm_test/flow.json'); await p.waitForTimeout(900);
  await p.click('#bSty'); await p.waitForTimeout(400); await p.click('#bMap'); await A.openAll(p); await p.waitForTimeout(200);
  const n = await p.locator('[data-mff] option').count(); ok(n > 25, 'font list has ' + n + ' options');
  for (const k of ['cairo', 'amiri', 'inter']) {
    await p.selectOption('[data-mff]', k); await p.waitForTimeout(1200);
    const r = await p.evaluate(async k => { await document.fonts.ready; const fam = getComputedStyle(document.querySelector('#nodes')).fontFamily; const first = fam.split(',')[0].replace(/['"]/g, ''); return { fam, loaded: [...document.fonts].filter(f => f.family.replace(/['"]/g, '') === first && f.status === 'loaded').length }; }, k);
    ok(r.loaded > 0, `${k}: font face loaded (${r.fam.slice(0, 40)})`);
    if (k === 'cairo') await p.screenshot({ path: 'shots/gfont-cairo.png' });
  }
  await p.selectOption('[data-mff]', 'cairo'); await p.waitForTimeout(800);
  await p.keyboard.press('Escape'); await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click('[data-exp="svg"]');
  await p.waitForFunction(() => window.__saves.length >= 1, null, { timeout: 30000 });
  const sv = await p.evaluate(() => window.__saves[0]); fs.writeFileSync('shots/gfont.svg', sv.data);
  ok(/font-family:\s*'Cairo'/.test(sv.data) && /data:font\/woff2;base64,/.test(sv.data), 'SVG export embeds the Cairo @font-face (' + sv.data.length + ' bytes)');
  ok(!/font-family:\s*'Amiri'/.test(sv.data), 'unused fonts are not embedded');
  await p.close(); await b.close(); srv.kill(); console.log(errs.join('\n') || 'no errors');
})();
