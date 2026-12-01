const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: 2, acceptDownloads: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = []) => ({ id, text, time: '', desc: '', children: ch }); m.template = 'radial'; m.tree = k('root', 'الخريطة الذهبية', [k('a', 'الموضوع الرئيسي 1'), k('b', 'الموضوع الرئيسي 2'), k('c', 'الموضوع 3')]); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2500);
  ok(await p.locator('.callout').count() === 0, 'no bubbles by default');
  await p.locator('#nodes .tn[data-id="a"]').first().click(); await p.click('#bSty'); await p.waitForTimeout(300); await p.click('[data-stab="items"]'); await p.waitForTimeout(300);
  await p.fill('#coIn', 'وسيلة الشرح'); await p.waitForTimeout(500);
  ok(await p.locator('.callout').count() === 1 && (await p.locator('.callout').innerText()).trim() === 'وسيلة الشرح', 'typing creates the bubble');
  await p.click('[data-cc="#C2255C"]'); await p.waitForTimeout(300); const bg = await p.locator('.callout').evaluate(e => getComputedStyle(e).backgroundColor); ok(bg === 'rgb(194, 37, 92)', 'colour applied ' + bg);
  await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300); await p.locator('#nodes .tn[data-id="c"]').first().click(); await p.click('#bSty'); await p.waitForTimeout(300); await p.click('[data-stab="items"]'); await p.fill('#coIn', 'تحت'); await p.waitForTimeout(300);
  const y1 = await p.locator('.callout[data-co="c"]').evaluate(e => e.getBoundingClientRect().top); await p.click('[data-cp="b"]'); await p.waitForTimeout(300); const y2 = await p.locator('.callout[data-co="c"]').evaluate(e => e.getBoundingClientRect().top); ok(y2 > y1, 'position below the node moves it down');
  await p.click('[data-coclr]'); await p.waitForTimeout(300); ok(await p.locator('.callout[data-co="c"]').count() === 0, 'delete button removes it');
  // another node + map options
  await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  await p.locator('#nodes .tn[data-id="b"]').first().click(); await p.click('#bSty'); await p.waitForTimeout(300); await p.click('[data-stab="items"]'); await p.fill('#coIn', 'ملاحظة سريعة'); await p.waitForTimeout(400);
  ok(await p.locator('.callout').count() === 2, 'two bubbles');
  await p.click('[data-stab="map"]'); await p.waitForTimeout(300); await p.click('[data-cm="s"]'); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  ok(await p.locator('.callout').count() === 1, 'mode «عند التحديد»: only the selected node shows its bubble');
  await p.locator('#nodes .tn[data-id="a"]').first().click(); await p.waitForTimeout(300); ok(/وسيلة الشرح/.test(await p.locator('.callout').innerText()), 'selecting another node switches the bubble');
  await p.click('#bSty'); await p.waitForTimeout(300); await p.click('[data-stab="map"]'); await p.click('[data-cm="h"]'); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  ok(await p.locator('.callout').count() === 0, 'mode «مخفية»: none');
  await p.click('#bSty'); await p.waitForTimeout(300); await p.click('[data-stab="map"]'); await p.click('[data-cm=""]'); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  ok(await p.locator('.callout').count() === 2, 'back to «دائماً»');
  await p.screenshot({ path: '/tmp/callout.png' });
  // tapping the bubble opens the editor on its text
  await p.locator('.callout >> nth=0').click(); await p.waitForTimeout(700); ok(await p.locator('#shSty.on').count() === 1 && await p.locator('#coIn').count() === 1, 'tapping a bubble opens its editor');
  await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300);
  // persists + cleaned
  await p.reload(); await p.waitForTimeout(2500); ok(await p.locator('.callout').count() === 2, 'persists after reload');
  // vector export includes the bubble text
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), (async () => { await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click('[data-exp="svg"]'); })()]);
  const fs = require('fs'); const path = await d.path(); const svg = fs.readFileSync(path, 'utf8'); ok(/ملاحظة سريعة/.test(svg) && /وسيلة الشرح/.test(svg) && /polygon/.test(svg), 'the SVG export has both bubbles with their pointers');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
