const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const f = path.resolve(__dirname, '../site/fonts/cairo-arabic-0d2bad.woff2');
  const T = '#13A3A5', O = '#EA5F25', P = '#D93C79', B = '#5B8CFF', Y = '#F5A80B', V = '#7C5CE0';
  const icons = {
    'ب١ · فروع منحنية وعقد فرعية (عضوية)': (bg, fg) => `<rect width="100" height="100" rx="26" fill="${bg}"/>
      <g fill="none" stroke-linecap="round" stroke-width="4.6"><path d="M50 50C50 38 48 30 50 20" stroke="${O}"/><path d="M50 50C60 45 70 40 80 30" stroke="${Y}"/><path d="M50 50C62 55 72 62 80 72" stroke="${T}"/><path d="M50 50C40 58 32 66 22 74" stroke="${B}"/><path d="M50 50C40 45 30 38 20 32" stroke="${P}"/></g>
      <circle cx="50" cy="17" r="7" fill="${O}"/><circle cx="82" cy="28" r="7" fill="${Y}"/><circle cx="82" cy="74" r="7" fill="${T}"/><circle cx="20" cy="76" r="7" fill="${B}"/><circle cx="17" cy="31" r="7" fill="${P}"/>
      <circle cx="64" cy="14" r="3.4" fill="${O}"/><circle cx="92" cy="45" r="3.4" fill="${Y}"/><circle cx="8" cy="52" r="3.4" fill="${P}"/><path d="M57 16L52 17M85 34L90 42M11 38L9 49" stroke-width="0"/><circle cx="50" cy="50" r="13" fill="${fg}"/>`,
    'ب٢ · العقدة الوسطى تحمل «ذ»': (bg, fg) => `<rect width="100" height="100" rx="26" fill="${bg}"/>
      ${[[50, 16, O], [83, 36, Y], [74, 80, T], [26, 80, B], [17, 36, P]].map(([x, y, c]) => `<path d="M50 50L${x} ${y}" stroke="${c}" stroke-width="5" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="8.5" fill="${c}"/>`).join('')}
      <circle cx="50" cy="50" r="19" fill="${fg}"/><text x="50" y="62" font-family="C" font-weight="800" font-size="34" text-anchor="middle" fill="${bg}">ذ</text>`,
    'ب٣ · بسيطة وجريئة (٤ فروع، تتحمل التصغير)': (bg, fg) => `<rect width="100" height="100" rx="26" fill="${bg}"/>
      ${[[50, 18, O], [82, 50, T], [50, 82, B], [18, 50, P]].map(([x, y, c]) => `<path d="M50 50L${x} ${y}" stroke="${c}" stroke-width="8" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="11" fill="${c}"/>`).join('')}
      <circle cx="50" cy="50" r="15" fill="${fg}"/><circle cx="50" cy="50" r="6" fill="${Y}"/>`
  };
  const cell = (name, fn) => `<div class="c"><h4>${name}</h4><div class="row"><svg width="150" height="150" viewBox="0 0 100 100">${fn('#0F1115', '#fff')}</svg><svg width="150" height="150" viewBox="0 0 100 100">${fn('#F1F3F7', '#0F1115')}</svg><div class="sm"><svg width="48" height="48" viewBox="0 0 100 100">${fn('#0F1115', '#fff')}</svg><svg width="32" height="32" viewBox="0 0 100 100">${fn('#0F1115', '#fff')}</svg><svg width="20" height="20" viewBox="0 0 100 100">${fn('#0F1115', '#fff')}</svg></div></div></div>`;
  const html = `<style>@font-face{font-family:C;src:url(file://${f})}body{margin:0;background:#fff;font-family:system-ui;direction:rtl;padding:22px;width:760px}.c{border:1px solid #e3e6ec;border-radius:16px;padding:12px 16px;margin-bottom:14px}h4{margin:0 0 8px;font:700 17px system-ui}.row{display:flex;gap:18px;align-items:center}.sm{display:flex;gap:10px;align-items:flex-end;margin-inline-start:auto}</style>${Object.entries(icons).map(([n, fn]) => cell(n, fn)).join('')}`;
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 800, height: 900 }, deviceScaleFactor: 2 })).newPage();
  await p.setContent(html); await p.waitForTimeout(600); await p.screenshot({ path: '/tmp/icon_ideas2.png', fullPage: true }); await b.close();
})();
