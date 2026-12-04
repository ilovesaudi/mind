const { chromium } = require('playwright');
const A = require('./_acc');
// cork board: notes size to their content, board shape: fit / landscape A4 / portrait A4 (set from the map style tab)
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let k = 0; const id = () => 'n' + (k++) + Math.random().toString(36).slice(2, 5);
    const mk = (t, kids, extra) => Object.assign({ id: id(), text: t, time: '', desc: '', children: (kids || []).map(x => mk(x)) }, extra || {});
    const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.template = 'cork';
    m.tree = { id: 'root', text: 'أفكار الأسبوع', time: '', desc: '', children: [mk('اجتماع', ['جدول']), mk('مراجعة الميزانية السنوية للمشروع', ['الإيجار', 'التسويق', 'الرواتب', 'الصيانة']), mk('اتصل', [], { desc: 'اسأل عن موعد التسليم والسعر الجديد والضمان' }), mk('مقالة المدوّنة', ['العنوان', 'المسودة']), mk('تجديد الاشتراكات', ['الدومين', 'الاستضافة', 'الخط']), mk('هدية'), mk('فكرة مشروع جديد', ['تطبيق', 'قناة']), mk('حجز المواعيد', ['طبيب الأسنان'])] }; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2300);
  const ws = await p.evaluate(() => [...document.querySelectorAll('#nodes .stk')].map(e => e.offsetWidth)); console.log('note widths', ws.join(','));
  ok(new Set(ws).size > 1, 'notes have different widths by content');
  const board = () => p.evaluate(() => { const e = document.querySelector('#nodes .corkbd'); return +(e.offsetWidth / e.offsetHeight).toFixed(2); });
  const r0 = await board(); console.log('auto ratio', r0);
  for (const [k, want] of [['l', 1.41], ['p', 0.71]]) {
    await p.click('#bSty'); await p.waitForTimeout(300); await p.click('#bMap'); await A.openAll(p); await p.click(`[data-po="${k}"]`); await p.waitForTimeout(700);
    const r = await board(); ok(Math.abs(r - want) < 0.03, `${k === 'l' ? 'landscape' : 'portrait'} board ratio ${r} ~ ${want}`);
    await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(300); await p.screenshot({ path: `shots/cork-${k}.png` });
  }
  ok(await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('zakerati.v2.local'))).includes('"po":"p"')), 'the choice is saved with the map');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
