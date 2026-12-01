const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 1000, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const k = (id, text) => ({ id, text, time: '', desc: '', children: [{ id: id + 'a', text: 'فرع', time: '', desc: '', children: [] }] }); l.maps = {};
    ['أولى', 'ثانية', 'ثالثة'].forEach((t, i) => { l.maps['m' + i] = { id: 'm' + i, title: t, template: 'radial', palette: 'default', tree: k('root', t), folder: '', tags: [], nc: '', updatedAt: Date.now() - i * 1000, ct: Date.now() - i * 1000, dirty: false, synced: false }; }); l.current = 'm0'; delete l.trash; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2500); await p.click('#bBrand'); await p.waitForTimeout(500); await p.click('[data-lv="grid"]'); await p.waitForTimeout(300);
  const count = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return [Object.keys(l.maps).length, (l.trash || []).length]; });
  // delete from the organiser (two steps)
  await p.click('.nbk[data-open="m2"] .nbo'); await p.waitForTimeout(400); await p.click('#orgDel'); await p.waitForTimeout(200); ok(/اضغط مرة أخرى/.test(await p.locator('#orgDel').innerText()), 'first press asks for confirmation'); ok((await count()).join() === '3,0', 'nothing deleted yet');
  await p.click('#orgDel'); await p.waitForTimeout(600); ok((await count()).join() === '2,1', 'second press moves it to the trash (maps, trash) = ' + (await count()).join());
  ok(await p.locator('.nbk[data-open="m2"]').count() === 0, 'card is gone from the library');
  // list view delete also goes to the trash
  await p.click('[data-lv="list"]'); await p.waitForTimeout(300); await p.click('.mrow [data-del="m1"]'); await p.waitForTimeout(200); await p.click('.mrow [data-del="m1"]'); await p.waitForTimeout(500); ok((await count()).join() === '1,2', 'list-view delete also keeps a copy (' + (await count()).join() + ')');
  // trash view + restore
  await p.click('#libTrash'); await p.waitForTimeout(300); ok(await p.locator('[data-trres]').count() === 2, 'trash lists 2'); console.log((await p.locator('#libBody').innerText()).replace(/\s+/g, ' ').slice(0, 220));
  await p.click('[data-trres="m2"]'); await p.waitForTimeout(500); ok((await count()).join() === '2,1', 'restore brings it back'); ok(await p.locator('[data-trres]').count() === 1, 'trash shows the remaining one');
  const rt = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps.m2; return [m.title, m.dirty, m.tree.children.length]; }); ok(rt[0] === 'ثالثة' && rt[2] === 1, 'restored map has its content: ' + rt);
  await p.click('#trBack'); await p.waitForTimeout(300); ok(await p.locator('#libTrash').count() === 1, 'back to the library, trash button shows');
  await p.reload(); await p.waitForTimeout(2500); ok((await count()).join() === '2,1', 'trash survives reload');
  // home footer button + empty trash
  await p.evaluate(() => document.querySelector('#bClose') && document.querySelector('#bClose').click()); await p.waitForTimeout(800);
  await p.reload(); await p.waitForTimeout(2800);
  const hb = await p.locator('[data-htrash]').count(); console.log('home trash button:', hb); ok(hb === 1, 'home footer has the trash button');
  if (hb) { await p.click('[data-htrash]'); await p.waitForTimeout(500); ok(await p.locator('#trEmpty').count() === 1, 'opens the trash'); await p.click('#trEmpty'); await p.waitForTimeout(400); ok((await count()).join() === '2,0', 'empty trash'); }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
