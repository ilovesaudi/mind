const { chromium, devices } = require('playwright');
const A = require('./_acc');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const ctx = await b.newContext({ ...devices['iPad (gen 7)'] });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  const bx = async s => p.locator(s).first().boundingBox(); const tap = async s => { const r=await bx(s); await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2); };
  // add note + emoji to "البحث"
  await tap('.tn.lv1:has-text("البحث")'); await p.waitForTimeout(300); await p.tap('#bDet'); await p.waitForTimeout(400); await A.tool(p, 'note');
  await p.fill('[data-pnote]','هذه ملاحظة طويلة\nللتأكد من أنها تظهر عند اللمس'); await p.tap('#bSty'); await p.tap('[data-stab="deco"]'); await A.openAll(p); await p.waitForTimeout(200); await p.fill('[data-pemo]','🧪'); await p.tap('[data-pe="🚀"]');
  console.log('emoji field now:', await p.inputValue('[data-pemo]'));
  console.log('number icons in grid:', await p.locator('.icogrid [data-pi^="p"]').count()); await p.tap('[data-pi="p10"]'); await p.tap('[data-pi="p7"]');
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  await p.screenshot({path:'shots/n13-map.png'});
  // deselect, then touch the node -> note card
  await p.touchscreen.tap(200,300); await p.waitForTimeout(300); console.log('card hidden after deselect:', await p.locator('#ncard').isHidden());
  await tap('.tn.lv1:has-text("البحث")'); await p.waitForTimeout(400); console.log('card visible on tap:', await p.locator('#ncard').isVisible(), '|', (await p.textContent('#ncB')).replace(/\n/g,'/'));
  await p.screenshot({path:'shots/n13-card.png'});
  await p.tap('#ncX'); await p.waitForTimeout(200); console.log('closed:', await p.locator('#ncard').isHidden());
  await tap('.tn.lv1:has-text("البحث") .bdg[data-badge="note"]'); await p.waitForTimeout(300); console.log('badge tap reopens:', await p.locator('#ncard').isVisible());
  await p.tap('#ncEdit'); await p.waitForTimeout(600); console.log('edit opens the note field, focused:', await p.evaluate(()=>document.activeElement.hasAttribute('data-pnote')));
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  // auto-number children of root
  await tap('.tn.lv0'); await p.waitForTimeout(300); await p.tap('#bMap'); await p.waitForTimeout(200); await p.tap('[data-cmd="aNum"]'); await p.waitForTimeout(500);
  await p.screenshot({path:'shots/n13-numbered.png'});
  console.log('numbered icons on map:', await p.locator('.tn.lv1 .ic').count());
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
