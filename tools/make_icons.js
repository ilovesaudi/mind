// Generates the app icon set (site/icon.svg + PNGs) — run: node tools/make_icons.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const T = '#13A3A5', O = '#EA5F25', P = '#D93C79', B = '#5B8CFF', Y = '#F5A80B', BG = '#0F1115';
const art = (s = 1) => `<g transform="translate(50 50) scale(${s}) translate(-50 -50)">` +
  [[50, 15, O], [85, 38, Y], [72, 82, T], [28, 82, B], [15, 38, P]].map(([x, y, c]) => `<path d="M50 50L${x} ${y}" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="8.5" fill="${c}"/>`).join('') +
  `<circle cx="50" cy="50" r="23" fill="#fff"/><path d="M39 59V41L50 53L61 41V59" stroke="${BG}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>`;
const svg = (rx, s) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="${rx}" fill="${BG}"/>${art(s)}</svg>`;
(async () => {
  const out = path.resolve(__dirname, '../site'), b = await chromium.launch();
  fs.writeFileSync(path.join(out, 'icon.svg'), svg(24, 1) + '\n');
  for (const [name, px, rx, s] of [['icon-512.png', 512, 24, 1], ['icon-192.png', 192, 24, 1], ['icon-180.png', 180, 0, 0.92], ['icon-maskable-512.png', 512, 0, 0.74]]) {
    const p = await (await b.newContext({ viewport: { width: px, height: px }, deviceScaleFactor: 1 })).newPage();
    await p.setContent(`<body style="margin:0;background:transparent">${svg(rx, s).replace('<svg ', `<svg width="${px}" height="${px}" `)}</body>`);
    await p.screenshot({ path: path.join(out, name), omitBackground: true });
  }
  await b.close();
})();
