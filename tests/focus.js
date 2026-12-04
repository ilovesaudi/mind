const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  for (const [label, opts] of [['desk', { viewport: { width: 1100, height: 800 } }], ['ipad', { ...devices['iPad (gen 7)'] }]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(label + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(label + ' ' + m.text()); });
    await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
    await p.setInputFiles('#fileIn', 'xm_test/deep.json'); await p.waitForTimeout(1200);
    const ids = () => p.evaluate(() => new Set([...document.querySelectorAll('#nodes [data-id]')].map(e => e.dataset.id)).size);
    const full = await ids();
    // select "الدروس" (level 2) and focus it
    await p.locator('.tn [data-title]').filter({ hasText: /^الدروس$/ }).first().click({ force: true }); await p.waitForTimeout(300);
    await p.click('#bTools'); await p.waitForTimeout(250); await p.click('[data-cmd="aFocus"]'); await p.waitForTimeout(800);
    const foc = await ids(); console.log(label, 'nodes full/focused:', full, foc);
    ok(foc > 0 && foc < full && foc <= 7, label + ': only the node and its branches are shown');
    ok(await p.evaluate(() => !document.querySelector('#fbar').hidden && document.querySelector('#fbT').textContent === 'الدروس'), label + ': focus bar shows the title');
    ok(await p.evaluate(() => { const r = document.querySelector('.tn.lv0'); return !!r && r.textContent.includes('الدروس'); }), label + ': the focused node is drawn as the centre');
    await p.screenshot({ path: `shots/focus-${label}.png` });
    // work inside: add a child to the focused node with the dock, and it survives leaving the focus
    await p.click('#bChild'); await p.waitForTimeout(500); await p.keyboard.type('بند جديد'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    const added = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree; let f = null; (function w(n) { if (n.text === 'الدروس') f = n; (n.children || []).forEach(w); })(t); return (f.children || []).map(c => c.text); });
    ok(added.includes('بند جديد'), label + ': a new branch is added inside the focus: ' + added.join('|'));
    // delete / sibling blocked on the focused root
    await p.locator('.tn.lv0').first().click({ force: true }); await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.querySelector('#bDel').disabled && document.querySelector('#bSib').disabled), label + ': the focused node can not be deleted or given a sibling');
    // go to the parent, then leave
    await p.click('#fbUp'); await p.waitForTimeout(700); const up = await ids(); ok(up > foc, label + ': "parent" widens the focus (' + up + ')');
    await p.click('#fbX'); await p.waitForTimeout(700); const back = await ids(); ok(back >= full, label + ': leaving shows the whole map again (' + back + ')');
    ok(await p.evaluate(() => document.querySelector('#fbar').hidden), label + ': bar hidden after leaving');
    await ctx.close();
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
