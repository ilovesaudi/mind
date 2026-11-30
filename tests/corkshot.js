const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const p = await (await b.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let k = 0; const id = () => 'n' + (k++) + Math.random().toString(36).slice(2, 5);
    const mk = (t, kids, extra) => Object.assign({ id: id(), text: t, time: '', desc: '', children: (kids || []).map(x => mk(x)) }, extra || {});
    const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.template = 'cork';
    m.tree = { id: 'root', text: 'أفكار الأسبوع', time: '', desc: '', children: [mk('اجتماع الفريق', ['إعداد جدول الأعمال', 'دعوة الحضور'], { time: 'الأحد' }), mk('مراجعة الميزانية', ['الإيجار', 'التسويق', 'الرواتب']), mk('اتصل بالمورّد', [], { desc: 'اسأل عن موعد التسليم والسعر الجديد' }), mk('مقالة المدوّنة', ['العنوان', 'المسودة الأولى']), mk('تجديد الاشتراكات', ['الدومين', 'الاستضافة', 'الخط']), mk('شراء هدية', [], { time: 'الخميس' }), mk('فكرة مشروع جديد', ['تطبيق للمذاكرة', 'قناة تعليمية']), mk('حجز المواعيد', ['طبيب الأسنان'])] }; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2300); await p.screenshot({ path: 'shots/cork.png' }); console.log(errs.join('\n') || 'no errors'); await b.close();
})();
