const { chromium } = require('playwright'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const errs = []; const c = await b.newContext({ viewport: { width: 1000, height: 800 } }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(process.env.APP_URL || ('file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit')); await p.waitForTimeout(2500);
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.template = 'page';
    m.tree = { id: 'root', text: 'دفتر', children: [{ id: 'h', text: 'عنوان', children: [{ id: 'a', text: 'سطر أول', children: [] }, { id: 'b', text: 'سطر ثان', children: [] }, { id: 'c', text: 'سطر ثالث', children: [] }] }] };
    localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2200); await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
  const mst = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps[l.current].tree.mst || {}; });
  const node = id => p.evaluate(id => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); let r = null; (function w(n) { if (n.id === id) r = n; (n.children || []).forEach(w); })(l.maps[l.current].tree); return r; }, id);
  // the drawer
  ok(await p.locator('#pgTab:not([hidden])').count() === 1 && !(await p.locator('#pgbar.open').count()), 'the page tools are a tab on the edge, shut by default');
  await p.click('#pgTab'); await p.waitForTimeout(400); ok(await p.locator('#pgbar.open').count() === 1 && await p.locator('[data-pp="y"]').first().isVisible(), 'a touch on the tab opens the drawer');
  // yellow paper
  await p.click('[data-pp="y"]'); await p.waitForTimeout(500); ok((await mst()).pp === 'y', 'yellow paper stored');
  ok(await p.evaluate(() => /fdf3a6/i.test(document.querySelector('#lines, svg') ? document.documentElement.innerHTML : '')), 'the sheet is filled yellow');
  // line start, whole page
  const dots = () => p.locator('#nodes .pgb:not(.pgls)').count();
  ok(await dots() === 3, 'default: a dot before each line (3)');
  await p.selectOption('[data-ws="lb"]', 'n'); await p.waitForTimeout(500); ok(await dots() === 0 && await p.locator('#nodes .pgls').count() === 0 && (await mst()).lb === 'n', 'no start: lines begin at the margin');
  await p.selectOption('[data-ws="lb"]', 'd'); await p.waitForTimeout(500); ok(await p.locator('#nodes .pgls').count() === 3 && (await p.locator('#nodes .pgls').first().innerText()).trim() === '–', 'dash');
  await p.selectOption('[data-ws="lb"]', 'k'); await p.waitForTimeout(500); const nums = (await p.locator('#nodes .pgls').allInnerTexts()).map(x => x.trim()); ok(nums.length === 3 && nums[0] !== nums[1], 'numbers count the lines ' + nums.join(' '));
  await p.selectOption('[data-ws="lb"]', 'c'); await p.waitForTimeout(500); ok(await p.locator('#nodes .pgb.ck [data-ico]').count() === 3, 'task boxes');
  await p.locator('#nodes .pgb.ck [data-ico]').first().click(); await p.waitForTimeout(400); const ic = (await node('a')).icons || []; ok(ic.includes('done'), 'tapping the box ticks the task'); await p.locator('#nodes .pgb.ck [data-ico]').first().click(); await p.waitForTimeout(300); ok(((await node('a')).icons || []).includes('todo'), 'and again un-ticks it');
  await p.selectOption('[data-ws="lb"]', ''); await p.waitForTimeout(500); ok((await mst()).lb === undefined && await dots() === 3, 'back to dots');
  // one node on its own
  await p.locator('#nodes .pgt', { hasText: 'سطر ثان' }).first().click(); await p.waitForTimeout(200); await p.click('#pgTab'); await p.waitForTimeout(300);
  await p.click('#bDet').catch(() => {}); await p.waitForTimeout(350);
  ok(await p.locator('[data-tool="lb"]:not([disabled])').count() === 1, 'a «بداية السطر» tool exists for a line on the page');
  await p.click('[data-tool="lb"]'); await p.waitForTimeout(250); await p.click('[data-lbn="s"]'); await p.waitForTimeout(400); ok((await node('b')).lb === 's' && await p.locator('#nodes .pgls').count() === 1, 'one line gets a star, the others keep the dot');
  // moving the tab to the other edge
  await p.click('#xSty').catch(() => {}); await p.waitForTimeout(500);
  const tb = await p.locator('#pgTab').boundingBox(); await p.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2); await p.mouse.down(); await p.mouse.move(300, tb.y + 80, { steps: 6 }); await p.mouse.move(60, tb.y + 80, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400);
  const side = await p.evaluate(() => JSON.parse(localStorage.getItem('zakerati.pgtab') || '{}').s); ok(side === 'l' && await p.locator('#pgTab.l').count() === 1, 'dragging the tab moves it to the left edge');
  // other templates have no such tab
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); l.maps[l.current].template = 'radial'; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2200); ok(await p.locator('#pgTab:not([hidden])').count() === 0, 'no page tab on an ordinary map');
  ok(errs.length === 0, 'no page errors ' + errs.join('|')); console.log(fails ? 'FAILS ' + fails : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})();
