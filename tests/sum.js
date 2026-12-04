const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const p = await (await b.newContext({ viewport: { width: 1100, height: 760 } })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn','xm_test/deep.json'); await p.waitForTimeout(900);
  const tree = () => p.evaluate(()=>{const l=JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps[l.current].tree;});
  const pick = async txt => { await p.locator('[data-title]').filter({hasText:new RegExp('^'+txt+'$')}).first().click({force:true}); await p.waitForTimeout(200); };
  // create summary on 'فيديو' (child of الدروس)
  await pick('فيديو'); await p.click('#bTools'); await p.waitForTimeout(200); await p.click('[data-cmd="aSum"]'); await p.waitForTimeout(400);
  await p.keyboard.type('وسائط'); await p.waitForTimeout(200);
  await p.click('#smNext'); await p.waitForTimeout(300);
  await p.screenshot({ path:'shots/sum1.png' });
  await p.click('#sDone'); await p.waitForTimeout(300);
  const t1 = await tree(); const dr = t1.children[0].children[0]; console.log('sums:', JSON.stringify(dr.sums), 'kids:', dr.children.map(c=>c.id).join(','));
  // second summary on a level-1 node range
  await pick('التقنية'); await p.click('#bTools'); await p.click('[data-cmd="aSum"]'); await p.waitForTimeout(300); await p.keyboard.type('منتج'); await p.click('#smNext'); await p.click('#sDone'); await p.waitForTimeout(300);
  await p.screenshot({ path:'shots/sum2.png' });
  // undo twice removes
  await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
  console.log('after undo x2 sums:', (await p.evaluate(()=>document.querySelectorAll('.sumn').length)));
  await p.keyboard.press('Control+y'); await p.waitForTimeout(200);
  // other templates
  const out = [];
  for (const [tab,tpl] of [['maps','logicR'],['maps','org'],['tl','vert'],['dg','kanban'],['dg','sunburst']]) {
    await p.click('#bTpl'); await p.waitForTimeout(200); await p.click(`[data-tab="${tab}"]`); await p.click(`[data-tpl="${tpl}"]`); await p.waitForTimeout(700);
    out.push(tpl+':'+await p.evaluate(()=>document.querySelectorAll('.sumn').length)); await p.screenshot({ path:`shots/sum-${tpl}.png` });
  }
  console.log(out.join(' '));
  // md export contains summaries? check via function not exposed; check json
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
