const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const url = 'file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit';
  for (const theme of ['light', 'dark']) {
    const c = await b.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const p = await c.newPage();
    await p.goto(url); await p.waitForTimeout(2200);
    await p.evaluate(t => { document.documentElement.dataset.theme = t; }, theme); await p.waitForTimeout(300);
    await p.evaluate(() => {
      const Q = [['كيف يمكن تغيير المشرف للشركة أو مكتب المراجعة؟', 0], ['هل يمكن إيداع القوائم المالية للمؤسسات الفردية؟', 1, ['نعم، يمكن للمؤسسة الفردية إيداع قوائمها المالية اختيارياً.', 'يُفضَّل ذلك عند التقدم بطلب تمويل أو الدخول في مناقصة.']], ['كيف يمكن الاستفسار عن حالة إيداع القوائم المالية؟', 0], ['هل للشركاء صلاحية الاطلاع على القوائم المالية لشركتهم؟', 0], ['ما هي خدمة القوائم المالية للإفلاس؟', 0], ['ما الفرق بين منصة قوائم وبرنامج قوائم؟', 1, ['المنصة خدمة إلكترونية لرفع القوائم وإيداعها.', 'البرنامج أداة مساعدة لإعداد القوائم قبل رفعها.']], ['كيف يمكن للعميل تعبئة ملف إكسل لقوائم؟', 0]];
      const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:300;background:var(--bg);color:var(--ink);overflow:auto;direction:rtl;font-family:var(--font);padding:26px 22px 40px';
      const chip = (t, on) => `<span style="flex:none;padding:9px 18px;border-radius:999px;font:700 14.5px var(--font);${on ? 'background:var(--ink);color:var(--bg)' : 'border:1.5px solid var(--line);background:var(--surface)'}">${t}</span>`;
      const card = ([q, open, a]) => `<div style="border:1.5px solid ${open ? 'var(--accent)' : 'var(--line)'};background:var(--surface);border-radius:18px;margin-bottom:12px;overflow:hidden">
        <div style="display:flex;align-items:center;gap:14px;padding:18px 20px"><span style="font:700 17px/1.7 var(--font);flex:1">${q}</span><span style="flex:none;width:30px;height:30px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font:500 24px/1 var(--font);${open ? 'background:var(--accent);color:#fff' : 'color:var(--muted)'}">${open ? '−' : '+'}</span></div>
        ${open ? `<div style="padding:0 20px 18px;border-top:1px solid var(--line)">${a.map(x => `<div style="display:flex;gap:10px;padding-top:14px;font:500 16px/1.9 var(--font);color:var(--ink)"><i style="flex:none;width:7px;height:7px;border-radius:50%;background:var(--accent);margin-top:12px"></i><span>${x}</span></div>`).join('')}</div>` : ''}</div>`;
      d.innerHTML = `<div style="max-width:720px;margin:0 auto"><div style="font:800 30px var(--font);margin:6px 0 4px">الأسئلة الشائعة</div><div style="font:500 14px var(--font);color:var(--muted);margin-bottom:18px">٧ أسئلة · المس السؤال لفتح الجواب</div>
      <div style="display:flex;gap:8px;overflow:auto;margin-bottom:18px">${chip('الكل', 1)}${chip('عام')}${chip('الإيداع')}${chip('الإفلاس')}${chip('الشركاء')}</div>${Q.map(card).join('')}</div>`;
      document.body.append(d);
    });
    await p.waitForTimeout(400); await p.screenshot({ path: `/tmp/faq_${theme}.png` }); await c.close();
  }
  await b.close();
})();
