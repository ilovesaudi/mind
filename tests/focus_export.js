// focus mode: picture of the focused node only + calendar focus shows the page itself
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const pngSize = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1180, height: 820 }, acceptDownloads: true }); const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { const o = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__dl = this.download; return o.call(this); }; });
  await p.goto('file://' + path.resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(1800);
  const seed = tpl => p.evaluate(tpl => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, time, ch = []) => ({ id, text, time: time || '', desc: '', children: ch }); m.template = tpl;
    m.tree = k('root', 'مشروع', '', [k('a', 'يناير', '', [k('a1', 'اجتماع', '3'), k('a2', 'تسليم', '9'), k('a3', 'مراجعة', '15')]), k('b', 'فبراير', '', [k('b1', 'إطلاق', '2'), k('b2', 'تدريب', '8')]), k('c', 'مارس', '', [k('c1', 'تقرير', '5')])]); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, tpl);
  // --- calendar focus
  await seed('calendar'); await p.reload(); await p.waitForTimeout(2200);
  const full = await p.evaluate(() => document.querySelectorAll('#nodes .chead').length); ok(full === 3, 'whole calendar: 3 pages');
  await p.locator('#nodes .chead').first().click({ force: true }); await p.waitForTimeout(300); await p.click('#bTools'); await p.waitForTimeout(250); await p.click('[data-cmd="aFocus"]'); await p.waitForTimeout(900);
  const heads = await p.evaluate(() => [...document.querySelectorAll('#nodes .chead')].map(e => e.textContent.trim())), evs = await p.evaluate(() => [...document.querySelectorAll('#nodes .cev')].map(e => e.textContent.trim()));
  ok(heads.length === 1 && /يناير|فبراير|مارس/.test(heads[0]), 'focus keeps the page itself as one calendar page: ' + heads.join('|'));
  ok(evs.length >= 1 && evs.length === (await p.evaluate(() => document.querySelectorAll('#nodes .cev').length)), 'its dated entries are still listed: ' + evs.length);
  // --- picture of the focused node only
  await p.screenshot({ path: '/tmp/fe_cal.png' });
  const dl1 = p.waitForEvent('download'); await p.click('#fbImg'); const d1 = await dl1; const f1 = '/tmp/fe_focus.png'; await d1.saveAs(f1); const s1 = pngSize(f1);
  const nm1 = await p.evaluate(() => window.__dl); ok(/يناير|فبراير|مارس/.test(nm1) && /مشروع|خريطة/.test(nm1), 'file name carries the map and node names: ' + nm1);
  await p.click('#fbX'); await p.waitForTimeout(700); await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(400); const dl2 = p.waitForEvent('download'); await p.click('[data-exp="png"]'); const d2 = await dl2; const f2 = '/tmp/fe_full.png'; await d2.saveAs(f2); const s2 = pngSize(f2);
  console.log('focus png', s1, 'full png', s2); ok(s1[0] < s2[0] || s1[1] < s2[1], 'the focused picture is smaller than the whole map picture');
  // --- radial map: sheet hint while focused
  await seed('radial'); await p.reload(); await p.waitForTimeout(2200);
  await p.locator('#nodes .tn.lv1').first().click({ force: true }); await p.waitForTimeout(300); await p.click('#bTools'); await p.waitForTimeout(250); await p.click('[data-cmd="aFocus"]'); await p.waitForTimeout(900);
  ok(await p.locator('#fbImg').isVisible(), 'focus bar has the picture button');
  await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(400); ok(/وضع التركيز/.test(await p.locator('#expBody').innerText()), 'export sheet says it exports only the focused node');
  const dl3 = p.waitForEvent('download'); await p.click('[data-exp="md"]'); const d3 = await dl3; const f3 = '/tmp/fe_focus.md'; await d3.saveAs(f3); const md = fs.readFileSync(f3, 'utf8'); ok(/يناير/.test(md) && !/فبراير/.test(md), 'markdown holds only the focused node');
  ok(errs.length === 0, 'no page errors ' + errs.join('|')); console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})();
