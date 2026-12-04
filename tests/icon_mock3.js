const { chromium } = require('playwright');
(async () => {
  const T = '#13A3A5', O = '#EA5F25', P = '#D93C79', B = '#5B8CFF', Y = '#F5A80B', V = '#7C5CE0';
  const icons = {
    'م١ · حرف M كأنه خريطة: خطوط ملوّنة وعقد عند الرؤوس': (bg, fg) => `<rect width="100" height="100" rx="26" fill="${bg}"/>
      <path d="M22 76V30" stroke="${P}" stroke-width="9" stroke-linecap="round" fill="none"/>
      <path d="M22 30L50 60" stroke="${O}" stroke-width="9" stroke-linecap="round" fill="none"/>
      <path d="M50 60L78 30" stroke="${T}" stroke-width="9" stroke-linecap="round" fill="none"/>
      <path d="M78 30V76" stroke="${B}" stroke-width="9" stroke-linecap="round" fill="none"/>
      <circle cx="22" cy="28" r="8.5" fill="${P}"/><circle cx="78" cy="28" r="8.5" fill="${B}"/><circle cx="50" cy="62" r="9.5" fill="${fg}"/>`,
    'م٢ · M أبيض بسيط وثلاث عقد ملوّنة': (bg, fg) => `<rect width="100" height="100" rx="26" fill="${bg}"/>
      <path d="M24 74V28L50 58L76 28V74" stroke="${fg}" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <circle cx="24" cy="24" r="8" fill="${O}"/><circle cx="76" cy="24" r="8" fill="${T}"/><circle cx="50" cy="62" r="8" fill="${P}"/>`,
    'م٣ · العقدة المركزية الملونة وفي وسطها M': (bg, fg) => `<rect width="100" height="100" rx="26" fill="${bg}"/>
      ${[[50, 15, O], [85, 38, Y], [72, 82, T], [28, 82, B], [15, 38, P]].map(([x, y, c]) => `<path d="M50 50L${x} ${y}" stroke="${c}" stroke-width="5" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="8" fill="${c}"/>`).join('')}
      <circle cx="50" cy="50" r="21" fill="${fg}"/><path d="M40 58V42L50 53L60 42V58" stroke="${bg}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
  };
  const cell = (name, fn) => `<div class="c"><h4>${name}</h4><div class="row"><svg width="150" height="150" viewBox="0 0 100 100">${fn('#0F1115', '#fff')}</svg><svg width="150" height="150" viewBox="0 0 100 100">${fn('#F1F3F7', '#0F1115')}</svg><div class="sm"><svg width="48" height="48" viewBox="0 0 100 100">${fn('#0F1115', '#fff')}</svg><svg width="32" height="32" viewBox="0 0 100 100">${fn('#0F1115', '#fff')}</svg><svg width="20" height="20" viewBox="0 0 100 100">${fn('#0F1115', '#fff')}</svg></div></div></div>`;
  const html = `<style>body{margin:0;background:#fff;font-family:system-ui;direction:rtl;padding:22px;width:760px}.c{border:1px solid #e3e6ec;border-radius:16px;padding:12px 16px;margin-bottom:14px}h4{margin:0 0 8px;font:700 17px system-ui}.row{display:flex;gap:18px;align-items:center}.sm{display:flex;gap:10px;align-items:flex-end;margin-inline-start:auto}</style>${Object.entries(icons).map(([n, fn]) => cell(n, fn)).join('')}`;
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 800, height: 900 }, deviceScaleFactor: 2 })).newPage();
  await p.setContent(html); await p.waitForTimeout(400); await p.screenshot({ path: '/tmp/icon_ideas3.png', fullPage: true }); await b.close();
})();
