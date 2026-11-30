const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const p = await (await b.newContext({ viewport: { width: 1000, height: 700 } })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html') + '#edit');
  await p.waitForTimeout(1500);
  console.log('hint shown at start:', await p.locator('#hint.on').count());
  await p.waitForTimeout(5600); console.log('hint after 5.6s:', await p.locator('#hint.on').count());
  const keys=['quad','cards3','tchart','cycle','chevrons','funnel','venn','honey','bubbles','vertAlt'];
  for (const t of keys) {
    await p.click('#bTpl'); await p.waitForTimeout(250);
    const tab = t==='vertAlt'?'tl':'dg'; await p.click(`[data-tab="${tab}"]`); await p.click(`[data-tpl="${t}"]`); await p.waitForTimeout(1000);
    await p.evaluate(()=>document.querySelector('#toast').classList.remove('on'));
    await p.screenshot({ path:`shots/m-${t}.png` });
  }
  // new map flow
  await p.click('#bMenu'); await p.click('#mNew'); await p.waitForTimeout(600);
  console.log('editing root right after new map:', await p.locator('.t.editing').count(), '| text:', await p.evaluate(()=>document.querySelector('.t.editing')?.textContent));
  await p.keyboard.type('مشروع جديد'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  console.log('root now:', await p.locator('.tn.lv0').textContent(), '| hint visible:', await p.locator('#hint.on').count());
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
