const { chromium } = require('playwright');
const A = require('./_acc');
// tasks view: tasks from every map, filters, grouping, status cycling in another map, due dates, jump to the node
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const url = 'file://' + require('path').resolve(__dirname, '../src/zakerati.html');
  const ctx = await b.newContext({ viewport: { width: 1100, height: 900 } });
  let p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(url + '#edit'); await p.waitForTimeout(2300);
  await p.setInputFiles('#fileIn', ['xm_test/tasks.json', 'xm_test/deep.json']); await p.waitForTimeout(2500); await p.evaluate(() => document.querySelector('#scrim').click()); await p.waitForTimeout(300);
  // add tasks + due dates to the deep map (not the open one) through storage
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const d = n => { const t = new Date(); t.setDate(t.getDate() + n); return t.toISOString().slice(0, 10); };
    const m = Object.values(l.maps).find(x => x.title === 'منصة التعلم'); let k = 0; (function w(n) { (n.children || []).forEach(c => { if (k < 3 && !(c.children || []).length) { c.icons = [['todo', 'doing', 'done'][k]]; if (k < 2) c.due = d(k === 0 ? -2 : 1); k++; } w(c); }); })(m.tree);
    l.current = Object.values(l.maps).find(x => x.title !== 'منصة التعلم').id; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.close(); p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(url); await p.waitForTimeout(2500);
  ok(await p.locator('#home').isVisible(), 'home is showing'); await p.click('[data-htasks]'); await p.waitForTimeout(500);
  ok(await p.locator('#tasksv').isVisible(), 'the tasks tile opens the tasks view');
  const rows0 = await p.locator('.tk-row').count(); console.log('open rows:', rows0, '|', (await p.locator('.tk-sum').innerText()).replace(/\s+/g, ' '));
  ok(rows0 >= 3, 'tasks from several maps are listed (open ones)');
  ok(await p.locator('.tk-due.late').count() >= 1, 'an overdue task is marked late');
  await p.screenshot({ path: 'shots/tasks.png' });
  await p.click('[data-tkf="done"]'); await p.waitForTimeout(300); const rowsDone = await p.locator('.tk-row.done').count(); ok(rowsDone >= 1, 'filter «تمت» shows finished tasks (' + rowsDone + ')');
  await p.click('[data-tkf="all"]'); await p.click('[data-tkg="flat"]'); await p.waitForTimeout(300); ok(await p.locator('.tk-gh').count() === 0, 'flat list has no map headers');
  await p.click('[data-tkg="map"]'); await p.waitForTimeout(200); ok(await p.locator('.tk-gh').count() >= 2, 'grouped by map has a header per map');
  // cycle a task that lives in the other (not open) map
  await p.click('[data-tkf="todo"]'); await p.waitForTimeout(200); const before = await p.locator('.tk-row').count();
  await p.locator('.tk-st').first().click(); await p.waitForTimeout(400); const after = await p.locator('.tk-row').count(); ok(after === before - 1, `tapping the circle moves a task to «قيد التنفيذ» (${before} -> ${after} in «لم تبدأ»)`);
  const saved = await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('zakerati.v2.local'))).includes('"doing"')); ok(saved, 'the change is saved');
  // jump to a task
  await p.click('[data-tkf="all"]'); await p.waitForTimeout(200); const name = (await p.locator('.tk-go b').first().innerText()).trim();
  await p.locator('.tk-go').first().click(); await p.waitForTimeout(1200);
  ok(!(await p.locator('#tasksv').isVisible()) && !(await p.locator('#home').isVisible()), 'tapping a task leaves the list and home'); 
  const sel = await p.evaluate(() => (document.querySelector('.part.sel') || {}).textContent || ''); ok(sel.includes(name), `the node «${name}» is selected in its map`);
  // due date from the node panel
  await p.click('#bTools'); await p.waitForTimeout(300); await A.tool(p, 'task'); await p.fill('[data-due]', '2026-12-25'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('zakerati.v2.local'))).includes('2026-12-25')), 'due date set from the node panel is saved');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
