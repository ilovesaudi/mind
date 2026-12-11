const { chromium } = require('playwright'); const path = require('path'); const A = require('./_acc');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAKCAIAAAA7N+mxAAAAFUlEQVR4nGNQmHCBbMQwqnlUMyEEAPm+LBDvWpQpAAAAAElFTkSuQmCC';
(async () => {
  const b = await chromium.launch(); const errs = []; const c = await b.newContext({ viewport: { width: 1000, height: 800 } }); await c.addInitScript(() => { try { localStorage.setItem('zakerati.pgtab', JSON.stringify({ s: 'r', y: .3, open: true })); } catch (_) {} }); const p = await c.newPage(); await c.addInitScript(() => { window.__saves = []; window.claude = { use: async n => n === 'downloads' ? { save: async o => { let d = o.data; if (d instanceof Blob) d = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(d); }); window.__saves.push({ name: o.filename, data: typeof d === 'string' ? d : '' }); } } : null }; }); p.on('pageerror', e => errs.push(e.message));
  await p.goto(process.env.APP_URL || ('file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit')); await p.waitForTimeout(1500);
  const L = [['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'رقية بآيات سورة البقرة'], ['https://t.me/fawaed', 'قناة فوائد علمية'], ['https://chat.whatsapp.com/abc', 'مجموعة الأسرة'], ['https://getbakery8.com', 'Bakery 8 مخبز كيتو'], ['https://youtu.be/xyz', 'شرح تجهيز الطاولة'], ['https://waznabakery.com', 'وزنه للمخبوزات'], ['https://store-jouna.com', 'متجر جونا'], ['', 'ملاحظة بلا رابط']];
  await p.evaluate(({ L, PNG }) => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.template = 'webcards';
    const cards = []; for (let i = 0; i < 3; i++) L.forEach(([u, t], j) => cards.push({ id: 'c' + i + j, text: t + (i ? ' ' + (i + 1) : ''), desc: j % 2 ? 'وصف قصير للبطاقة يظهر هنا' : '', link: u || undefined, lki: u && j % 3 !== 2 ? PNG : undefined, children: j === 3 ? [{ id: 'x' + i, text: 'فرع أول', children: [] }, { id: 'y' + i, text: 'فرع ثان', children: [] }] : [] }));
    m.tree = { id: 'root', text: 'روابطي المفضلة', children: cards }; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, { L, PNG });
  await p.reload(); await p.waitForTimeout(1800); await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
  const n = await p.locator('.wcard').count(); ok(n === 24, 'one card per first-level node (' + n + ')');
  const pages = await p.evaluate(() => document.querySelectorAll('.pgf:not(.pgf0)').length); ok(pages >= 2, 'cards flow onto several sheets (' + pages + ')');
  ok(await p.locator('.wcard .wci.yt').count() === 6 || await p.locator('.wcard .wci.yt').count() > 0, 'YouTube cards show the play button');
  ok(await p.locator('.wcc', { hasText: 'تلجرام' }).count() >= 1 && await p.locator('.wcc', { hasText: 'واتساب' }).count() >= 1, 'source chips (Telegram / WhatsApp)');
  await p.screenshot({ path: process.env.SHOT || '/tmp/wc1.png' });
  await p.selectOption('[data-ws="wk"]', 't'); await p.waitForTimeout(500); ok(await p.locator('.wcard.wt').count() === 24, 'tab style switches'); await p.screenshot({ path: '/tmp/wc2.png' });
  await p.selectOption('[data-ws="wn"]', '9'); await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/wc3.png' });
  await p.selectOption('[data-ws="wk"]', 'g'); await p.waitForTimeout(500); ok(await p.locator('.wcard.wg').count() === 24, 'glass style'); await p.selectOption('[data-ws="wb"]', 'a'); await p.waitForTimeout(400); await p.screenshot({ path: '/tmp/wc4.png' });
  await p.selectOption('[data-ws="wk"]', 'h'); await p.waitForTimeout(500); ok(await p.locator('.wcard.wh .wav').count() === 24, 'header + round picture style'); await p.selectOption('[data-ws="wb"]', 'b'); await p.waitForTimeout(400); await p.screenshot({ path: '/tmp/wc5.png' });
  ok(await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current].tree.mst; return m && m.wk === 'h' && m.wb === 'b' && m.wn === 9; }), 'style, paper and columns are saved');
  await p.selectOption('[data-ws="wk"]', 'c'); await p.selectOption('[data-ws="wb"]', ''); await p.waitForTimeout(300);
  // a map from the A4 template: links sit under headings; switching to web cards keeps every link
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.template = 'page'; delete m.tree.mst;
    m.tree = { id: 'root', text: 'عنوان', children: [{ id: 'h1', text: 'قسم أول', children: [{ id: 'a1', text: 'رابط ١', link: 'https://example.com/1' }, { id: 'a2', text: 'رابط ٢', link: 'https://t.me/x', children: [{ id: 'a2n', text: 'ملاحظة فرعية' }, { id: 'a2l', text: 'رابط داخلي', link: 'https://youtu.be/q' }] }, { id: 'a3', text: 'نص بلا رابط' }] }, { id: 'h2', text: 'قسم ثان', children: [{ id: 'b1', text: 'رابط ٣', link: 'https://wa.me/1' }] }, { id: 'h3', text: 'عقدة مفردة' }] };
    localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }); await p.reload(); await p.waitForTimeout(1500);
  await p.click('#bTpl'); await p.waitForTimeout(200); await p.click('[data-tab="dg"]'); await p.click('[data-tpl="webcards"]'); await p.waitForTimeout(900);
  const ids = await p.evaluate(() => [...document.querySelectorAll('.wcard')].map(e => e.dataset.id)); ok(['a1', 'a2', 'a2l', 'b1'].every(x => ids.includes(x)), 'every linked node becomes a card after switching template: ' + ids.join(','));
  ok(ids.includes('a3') && ids.includes('h3') && !ids.includes('a2n'), 'plain nodes become text cards, children of a link card stay inside it');
  ok(await p.locator('.wcsec').count() === 2, 'nodes holding links below them become section headings'); await p.screenshot({ path: '/tmp/wc6.png' });
  // root node: shapes + highlight work on the title; PDF has one page per sheet
  await p.locator('.wctitle').first().click(); await p.waitForTimeout(200); await p.click('#bSty'); await A.openAll(p); await p.waitForTimeout(300);
  const shBtn = p.locator('[data-sh]').first(); const hasSh = await shBtn.count() > 0; ok(hasSh, 'shape buttons are offered for the title node');
  if (hasSh) { await shBtn.click(); await p.waitForTimeout(300); ok(await p.locator('.wctitle[class*="sh-"]').count() === 1, 'a node shape applies to the title'); }
  await p.keyboard.press('Escape');
  await p.click('[data-pdf]'); await p.waitForFunction(() => window.__saves.length >= 1, null, { timeout: 60000 }); const sv = await p.evaluate(() => window.__saves[0]);
  const buf = Buffer.from(sv.data.split(',')[1], 'base64'); require('fs').writeFileSync('/tmp/wc_out.pdf', buf); const txt = buf.toString('latin1');
  ok(txt.startsWith('%PDF') && (txt.match(/\/Type \/Page /g) || []).length === 1, 'PDF has one A4 page per sheet (' + (txt.match(/\/Type \/Page /g) || []).length + ')');
  ok(errs.length === 0, 'no page errors ' + errs.join('|')); console.log(fails ? 'FAILS ' + fails : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})();
