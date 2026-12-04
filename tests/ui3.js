const { chromium, devices } = require('playwright');
const A = require('./_acc');
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  for (const [label, opts] of [['phone', { ...devices['iPhone 13'] }], ['ipad', { ...devices['iPad (gen 7)'] }]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(label + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(label + ' ' + m.text()); });
    await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html')); await p.waitForTimeout(2300);
    await p.setInputFiles('#fileIn', 'xm_test/legacy-rich.xmind'); await p.waitForTimeout(2500);
    const tree = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); return l.maps[l.current].tree; });
    const W = await p.evaluate(() => innerWidth);
    // top bar fits the screen and nothing overlaps off the edge
    const off = await p.evaluate(() => [...document.querySelectorAll('.top > *')].filter(e => e.offsetParent && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).map(e => e.id || e.className));
    ok(off.length === 0, `${label}: top bar fits ${W}px (${off.join(',') || 'ok'})`);
    // tools menu from the top bar
    await p.locator('.tn [data-title]').filter({ hasText: /^الحجوزات$/ }).first().click({ force: true }); await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.querySelector('#bMore').offsetParent === null), label + ': dock no longer carries the "more" button');
    await p.click('#bTools'); await p.waitForTimeout(300);
    const items = await p.evaluate(() => [...document.querySelectorAll('#styBody [data-cmd]')].map(x => x.dataset.cmd)); console.log(label, 'tools:', items.join(','));
    ok(['aCopy', 'aCut', 'aPaste', 'aDup', 'aRel', 'aSum', 'aFocus', 'aMaps'].every(i => items.includes(i)), label + ': copy/cut/paste/duplicate/relation/summary/focus/maps are in the tools panel');
    const mr = await p.evaluate(() => { const r = document.querySelector('#shSty').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, l: r.left, r: r.right }; }); console.log(label, 'panel rect', JSON.stringify(mr), 'W', W); ok(mr.top >= 40 && mr.l >= -2 && mr.r <= W + 1, `${label}: tools panel inside the screen`);
    await p.screenshot({ path: `shots/ui3-${label}-tools.png` });
    await p.click('[data-cmd="aDup"]'); await p.waitForTimeout(400);
    ok((await tree()).children.filter(c => c.text === 'الحجوزات').length === 2, label + ': duplicate works from the new place');
    await p.click('#bUndo'); await p.waitForTimeout(300);
    // style panel tabs
    await p.locator('.tn [data-title]').filter({ hasText: /^الحجوزات$/ }).first().click({ force: true }); await p.waitForTimeout(300);
    await p.click('#bBrush'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => [...document.querySelectorAll('#styBody [data-stab]')].map(x => x.dataset.stab).join()) === 'text,deco', label + ': two tabs (text, decor)');
    await p.screenshot({ path: `shots/ui3-${label}-text.png` });
    await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300); await p.click('#bTools'); await p.waitForTimeout(300);
    await A.tool(p, 'date'); await p.fill('[data-ptitle]', 'الحجوزات والتذاكر'); await A.tool(p, 'desc'); await p.fill('[data-ptime]', '2-3'); await p.fill('[data-pdesc]', 'وصف قصير'); await A.tool(p, 'note'); await p.fill('[data-pnote]', 'ملاحظة من اللوحة'); await p.click('[data-nc="b"]'); await A.tool(p, 'link'); await p.fill('[data-plink]', 'https://example.com/x'); await p.waitForTimeout(400);
    await A.tool(p, 'img'); await p.click('[data-imgadd]'); await p.setInputFiles('#imgIn', 'xm_test/photo.png'); await p.waitForTimeout(1500);
    const n = (await tree()).children.find(c => c.text === 'الحجوزات والتذاكر'); console.log(label, 'content:', JSON.stringify({ t: n && n.text, time: n && n.time, desc: n && n.desc, note: n && n.note, nc: n && n.nc, link: n && n.link, img: n && !!n.img }));
    ok(n && n.time === '2-3' && n.desc === 'وصف قصير' && n.note === 'ملاحظة من اللوحة' && n.nc === 'b' && n.link === 'https://example.com/x' && n.img, label + ': content tab edits title/time/desc/note/colour/link/image');
    await p.screenshot({ path: `shots/ui3-${label}-content.png` });
    await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300); await p.click('#bSty'); await p.click('[data-stab="deco"]'); await A.openAll(p); await p.waitForTimeout(300); await p.click('[data-pi="star"]'); await p.waitForTimeout(300);
    ok(((await tree()).children.find(c => c.text === 'الحجوزات والتذاكر').icons || []).includes('star'), label + ': items tab toggles an icon');
    await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300); await p.click('#bMap'); await A.openAll(p); await p.waitForTimeout(300); ok(await p.locator('[data-fz="g"]').count() === 1 && await p.locator('[data-ls="elbow"]').count() === 1, label + ': map tab holds font scales and branch lines');
    // the dock content button opens the content tab
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    await p.locator('.tn [data-title]').filter({ hasText: /^الحجوزات والتذاكر$/ }).first().click({ force: true }); await p.waitForTimeout(300); await p.click('#bDet'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => document.querySelector('#shSty h2').textContent === 'الأدوات' && !!document.querySelector('[data-tool="note"]')), label + ': dock "content" opens the tools panel');
    await ctx.close();
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
