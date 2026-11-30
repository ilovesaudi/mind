const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const p = await (await b.newContext({ viewport: { width: 1100, height: 760 } })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await p.goto('file://'+require('path').resolve(__dirname,'../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn','xm_test/flow.json'); await p.waitForTimeout(900);
  const sel = async tpl => { const tab = ['decL','decR'].includes(tpl)?'maps':'dg'; await p.click('#bTpl'); await p.waitForTimeout(200); await p.click(`[data-tab="${tab}"]`); await p.click(`[data-tpl="${tpl}"]`); await p.waitForTimeout(800); };
  const tree = () => p.evaluate(()=>JSON.parse(localStorage.getItem('zakerati.v2.local')).maps[JSON.parse(localStorage.getItem('zakerati.v2.local')).current].tree);
  const names = t => (t.children||[]).map(c=>c.text+'['+(c.children||[]).map(x=>x.text).join(',')+']').join(' | ');
  for (const t of ['flow','kanban','gantt','calendar','journey','sunburst','concept','golden','decL']) {
    await sel(t);
    // pick a depth-2 node by text
    const loc = p.locator('[data-title]').filter({hasText:'تجهيز الشحنة'}).first();
    await loc.click({force:true}); await p.waitForTimeout(250);
    const isSel = await p.evaluate(()=>!!document.querySelector('.sel'));
    await loc.dblclick({force:true}); await p.waitForTimeout(250);
    const ed = await p.evaluate(()=>!!document.activeElement && document.activeElement.isContentEditable);
    await p.keyboard.press('Control+a'); await p.keyboard.type('تم-'+t); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    await p.keyboard.press('Tab'); await p.waitForTimeout(250); await p.keyboard.type('ابن'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    const has = await p.evaluate(()=>[...document.querySelectorAll('[data-title]')].some(e=>e.textContent==='ابن'));
    await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
    console.log(t, JSON.stringify({isSel,ed,has}));
  }
  // kanban drag: move card 'تجهيز الشحنة' onto column 'التسليم' header
  await sel('kanban');
  const tr0 = await tree();
  const src = p.locator('[data-title]').filter({hasText:'إرسال تأكيد'}).first(), dst = p.locator('.khead').filter({hasText:'التسليم'}).first();
  const sb = await src.boundingBox(), db = await dst.boundingBox();
  await p.mouse.move(sb.x+sb.width/2, sb.y+sb.height/2); await p.mouse.down(); await p.mouse.move(sb.x+10, sb.y+30, {steps:4}); await p.mouse.move(db.x+db.width/2, db.y+db.height/2, {steps:12}); await p.waitForTimeout(200); await p.mouse.up(); await p.waitForTimeout(500);
  const tr1 = await tree();
  console.log('before:', names(tr0)); console.log('after: ', names(tr1));
  // gantt: collapse toggle
  await sel('gantt'); const r0 = await p.locator('.glab').count(); await p.locator('.glab .otg').first().click({force:true}); await p.waitForTimeout(300); const r1 = await p.locator('.glab').count(); console.log('gantt rows', r0, '->', r1);
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
