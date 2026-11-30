const { chromium } = require('playwright');
// eight more templates: swimlane, 5 whys, treemap, iceberg, storyboard, weekly, timeline to scale, progress path
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const p = await (await b.newContext({ viewport: { width: 1300, height: 900 } })).newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  const DATA = {
    swim: { t: 'إطلاق المنتج', k: [['التسويق', ['تحديد الجمهور', 'كتابة الإعلان', 'نشر الحملة']], ['التطوير', ['بناء النسخة', 'الاختبار']], ['الدعم', ['تجهيز الأدلة', 'تدريب الفريق', 'استقبال الأسئلة', 'تقييم']]] },
    whys: { t: 'المبيعات انخفضت', k: [['الزبائن قلّوا', [['الإعلانات أقل', [['الميزانية خُفّضت', [['لم نقدّم التقرير في وقته']]]]], ['المنافس أرخص', []]]], ['الاحتفاظ ضعيف', [['الدعم بطيء', []]]]] },
    treemap: { t: 'مصروفاتي', k: [['السكن', ['إيجار', 'كهرباء', 'ماء', 'إنترنت', 'صيانة', 'تأمين']], ['الطعام', ['بقالة', 'مطاعم']], ['التنقل', ['وقود', 'صيانة السيارة', 'مواقف']], ['الترفيه', ['سفر']], ['التعليم', ['دورات', 'كتب', 'اشتراكات']], ['صحة', []]] },
    iceberg: { t: 'مشروعي', k: [['ما يراه الناس', ['المنتج', 'الإعلان']], ['ما يعمل خلفه', ['التسعير', 'التشغيل', 'الجودة']], ['الأعمق', ['العلاقات', 'القيم', 'الثقة']]] },
    story: { t: 'قصة الإعلان', k: [['المشهد الأول', ['رجل يبحث']], ['المشهد الثاني', ['يجد الحل']], ['المشهد الثالث', ['يشارك الخبر']], ['المشهد الرابع', []], ['المشهد الخامس', []]] },
    week: { t: 'أسبوعي', k: [['السبت', ['تنظيف', 'تسوق']], ['الأحد', ['اجتماع الفريق', 'تقرير']], ['الاثنين', ['كتابة']], ['الأربعاء', ['مراجعة', 'اتصالات']]] },
    tlscale: { t: 'تاريخ الشركة', k: [['التأسيس', [], '2015'], ['أول عميل', [], '2016-06'], ['المنتج الثاني', [], '2019'], ['التوسع', [], '2020-03'], ['الإدراج', [], '2024'], ['فرع جديد', [], '2024-09']] },
    stepper: { t: 'تقدم المشروع', k: [['التخطيط', [], '', 'done'], ['التصميم', [], '', 'done'], ['التطوير', [], '', 'doing'], ['الاختبار', [], '', 'todo'], ['الإطلاق', [], '', 'todo']] }
  };
  const seed = (key) => p.evaluate(([key, d]) => { let k = 0; const id = () => 'n' + (k++) + Math.random().toString(36).slice(2, 6);
    const mk = a => { if (typeof a === 'string') return { id: id(), text: a, time: '', desc: '', children: [] }; const [t, kids, time, st] = a; const n = { id: id(), text: t, time: time || '', desc: '', children: (kids || []).map(mk) }; if (st) n.icons = [st]; return n; };
    const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.tree = { id: 'root', text: d.t, time: '', desc: '', children: d.k.map(mk) }; m.template = key; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, [key, DATA[key]]);
  for (const key of Object.keys(DATA)) {
    await seed(key); await p.reload(); await p.waitForTimeout(1800);
    const r = await p.evaluate(() => ({ nodes: document.querySelectorAll('#nodes [data-id]').length, w: Math.round(document.querySelector('#links').getBBox().width), h: Math.round(document.querySelector('#links').getBBox().height) }));
    console.log(key, JSON.stringify(r)); await p.screenshot({ path: `shots/t8-${key}.png` });
    await p.locator('#nodes [data-id]').nth(2).click({ force: true }).catch(() => {}); await p.waitForTimeout(200); ok(await p.locator('#nodes .sel').count() >= 1, key + ': selection works');
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
