const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1000, height: 900 } }); const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto((process.env.APP_URL || 'http://localhost:8099/') + '#edit'); await p.waitForTimeout(1700);
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); l.maps[l.current].template = 'page'; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(1700);
  await p.click('[data-print]'); await p.waitForSelector('iframe[aria-hidden]', { state: 'attached', timeout: 30000 }); await p.waitForTimeout(800);
  const r = await p.evaluate(() => { const f = document.querySelector('iframe[aria-hidden]'); const d = f.contentDocument; return { imgs: d.images.length, ok: [...d.images].every(i => i.complete && i.naturalWidth > 500), st: getComputedStyle(d.images[0]).width }; });
  console.log(JSON.stringify(r), errs.join('|') || 'no errors'); await b.close(); })();
