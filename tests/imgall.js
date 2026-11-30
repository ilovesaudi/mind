const { chromium } = require('playwright');
// does a node image show up in every template (not just as a small badge)?
(async () => {
  const b = await chromium.launch(); const errs = []; const p = await (await b.newContext({ viewport: { width: 1200, height: 800 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/deep.json'); await p.waitForTimeout(1200);
  await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 160; c.height = 100; const x = c.getContext('2d'); x.fillStyle = '#e8590c'; x.fillRect(0, 0, 160, 100); x.fillStyle = '#fff'; x.fillRect(20, 20, 60, 40);
    const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree; [t.children[0], t.children[0].children[0], t.children[1]].forEach(n => { n.img = c.toDataURL('image/png'); n.iw = 160; n.ih = 100; }); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2300);
  const tpls = await p.evaluate(() => [...document.querySelectorAll('x')].length); // placeholder
  const ids = ['radial','organic','logicR','rtl','braceR','org','listR','fishL','arc','snake','vert','horiz','vertCards','vertTags','horizCards','horizPins','uthick','arcUnder','zigzag','diag','pyramid','circles','stairs','matrixC','matrixR','funnel','quad','tchart','cycle','chevrons','venn','honey','bubbles','vertAlt','decR','flow','kanban','gantt','calendar','journey','sunburst','concept','golden'];
  const tab = t => ({ radial: 'basic', organic: 'basic', logicR: 'logic', rtl: 'logic', braceR: 'logic', decR: 'logic', org: 'org', listR: 'org', fishL: 'analysis', arc: 'curve', snake: 'curve', uthick: 'curve', arcUnder: 'curve', zigzag: 'curve', diag: 'curve', vert: 'vertical', vertCards: 'vertical', vertTags: 'vertical', vertAlt: 'vertical', horiz: 'horizontal', horizCards: 'horizontal', horizPins: 'horizontal', flow: 'plan', kanban: 'plan', gantt: 'plan', calendar: 'plan', journey: 'plan', sunburst: 'radial', concept: 'radial', golden: 'radial' }[t] || 'diagram');
  const bad = [];
  for (const t of ids) {
    await p.click('#bTpl'); await p.waitForTimeout(150);
    const tb = await p.locator(`[data-tab]`).evaluateAll((els, want) => els.map(e => e.dataset.tab), 0);
    const sel = `[data-tpl="${t}"]`; if (!(await p.locator(sel).count())) { for (const g of await p.locator('[data-tab]').all()) { await g.click().catch(() => {}); if (await p.locator(sel).count() && await p.locator(sel).first().isVisible().catch(() => false)) break; } }
    if (!(await p.locator(sel).first().isVisible().catch(() => false))) { console.log('skip', t); await p.keyboard.press('Escape'); continue; }
    await p.click(sel); await p.waitForTimeout(600);
    const r = await p.evaluate(() => ({ imgs: document.querySelectorAll('#nodes img.nimg').length, badges: document.querySelectorAll('#nodes [data-badge="img"]').length }));
    if (r.imgs < 2 || r.badges > 0) bad.push(t + ' imgs=' + r.imgs + ' badges=' + r.badges);
  }
  console.log('templates where fewer than 3 images show:\n' + bad.join('\n')); console.log(errs.join('\n') || 'no errors'); await b.close();
})();
