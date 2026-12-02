// FAQ template: cards that open/close, sections as tabs, flat mode without sections
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const url = 'file://' + path.resolve(__dirname, '../site/index.html') + '#edit'; let bad = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) bad++; };
  const c = await b.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const seed = async (secs) => { await p.goto(url); await p.waitForTimeout(2000); await p.evaluate(secs => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = [], x = {}) => Object.assign({ id, text, time: '', desc: '', children: ch }, x);
    const q = (i, t, a) => k('q' + i, t, a.map((x, j) => k('a' + i + '_' + j, x)));
    m.template = 'radial'; m.title = 'الأسئلة الشائعة';
    m.tree = secs ? k('root', 'الأسئلة الشائعة', [k('s1', 'عام', [q(1, 'كيف يمكن تغيير المشرف؟', ['من صفحة الإعدادات.', 'ثم اختر المشرف الجديد.']), q(2, 'هل يمكن الإيداع للمؤسسات الفردية؟', ['نعم، اختيارياً.'])]), k('s2', 'الإيداع', [q(3, 'كيف أستفسر عن حالة الإيداع؟', ['من خدمة الاستعلام.'])])])
      : k('root', 'الأسئلة الشائعة', [q(1, 'كيف يمكن تغيير المشرف؟', ['من صفحة الإعدادات.', 'ثم اختر المشرف الجديد.']), q(2, 'هل يمكن الإيداع للمؤسسات الفردية؟', ['نعم، اختيارياً.']), q(3, 'ما الفرق بين المنصة والبرنامج؟', ['المنصة خدمة إلكترونية.'])]);
    localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, secs); await p.reload(); await p.waitForTimeout(2300); };
  const pick = async () => { await p.click('#bTpl'); await p.click('[data-tab="dg"]'); await p.click('[data-tpl="faq"]'); await p.waitForTimeout(900); };
  // flat
  await seed(false); await pick();
  ok(await p.locator('.faqc').count() === 3, '3 question cards'); ok(await p.locator('.faqc.open').count() === 0, 'all start closed'); ok(await p.locator('.faqtab').count() === 0, 'no tabs without sections');
  await p.click('.faqc >> nth=0 >> .faqt'); await p.waitForTimeout(500); ok(await p.locator('.faqc.open').count() === 1 && /الإعدادات/.test(await p.locator('.faqc.open .faqa').textContent()), 'tap + opens the answer');
  await p.screenshot({ path: '/tmp/faq_real_flat.png' });
  await p.click('.faqc.open .faqt'); await p.waitForTimeout(400); ok(await p.locator('.faqc.open').count() === 0, 'tap − closes it');
  // double tap on a question edits it
  await p.locator('.faqc .t >> nth=1').dblclick(); await p.waitForTimeout(500); ok(await p.locator('.t.editing').count() === 1, 'double tap edits the question'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  // sections
  await seed(true); await pick();
  ok(await p.locator('.faqtab').count() === 3, 'tabs: all + 2 sections'); ok(await p.locator('.faqc').count() === 3, 'all view shows every question'); ok(await p.locator('.faqsec').count() === 2, 'section headings in the all view');
  await p.click('.faqtab >> nth=2'); await p.waitForTimeout(500); ok(await p.locator('.faqc').count() === 1 && await p.locator('.faqtab.on').count() === 1, 'tab filters to one section');
  await p.click('.faqtab >> nth=0'); await p.waitForTimeout(500); ok(await p.locator('.faqc').count() === 3, 'all tab restores');
  await p.click('.faqtab >> nth=1'); await p.waitForTimeout(300); await p.click('.faqc >> nth=0 >> .faqt'); await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/faq_real_tabs.png' });
  // fold-all button closes, expand opens
  await p.click('#bFold'); await p.waitForTimeout(500); const opened = await p.locator('.faqc.open').count(); await p.click('#bFold'); await p.waitForTimeout(500); ok(opened >= 2 && await p.locator('.faqc.open').count() === 0, 'expand all / fold all');
  ok(!errs.length, 'no page errors ' + errs.join('|'));
  await b.close(); console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
