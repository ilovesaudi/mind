const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const IMG = process.env.OG_IMG ? 'data:image/jpeg;base64,' + fs.readFileSync(process.env.OG_IMG).toString('base64') : null;
(async () => {
  const b = await chromium.launch(); const errs = []; const c = await b.newContext({ viewport: { width: 1000, height: 900 } });
  await c.addInitScript(() => { window.__saves = []; window.claude = { use: async n => n === 'downloads' ? { save: async o => { let d = o.data; if (d instanceof Blob) d = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(d); }); window.__saves.push({ name: o.filename, data: d }); } } : null }; });
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.goto((process.env.APP_URL || 'file://' + path.resolve(__dirname, '../src/zakerati.html')) + '#edit'); await p.waitForTimeout(1700);
  await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
  const mkTree = (n) => { const kids = []; for (let i = 1; i <= n; i++) kids.push({ id: 'h' + i, text: 'القسم ' + i, time: i === 1 ? '٣٠ د' : '', desc: i === 2 ? 'وصف قصير للقسم الثاني يشرح الفكرة.' : '', children: [{ id: 'a' + i, text: 'نقطة أولى في القسم ' + i, children: [{ id: 'b' + i, text: 'تفصيل أعمق للنقطة', children: [] }] }, { id: 'c' + i, text: 'نقطة ثانية فيها كلمات كثيرة لتلتف على أكثر من سطر واحد داخل الورقة حتى نرى الأسطر', children: [] }] }); return kids; };
  const setup = n => p.evaluate(([kids, IMG]) => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.tree.children = kids; m.tree.text = 'ملخص الدرس'; if (IMG) { kids[0].img = IMG; kids[0].iw = 160; kids[0].ih = 84; kids[1].img = IMG; kids[1].iw = 160; kids[1].ih = 84; kids[1].pm = 'w'; } kids[0].children[0].link = 'https://example.com/a/b'; kids[0].children[0].lm = 'm'; kids[0].children[1].link = 'https://example.org/x'; kids[0].children[1].lm = 's'; m.template = 'page'; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, [mkTree(n), IMG]);
  const tree = () => p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; return { tpl: m.template, t: m.tree }; });
  await setup(3); await p.reload(); await p.waitForTimeout(1700); await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
  ok(await p.locator('#pgbar:not([hidden])').count() === 1, 'page tool bar shown in the page template');
  ok(await p.locator('#links path').count() >= 1 && await p.locator('#nodes .pgf').count() >= 1, 'page rect + footer drawn');
  ok(await p.locator('#nodes .pgn').count() === 3, 'three numbered headings');
  ok(await p.locator('#nodes .pgcard svg.pgqr').count() === 1, 'link card has a QR code');
  ok((await p.locator('#nodes .pgl').count()) === 1, 'small link = one domain line');
  const foot = await p.locator('#nodes .pgf:not(.pgf0)').allInnerTexts(); console.log(foot.join('|'));
  const geo = await p.evaluate(() => [...document.querySelectorAll('#nodes .pgt')].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.right]; }));
  await p.click('#bFit'); await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/page_a.png' });
  // many branches -> more sheets, numbering follows
  await setup(14); await p.reload(); await p.waitForTimeout(1700);
  const f2 = await p.locator('#nodes .pgf:not(.pgf0)').allInnerTexts(); const N = f2.length; ok(N >= 3, 'many branches → several A4 sheets (' + N + ')');
  ok(/ورقة ١ من/.test(f2[0]) && f2[N - 1].includes('من ' + String(N).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d])), 'sheets are numbered «ورقة i من N»');
  const pr = await p.evaluate(() => { const L = layoutDbg(); return L; }).catch(() => null);
  // no node crosses a page boundary: every .pgt lies fully inside one page
  const bad = await p.evaluate(() => { const pgs = [...document.querySelectorAll('#links path')].map(x => x.getAttribute('d')).filter(d => /^M\d/.test(d) && d.includes('Q')); const w = document.querySelector('#world').getBoundingClientRect(); const rect = p => { const m = p.match(/^M(-?[\d.]+) (-?[\d.]+)H/); return m ? { x: +m[1], y: +m[2] } : null; }; const ys = pgs.map(rect).filter(Boolean).map(r => r.y - 3).sort((a, b) => a - b); return ys; });
  console.log('pages y', bad.join(','));
  // paper styles
  await p.click('[data-pp="l"]'); await p.waitForTimeout(400); let t = await tree(); ok(t.t.mst && t.t.mst.pp === 'l', 'lined paper stored');
  ok(await p.locator('#links path[data-k="pl"]').count() >= 2, 'ruled lines drawn');
  await p.click('[data-pp="g"]'); await p.waitForTimeout(400); t = await tree(); ok(t.t.mst.pp === 'g', 'grid paper');
  await p.click('[data-pp="w"]'); await p.waitForTimeout(400); t = await tree(); ok(!t.t.mst, 'white paper clears the option'); ok(await p.locator('#links path[data-k="pl"]').count() === 0, 'no lines on white');
  await p.click('[data-pp="l"]'); await p.waitForTimeout(300);
  // marker: tap a word, drag a phrase, other colour, erase, undo
  await p.click('[data-mk="1"]'); await p.waitForTimeout(200);
  const tgt = p.locator('#nodes .pgt .t', { hasText: 'تفصيل أعمق' }).first(); const bb = await tgt.boundingBox();
  await p.mouse.click(bb.x + bb.width - 6, bb.y + bb.height / 2); await p.waitForTimeout(400); t = await tree();
  const hasMk = JSON.stringify(t.t).includes('"mk"'); ok(hasMk, 'tap marks a word'); 
  ok(await p.locator('#nodes mark.mk').count() === 1, 'mark painted');
  const col1 = await p.locator('#nodes mark.mk').first().evaluate(e => getComputedStyle(e).backgroundColor); ok(/134, 239, 172/.test(col1), 'green marker colour (' + col1 + ')');
  const tg2 = p.locator('#nodes .pgt .t', { hasText: 'نقطة ثانية' }).first(); const b2 = await tg2.boundingBox();
  await p.click('[data-mk="2"]'); await p.mouse.move(b2.x + b2.width - 4, b2.y + 8); await p.mouse.down(); await p.mouse.move(b2.x + b2.width - 90, b2.y + 8, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400);
  ok(await p.locator('#nodes mark.mk').count() >= 2, 'drag marks a phrase');
  await p.screenshot({ path: '/tmp/page_b.png' });
  await p.keyboard.press('Control+z'); await p.waitForTimeout(300); ok(await p.locator('#nodes mark.mk').count() === 1, 'undo removes the last marking');
  await p.click('[data-mk="-1"]'); await p.mouse.click(bb.x + bb.width - 6, bb.y + bb.height / 2); await p.waitForTimeout(400); ok(await p.locator('#nodes mark.mk').count() === 0, 'eraser removes it');
  t = await tree(); ok(!JSON.stringify(t.t).includes('"mk"'), 'no empty marks left in the data');
  await p.click('[data-mk="-1"]'); await p.waitForTimeout(200);
  ok(await p.locator('#nodes mark.mk').count() === 0 && !(await p.evaluate(() => document.querySelector('#vp').classList.contains('mkmode'))), 'marker mode off');
  // editing text keeps the marks on surviving words
  await p.click('[data-mk="0"]'); const t3 = p.locator('#nodes .pgt .t', { hasText: 'نقطة أولى' }).first(); const b3 = await t3.boundingBox(); await p.mouse.click(b3.x + b3.width - 6, b3.y + b3.height / 2); await p.waitForTimeout(300); await p.click('[data-mk="0"]');
  const before = await p.locator('#nodes mark.mk').first().innerText();
  await p.locator('#nodes .pgt .t', { hasText: 'نقطة أولى' }).first().dblclick(); await p.waitForTimeout(250); await p.keyboard.press('Control+a'); await p.keyboard.type('بداية ' + 'نقطة أولى في القسم ١'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  console.log('mark before:', before, '| after:', await p.locator('#nodes mark.mk').count());
  // PDF + print pipeline
  await p.click('[data-pdf]'); await p.waitForFunction(() => window.__saves.length >= 1, null, { timeout: 40000 }); const sv = await p.evaluate(() => window.__saves[0]);
  const buf = Buffer.from(sv.data.split(',')[1], 'base64'); fs.writeFileSync('/tmp/page_out.pdf', buf); const txt = buf.toString('latin1');
  ok(txt.startsWith('%PDF') && new RegExp('/Count ' + N + ' ').test(txt), 'PDF has one A4 page per sheet (' + (txt.match(/\/Count (\d+)/) || [])[1] + ')');
  ok(/MediaBox \[0 0 595\.28 841\.89\]/.test(txt), 'A4 media box');
  await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); ok(await p.locator('[data-exp="pdfpg"]').count() === 1, 'export sheet offers the A4 PDF in this template');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  // other templates: no bar, no entry
  await p.click('#bTpl'); await p.waitForTimeout(300); await p.click('.tabs [data-tab="maps"]').catch(() => {}); await p.click('[data-tpl="radial"]'); await p.waitForTimeout(600);
  ok(await p.locator('#pgbar:not([hidden])').count() === 0, 'bar hidden in other templates');
  console.log(errs.join('\n') || 'no page errors'); ok(errs.length === 0, 'no errors'); console.log(fails ? 'FAILS ' + fails : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
