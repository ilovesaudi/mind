const { chromium } = require('playwright'); const fs = require('fs');
const A = require('./_acc');
// cork board colours (green / black / white), note font, and a font added from the user's own device
(async () => {
  const FONT = process.argv[2];
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => { window.__saves = []; window.claude = { use: async n => n === 'downloads' ? { save: async o => { let d = o.data; if (d instanceof Blob) d = await d.text(); window.__saves.push({ name: o.filename, data: typeof d === 'string' ? d : '' }); } } : null }; });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  const url = 'file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit';
  await p.goto(url); await p.waitForTimeout(2300);
  await p.evaluate(() => { let k = 0; const id = () => 'n' + (k++) + Math.random().toString(36).slice(2, 5); const mk = (t, kids) => ({ id: id(), text: t, time: '', desc: '', children: (kids || []).map(x => mk(x)) });
    const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.template = 'cork'; m.tree = { id: 'root', text: 'الدرس', time: '', desc: '', children: [mk('المقدمة', ['تعريف', 'أمثلة']), mk('القاعدة', ['الشرح']), mk('التطبيق', []), mk('الواجب', ['صفحة 12'])] }; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2300);
  await p.click('#bSty'); await p.waitForTimeout(300); await p.click('#bMap'); await A.openAll(p);
  for (const k of ['g', 'k', 'w']) { await p.click(`[data-pb="${k}"]`); await p.waitForTimeout(400); ok(await p.locator(`#nodes .corkbd.${k}`).count() === 1, 'board colour ' + k); if (k === 'g') { await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/cork-green.png' }); await p.click('#bSty'); await p.waitForTimeout(300); await p.click('#bMap'); await A.openAll(p); } }
  await p.click('[data-pb="g"]'); await p.waitForTimeout(300);
  ok(await p.locator('[data-mnf] option').count() > 20, 'the note font list is there');
  if (FONT) {
    await p.setInputFiles('#ufIn', FONT); await p.waitForTimeout(900);
    const opts = await p.locator('[data-mnf] option').allTextContents(); const mine = opts.find(o => /من جهازك/.test(o)); console.log('user font option:', mine); ok(!!mine, 'the uploaded font shows in the list');
    await p.selectOption('[data-mnf]', { label: mine }); await p.waitForTimeout(600);
    const fam = await p.evaluate(() => getComputedStyle(document.querySelector('#nodes .stk')).fontFamily); console.log('note font:', fam.slice(0, 50)); ok(/ZUF/.test(fam), 'notes use the uploaded font');
    await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
    await p.reload(); await p.waitForTimeout(2500); const fam2 = await p.evaluate(() => getComputedStyle(document.querySelector('#nodes .stk')).fontFamily); const loaded = await p.evaluate(() => [...document.fonts].some(f => /ZUF/.test(f.family) && f.status === 'loaded')); ok(/ZUF/.test(fam2) && loaded, 'the font is still there after reloading (kept on the device)');
    await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click('[data-exp="svg"]'); await p.waitForFunction(() => window.__saves.length >= 1, null, { timeout: 30000 }); const sv = await p.evaluate(() => window.__saves[0].data); ok(/font-family:'ZUF-/.test(sv) && /data:font\//.test(sv), 'SVG export embeds the uploaded font (' + sv.length + ' bytes)');
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
