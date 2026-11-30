const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const p = await (await b.newContext({ viewport: { width: 1100, height: 760 } })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn','xm_test/deep.json'); await p.waitForTimeout(900);
  for (const [tab,t] of [['tl','vert'],['dg','pyramid'],['dg','stairs'],['maps','fishL'],['tl','horiz']]) {
    await p.click('#bTpl'); await p.waitForTimeout(200); await p.click(`[data-tab="${tab}"]`); await p.click(`[data-tpl="${t}"]`); await p.waitForTimeout(900);
    const row = p.locator('.orow[data-d="2"] .t').first();
    const txt = await row.textContent();
    await row.click({force:true}); await p.waitForTimeout(250);
    const sel = await p.evaluate(()=>document.querySelectorAll('.orow.sel').length);
    // edit by double click
    await row.dblclick({force:true}); await p.waitForTimeout(250);
    const editing = await p.evaluate(()=>!!document.activeElement && document.activeElement.isContentEditable);
    await p.keyboard.press('Control+a'); await p.keyboard.type('معدّل-'+t); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    const after = await p.evaluate(()=>[...document.querySelectorAll('.orow .t')].some(e=>e.textContent.includes('معدّل-')));
    // add child to selected
    const before = await p.evaluate(()=>document.querySelectorAll('.orow').length);
    await p.keyboard.press('Tab'); await p.waitForTimeout(300); await p.keyboard.type('طفل'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    const aft = await p.evaluate(()=>document.querySelectorAll('.orow').length);
    // toggle collapse of first .otg in a row
    const tg = p.locator('.orow .otg').first(); const r0 = await p.evaluate(()=>document.querySelectorAll('.orow').length);
    await tg.click({force:true}); await p.waitForTimeout(300);
    const r1 = await p.evaluate(()=>document.querySelectorAll('.orow').length);
    await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
    console.log(t, JSON.stringify({txt,sel,editing,after,rowsBefore:before,rowsAfterAdd:aft,collapse:[r0,r1]}));
  }
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
