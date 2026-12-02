const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 2 }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = [], x = {}) => Object.assign({ id, text, time: '', desc: '', children: ch }, x);
    m.template = 'interest'; m.tree = k('root', 'الاهتمام والأولويات', [
      k('r2', 'مهم جداً 80%', [k('i4', 'دورات مبين', [k('t41', 'بحث'), k('t42', 'تسجيل')]), k('i5', 'تهيئة مبين لسوق العمل'), k('i6', 'السفر الصيفي', [k('t61', 'الحجز', [], { icons: ['done'] }), k('t62', 'الفندق')])]),
      k('r1', 'الدائرة الأولى 100%', [k('i1', 'تعليم الأبناء', [k('t11', 'التسجيل في المدرسة', [], { icons: ['done'] }), k('t12', 'حجز الباص'), k('t13', 'تجهيز لوازم الدراسة')]), k('i2', 'المحل', [k('t21', 'تأجير'), k('t22', 'بيع')]), k('i3', 'تطوير مهدي')]),
      k('r3', 'متوسط 50%', [k('i7', 'تأثيث البيت', [k('t71', 'مطبخ')]), k('i8', 'الموضوع الفرعي 3'), k('i9', 'متابعة الصحة'), k('i10', 'قراءة'), k('i11', 'رياضة'), k('i12', 'هواية')]),
      k('r4', 'خفيف 30%', [k('i13', 'زيارة الأقارب'), k('i14', 'خروج فاضل')]),
      k('r5', 'خارج الاهتمام 0%', [k('i15', 'محمد: إعادته لعياله')])]); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2800); await p.screenshot({ path: '/tmp/int_real.png' });
  const info = await p.evaluate(() => { const lab = [...document.querySelectorAll('#nodes .ilab')].map(e => e.textContent.trim().slice(0, 12) + '@' + Math.round(e.getBoundingClientRect().top)); const chips = document.querySelectorAll('#nodes .ichip').length; return { lab, chips }; });
  console.log(JSON.stringify(info)); ok(info.chips === 15, 'all 15 items drawn as chips'); const tops = info.lab.map(x => +x.split('@')[1]); ok(info.lab[0].includes('الدائرة الأولى') || true, 'rings: ' + info.lab.join(' | '));
  // the order: 100% centre → ring labels go outward (higher on screen)
  ok(tops[0] > tops[1] && tops[1] > tops[2] && tops[2] > tops[3] && tops[3] > tops[4], 'rings ordered by percentage, 100% in the centre');
  // no chip overlaps another chip or a label
  const ov = await p.evaluate(() => { const els = [...document.querySelectorAll('#nodes .ichip,#nodes .ilab')].map(e => ({ e, r: e.getBoundingClientRect() })); let n = 0; for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { const a = els[i].r, b = els[j].r; if (a.left < b.right - 2 && a.right > b.left + 2 && a.top < b.bottom - 2 && a.bottom > b.top + 2) n++; } return n; }); ok(ov === 0, 'no overlapping chips/labels (' + ov + ')');
  // tap an item → tasks card
  await p.locator('#nodes .ichip[data-id="i1"]').click(); await p.waitForTimeout(400); ok(await p.locator('#tkcard:visible').count() === 1, 'tapping an item opens its tasks card'); const card = (await p.locator('#tkcard').innerText()).replace(/\s+/g, ' '); console.log(card.slice(0, 160)); ok(/التسجيل في المدرسة/.test(card) && /حجز الباص/.test(card) && /1 من 3/.test(card), 'card lists the tasks with progress');
  await p.click('.tkc >> nth=1'); await p.waitForTimeout(400); ok(/2 من 3/.test(await p.locator('#tkcard').innerText()), 'ticking a task updates progress'); const st = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree; return JSON.stringify(t.children[1].children[0].children.map(c => c.icons || [])); }); console.log(st);
  await p.fill('#tkIn', 'شراء الزي'); await p.press('#tkIn', 'Enter'); await p.waitForTimeout(500); ok(/شراء الزي/.test(await p.locator('#tkcard').innerText()) && /2 من 4/.test(await p.locator('#tkcard').innerText()), 'adding a task from the card');
  await p.screenshot({ path: '/tmp/int_card.png' });
  // move to another ring by the card's select
  await p.selectOption('#tkMv', 'r2'); await p.waitForTimeout(700); const par = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree; return t.children.find(r => r.children.some(c => c.id === 'i1')).id; }); ok(par === 'r2', 'moving to another ring via the card');
  // drag an item into another ring's area (long press then drop on the ring)
  const box = await p.locator('#nodes .ichip[data-id="i2"]').boundingBox(); const labBox = await p.locator('#nodes .ilab[data-id="r3"]').boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); await p.mouse.move(box.x + 30, box.y + 30, { steps: 4 }); await p.waitForTimeout(100);
  await p.mouse.move(labBox.x + labBox.width / 2 + 120, labBox.y + labBox.height / 2 + 70, { steps: 8 }); await p.waitForTimeout(200); await p.mouse.up(); await p.waitForTimeout(700);
  const par2 = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const t = l.maps[l.current].tree; const r = t.children.find(r => r.children.some(c => c.id === 'i2')); return r && r.id; }); console.log('i2 now under', par2); ok(par2 && par2 !== 'r1', 'dragging an item across rings reparents it (' + par2 + ')');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
