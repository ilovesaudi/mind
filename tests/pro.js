const { chromium } = require('playwright');
const A = require('./_acc');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const ctx = await b.newContext({ viewport: { width: 1000, height: 720 } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { errs.push('DIALOG'); d.dismiss(); });
  await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  const count = () => p.locator('.tn').count();
  const n0 = await count(); console.log('nodes:', n0);
  // duplicate a subtree via the more menu
  await p.locator('.tn.lv1:has-text("البناء")').first().click(); await p.click('#bTools'); await p.waitForTimeout(200); await p.screenshot({path:'shots/pro-more.png'});
  await p.click('[data-cmd="aDup"]'); await p.waitForTimeout(400); console.log('after duplicate:', await count());
  // copy + paste into another branch (keyboard)
  await p.locator('.tn.lv1:has-text("البحث")').first().click(); await p.keyboard.press('Control+c'); 
  await p.locator('.tn.lv1:has-text("الإطلاق")').first().click(); await p.keyboard.press('Control+v'); await p.waitForTimeout(400); console.log('after paste:', await count());
  // undo twice
  await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.waitForTimeout(300); console.log('after 2 undo:', await count());
  // fold all / expand all
  await p.locator('.tn.lv0').first().click(); await p.click('#bFold'); await p.waitForTimeout(500); console.log('after fold all:', await count());
  await p.locator('.tn.lv0').first().click(); await p.click('#bFold'); await p.waitForTimeout(500); console.log('after expand all:', await count());
  // map search incl. collapsed branch
  await p.locator('.tn.lv1:has-text("البحث") .tg').first().click({force:true}).catch(()=>{}); await p.waitForTimeout(300);
  await p.keyboard.press('Control+f'); await p.waitForTimeout(200); await p.fill('#sq','النموذج'); await p.waitForTimeout(500);
  console.log('search count:', await p.textContent('#scnt'), '| highlighted:', await p.locator('.hit,.hitc').count());
  await p.screenshot({path:'shots/pro-search.png'});
  await p.fill('#sq','مقابلات'); await p.waitForTimeout(500); console.log('hidden match:', await p.textContent('#scnt'), '| current visible:', await p.locator('.hitc').count());
  await p.fill('#sq','اختبار الاستخدام'); await p.keyboard.press('Enter'); await p.waitForTimeout(300); console.log('enter next:', await p.textContent('#scnt'));
  await p.click('#sClose'); await p.waitForTimeout(200);
  // library: add notes then search/sort
  await p.locator('.tn.lv1:has-text("التصميم")').first().click(); await p.click('#bDet'); await A.tool(p, 'note'); await p.fill('[data-pnote]','تذكير بمراجعة الشعار مع العميل'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.click('#bMenu'); await p.click('#mSample'); await p.waitForTimeout(500);
  await p.click('#bBrand'); await p.waitForTimeout(400);
  console.log('library rows:', await p.locator('.mrow').count());
  await p.fill('#libQ','الشعار'); await p.waitForTimeout(300); console.log('search "الشعار":', await p.locator('.mrow').count(), '|', (await p.locator('#libList').textContent()).replace(/\s+/g,' ').slice(0,120));
  await p.fill('#libQ','مراجعه'); await p.waitForTimeout(300); console.log('search normalized "مراجعه":', await p.locator('.mrow').count());
  await p.fill('#libQ','zzz'); await p.waitForTimeout(300); console.log('no result:', (await p.locator('#libList').textContent()).trim());
  await p.fill('#libQ',''); await p.selectOption('#libSort','name'); await p.waitForTimeout(300); await p.screenshot({path:'shots/pro-lib.png'});
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
