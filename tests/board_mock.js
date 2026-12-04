const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const url = 'file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit';
  const c = await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 }); const p = await c.newPage();
  await p.goto(url); await p.waitForTimeout(2200);
  await p.evaluate(() => {
    const W = 1180, H = 820;
    // [id, x, y(center), w, rot, paper, title, lines, pin]
    const cards = [
      ['a', 190, 190, 215, -3.2, '#FFF3A6', 'التسويق', ['حملة إطلاق في تويتر', 'شراكة مع مؤثرين', 'صفحة هبوط'], '#E03131'],
      ['b', 590, 140, 215, 2, '#FDFDFB', 'المنتج', ['النسخة الأولى', 'تجربة المستخدم', 'اختبار مع ١٠ أشخاص'], '#E03131', 1],
      ['c', 990, 190, 215, 3.4, '#FFC9DE', 'التمويل', ['ميزانية ٥٠ ألف', 'مستثمر محتمل', 'دعم حكومي؟'], '#2F6BFF'],
      ['d', 190, 640, 215, 2.6, '#FDFDFB', 'الفريق', ['مطوّر', 'مصمم', 'مسوّق بدوام جزئي'], '#E03131'],
      ['e', 590, 690, 215, -2, '#C9E7FF', 'الجدول الزمني', ['الشهر ١: النموذج', 'الشهر ٢: التجربة', 'الشهر ٣: الإطلاق'], '#F08C00'],
      ['f', 990, 640, 215, -3, '#FFF3A6', 'المخاطر', ['منافس قوي', 'تأخر التمويل'], '#E03131']
    ];
    const root = { x: 590, y: 410, w: 250 };
    const rels = [['a', 'd', 'يحتاج فريقاً'], ['b', 'c', 'يموّله'], ['c', 'f', 'يهدّده'], ['d', 'e', 'ثم']];
    const hOf = k => 54 + k[7].length * 29 + (k[8] ? 0 : 0) + (k[9] ? 76 : 0), pos = {};
    cards.forEach(k => { pos[k[0]] = { x: k[1], y: k[2] - hOf(k) / 2 + 8 }; }); // pin point = top centre
    const sag = (x1, y1, x2, y2, s) => { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + s; return `M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`; };
    let svg = ''; const rp = { x: root.x, y: root.y - 52 };
    cards.forEach(k => { const q = pos[k[0]]; svg += `<path d="${sag(rp.x, rp.y, q.x, q.y, 26)}" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="3.4" transform="translate(2,5)"/><path d="${sag(rp.x, rp.y, q.x, q.y, 26)}" fill="none" stroke="#C92A2A" stroke-width="2.4" stroke-linecap="round"/>`; });
    let tags = '';
    rels.forEach(([a, bb, t]) => { const A = pos[a], B = pos[bb], d = sag(A.x, A.y, B.x, B.y, 40), mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2 + 20; svg += `<path d="${d}" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="3.6" transform="translate(2,5)"/><path d="${d}" fill="none" stroke="#A61E4D" stroke-width="3" stroke-dasharray="1 0" stroke-linecap="round"/>`; tags += `<div style="position:absolute;left:${mx}px;top:${my}px;transform:translate(-50%,-50%) rotate(${(mx % 5) - 2}deg);background:#FFFDF2;border:1.5px solid #D9D2B6;padding:3px 12px;border-radius:4px;font:700 14px var(--font);color:#7A1F3D;box-shadow:0 2px 5px rgba(0,0,0,.28);white-space:nowrap">${t}</div>`; });
    const pin = (x, y, col) => `<div style="position:absolute;left:${x - 11}px;top:${y - 11}px;width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 34% 30%,#fff9 0 14%,${col} 36%,${col} 100%);box-shadow:3px 6px 6px rgba(0,0,0,.4),inset -2px -3px 4px rgba(0,0,0,.35)"></div>`;
    const card = k => { const [id, x, y, w, rot, bg, ti, ls, pc, ph] = k, h = hOf(k);
      return `<div style="position:absolute;left:${x - w / 2}px;top:${y - h / 2 + 8}px;width:${w}px;transform:rotate(${rot}deg);background:${bg};border-radius:3px;padding:14px 16px 14px;box-shadow:0 8px 14px rgba(0,0,0,.34),0 1px 0 rgba(255,255,255,.5) inset;color:#2B2A26">
      ${ph ? '<div style="height:62px;margin:2px 0 10px;background:linear-gradient(135deg,#9AA3AE,#55606C);display:flex;align-items:center;justify-content:center;filter:grayscale(1)"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M4 18l5-5 4 4 3-3 4 4"/></svg></div>' : ''}
      <div style="font:800 21px var(--font);margin:6px 0 8px;border-bottom:2px solid rgba(0,0,0,.14);padding-bottom:6px">${ti}</div>${ls.map(l => `<div style="font:600 15px/1.9 var(--font)">• ${l}</div>`).join('')}</div>`; };
    const board = document.createElement('div');
    board.style.cssText = `position:fixed;inset:0;z-index:300;direction:rtl;font-family:var(--font);overflow:hidden;
      background:radial-gradient(ellipse at 50% 40%,rgba(255,225,170,.55),rgba(120,70,25,.35) 100%),#B98A58`;
    board.innerHTML = `<svg width="0" height="0"><filter id="cork"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .2  0 0 0 0 .08  0 0 0 .55 0"/></filter></svg>
      <svg style="position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:multiply;opacity:.9"><rect width="100%" height="100%" filter="url(#cork)"/></svg>
      <div style="position:absolute;inset:0;box-shadow:inset 0 0 0 14px #6B4A2B,inset 0 0 0 16px #8A6238,inset 0 0 40px 18px rgba(0,0,0,.35)"></div>
      <div style="position:absolute;top:30px;right:40px;display:flex;gap:10px;z-index:5">${['⌂', '+', '⋯'].map(s => `<div style="width:46px;height:46px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font:700 22px var(--font);box-shadow:0 3px 8px rgba(0,0,0,.3)">${s}</div>`).join('')}</div>
      <svg style="position:absolute;left:0;top:0" width="${W}" height="${H}">${svg}</svg>
      ${cards.map(card).join('')}
      <div style="position:absolute;left:${root.x - root.w / 2}px;top:${root.y - 52}px;width:${root.w}px;height:104px;transform:rotate(-1deg);background:#FDFDFB;border-radius:3px;box-shadow:0 10px 18px rgba(0,0,0,.4);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#2B2A26;border-top:7px solid #C92A2A"><div style="font:600 13px var(--font);letter-spacing:.5px;color:#C92A2A;margin-bottom:2px">القضية</div><div style="font:800 28px var(--font)">إطلاق مشروعي</div></div>
      ${tags}
      ${pin(root.x, root.y - 52, '#C92A2A')}${cards.map(k => pin(pos[k[0]].x, pos[k[0]].y, k[8])).join('')}
      <div style="position:absolute;left:28px;bottom:24px;background:#fffd;padding:7px 14px;border-radius:999px;font:600 13px var(--font);box-shadow:0 2px 6px rgba(0,0,0,.25)">الأفكار المترابطة · ٦ بطاقات · ٤ خيوط ربط</div>`;
    document.body.append(board);
  });
  await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/board_mock.png' }); await b.close();
})();
