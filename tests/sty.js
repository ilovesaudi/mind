const { chromium } = require('playwright');
const A = require('./_acc');
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', 'xm_test/legacy-rich.xmind'); await p.waitForTimeout(2500); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  const tree = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps[l.current].tree; });
  const kid = (t, txt) => t.children.find(c => c.text === txt);
  // select a node and open the panel
  await p.locator('.tn [data-title]').filter({ hasText: /^الحجوزات$/ }).first().click({ force: true }); await p.waitForTimeout(300);
  await p.click('#bSty'); await A.openAll(p); await p.waitForTimeout(400);
  const tgc = async k => { await p.click(`[data-tg="${k}"]`); await p.waitForTimeout(250); };
  await tgc('b'); await tgc('i'); await tgc('u'); await tgc('s');
  await p.click('[data-fs="2"]'); await p.waitForTimeout(200); await p.click('[data-fs="2"]'); await p.waitForTimeout(200);
  await p.click('[data-tc="#E03131"]'); await p.waitForTimeout(200); await p.click('[data-al="r"]'); await p.waitForTimeout(200); await p.click('[data-sh="rect"]'); await p.waitForTimeout(250);
  await p.selectOption('[data-nff]', 'times'); await p.waitForTimeout(300);
  let t = await tree(); let n = kid(t, 'الحجوزات'); console.log('node sty:', JSON.stringify(n.sty));
  ok(n.sty && n.sty.i === 1 && n.sty.u === 1 && n.sty.s === 1 && n.sty.tc === '#E03131' && n.sty.al === 'r' && n.sty.sh === 'rect' && n.sty.ff === 'times' && n.sty.fs >= 20, 'node text style saved');
  const cs = await p.evaluate(() => { const e = [...document.querySelectorAll('.tn [data-title]')].find(x => x.textContent === 'الحجوزات'); const c = getComputedStyle(e); return { fs: c.fontSize, fst: c.fontStyle, td: c.textDecorationLine, col: c.color, ff: c.fontFamily.slice(0, 20), cls: e.closest('.tn').className }; });
  console.log(JSON.stringify(cs)); ok(cs.fst === 'italic' && /underline/.test(cs.td) && /line-through/.test(cs.td) && cs.col === 'rgb(224, 49, 49)' && /sh-rect/.test(cs.cls), 'node style applied in the DOM');
  await p.screenshot({ path: 'shots/sty-node.png' });
  // fonts tab: sliders
  await p.click('#bMap'); await A.openAll(p); await p.waitForTimeout(200);
  const before = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.tn.lv0')).fontSize));
  await p.locator('[data-fz="0"]').evaluate(el => { el.value = 160; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(400);
  const after = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.tn.lv0')).fontSize));
  ok(after > before * 1.4, `level-0 scale slider (${before} -> ${after})`);
  await p.locator('[data-fz="g"]').evaluate(el => { el.value = 120; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(300);
  // map tab (the panel is already open)
  await A.openAll(p); await p.waitForTimeout(200);
  await p.selectOption('[data-mff]', 'naskh'); await p.waitForTimeout(250);
  await p.click('[data-ls="straight"]'); await p.waitForTimeout(250); await p.click('[data-ld="dash"]'); await p.waitForTimeout(250); await p.click('[data-lw="c"]'); await p.waitForTimeout(250); await p.click('[data-cb]'); await p.waitForTimeout(300);
  t = await tree(); console.log('mst:', JSON.stringify(t.mst)); ok(t.mst && t.mst.ls === 'straight' && t.mst.ld === 'dash' && t.mst.lw === 'c' && t.mst.cb === 0 && t.mst.ff === 'naskh' && t.mst.fl[0] === 160 && t.mst.fg === 120, 'map style saved');
  const dash = await p.evaluate(() => document.querySelectorAll('#links path[stroke-dasharray]').length); ok(dash > 3, 'dashed branch lines drawn: ' + dash);
  await p.screenshot({ path: 'shots/sty-map.png' });
  // undo goes back step by step; close the sheet first
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.click('#scrim').catch(() => {}); await p.waitForTimeout(300);
  await p.click('#bUndo'); await p.waitForTimeout(300); t = await tree(); ok(t.mst && t.mst.cb == null, 'undo reverts the last style change');
  // reload keeps style
  await p.reload(); await p.waitForTimeout(2500);
  const kept = await p.evaluate(() => !!document.querySelector('.tn.sh-rect') && getComputedStyle(document.querySelector('#world')).getPropertyValue('--fz0').trim());
  ok(kept === '1.6', 'style survives reload (' + kept + ')');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
