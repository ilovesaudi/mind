const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const [w, h] of [[820, 560], [390, 500]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true }); const p = await c.newPage();
    await p.goto('file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(1700);
    await p.evaluate(() => document.querySelectorAll('.menu button[hidden]').forEach(b => b.hidden = false)); await p.tap('#bMenu'); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const m = document.querySelector('#menu') || document.querySelector('.menu'); const bb = m.getBoundingClientRect(); return { sh: m.scrollHeight, ch: m.clientHeight, bottom: Math.round(bb.bottom), vh: innerHeight }; });
    const scrolls = r.sh > r.ch, fits = r.bottom <= r.vh;
    await p.evaluate(() => { const m = document.querySelector('.menu'); m.scrollTop = m.scrollHeight; }); await p.waitForTimeout(150);
    const last = await p.evaluate(() => { const bs = [...document.querySelectorAll('.menu button:not([hidden])')], l = bs[bs.length - 1], r = l.getBoundingClientRect(); return { t: l.textContent.trim(), bottom: Math.round(r.bottom), vh: innerHeight }; });
    const vis = last.bottom <= last.vh; console.log(w + 'x' + h, JSON.stringify(r), 'scrolls=' + scrolls, 'fits=' + fits, 'last item visible after scroll=' + vis, last.t); if (!fits || !vis) bad++;
    await c.close();
  }
  await b.close(); console.log(bad ? 'FAIL' : 'ALL OK'); process.exit(bad ? 1 : 0);
})();
