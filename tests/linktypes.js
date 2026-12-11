const { chromium } = require('playwright'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAKCAIAAAA7N+mxAAAAFUlEQVR4nGNQmHCBbMQwqnlUMyEEAPm+LBDvWpQpAAAAAElFTkSuQmCC';
(async () => {
  const b = await chromium.launch(); const errs = []; const c = await b.newContext({ viewport: { width: 1000, height: 800 } }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(process.env.APP_URL || ('file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit')); await p.waitForTimeout(2200);
  await p.evaluate(PNG => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.template = 'radial';
    m.tree = { id: 'root', text: 'روابط', children: [{ id: 'v1', text: 'فيديو', link: 'https://youtu.be/abc123XYZ_-', lt: 'v', lm: 'l', lki: PNG, lka: 'قناة تجريبية', lkt: 'عنوان الفيديو' }, { id: 'w1', text: 'موقع', link: 'https://example.com/a', lt: 'w', lm: 'm', lki: PNG }, { id: 'p1', text: 'عادي', link: 'https://example.com/b' }, { id: 'e1', text: 'جديد' }] };
    localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, PNG);
  await p.reload(); await p.waitForTimeout(2200); await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
  const rec = id => p.evaluate(id => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); let r = null; (function w(n) { if (n.id === id) r = n; (n.children || []).forEach(w); })(l.maps[l.current].tree); return r; }, id);
  const vis = sel => p.locator(sel).first().isVisible().catch(() => false);
  const open = async txt => { await p.locator('#nodes .tn', { hasText: txt }).first().locator('.t').first().click(); await p.waitForTimeout(250); if (!(await vis('[data-plink]'))) { await p.click('#bDet').catch(() => {}); await p.waitForTimeout(350); } if (!(await vis('[data-plink]'))) await p.click('[data-tool="link"]').catch(() => {}); await p.waitForTimeout(300); };
  // the three kinds
  ok(await p.locator('.tn .lci.yt[data-badge="vplay"]').count() === 1 && await p.locator('.tn .lci.yt .nimg').count() === 1, 'a video node has a play badge on its picture');
  ok(await p.locator('.tn .lcf').count() === 2, 'video + site cards have a footer; the plain link has none');
  await open('فيديو');
  ok(await p.locator('[data-lkt]').count() === 3 && await p.locator('[data-lkt="v"].on').count() === 1, 'video: three types offered, video selected');
  ok(await p.locator('[data-vc]').count() === 2 && await p.locator('[data-vh]').count() === 3 && await p.locator('[data-wdn]').count() === 0, 'video options: click behaviour + what shows; no site-card rows');
  // in-app player: first tap on the picture selects (already selected here), the next plays
  await p.click('#xSty'); await p.waitForTimeout(600); await p.locator('.tn .lci.yt').first().click(); await p.waitForTimeout(400);
  const src = await p.locator('#vpl iframe').getAttribute('src').catch(() => null);
  ok(!!src && src.startsWith('https://www.youtube-nocookie.com/embed/abc123XYZ_-'), 'tapping the picture opens the embedded player');
  await p.keyboard.press('Escape'); await p.waitForTimeout(250); ok(await p.locator('#vpl').count() === 0, 'Escape closes the player');
  // external
  await open('فيديو'); await p.click('[data-vc="e"]'); await p.waitForTimeout(250); ok((await rec('v1')).vc === 'e', 'open-outside choice stored');
  await p.click('#xSty'); await p.waitForTimeout(600);
  const pop = c.waitForEvent('page', { timeout: 3000 }).catch(() => null); await p.locator('.tn .lci.yt').first().click(); const np = await pop; ok(!!np && await p.locator('#vpl').count() === 0, 'with «فتح خارجي» the picture opens a new tab and no player'); if (np) await np.close().catch(() => {});
  await open('فيديو'); await p.click('[data-vc=""]'); await p.waitForTimeout(200);
  // what shows
  await p.click('[data-vh="b"]'); await p.waitForTimeout(300); ok((await rec('v1')).vh === 'b' && await p.locator('.tn .lcf').count() === 1, 'buttons can be hidden');
  await p.click('[data-vh="b"]'); await p.waitForTimeout(300); ok((await rec('v1')).vh === undefined, 'and shown again');
  // switch kinds
  await p.click('[data-lkt="w"]'); await p.waitForTimeout(300); ok((await rec('v1')).lt === 'w' && await p.locator('.tn .lci.yt').count() === 0 && await p.locator('[data-wdn]').count() === 4, 'switching to a site card drops the play badge and offers the site-card rows');
  await p.click('[data-lkt="p"]'); await p.waitForTimeout(300); const v1 = await rec('v1'); ok(v1.lm === undefined && v1.lka === 'قناة تجريبية', 'plain keeps the fetched data but shows no card');
  await p.click('[data-lkt="v"]'); await p.waitForTimeout(300); ok((await rec('v1')).lt === 'v', 'back to video');
  // paste of a YouTube link on a node without a link picks «video»
  await open('جديد'); await p.fill('[data-plink]', 'https://youtu.be/zzz111'); await p.dispatchEvent('[data-plink]', 'change'); await p.waitForTimeout(400);
  const e1 = await rec('e1'); ok(e1.lt === 'v' && e1.lm === 'm', 'a pasted YouTube link becomes a video automatically');
  // plain link is not touched
  ok((await rec('p1')).lm === undefined, 'a plain link stays plain');
  // pictures always fit their frame
  const fit = await p.evaluate(() => [...document.querySelectorAll('.tn .nimg')].every(i => { const f = i.closest('.tn').getBoundingClientRect(), r = i.getBoundingClientRect(); return r.left >= f.left - 1 && r.right <= f.right + 1 && r.top >= f.top - 1 && r.bottom <= f.bottom + 1; }));
  ok(fit, 'link pictures stay inside their node');
  ok(errs.length === 0, 'no page errors ' + errs.join('|')); console.log(fails ? 'FAILS ' + fails : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})();
