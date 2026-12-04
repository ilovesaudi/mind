const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const url = 'file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit';
  for (const mode of ['all', 'focus']) {
    const c = await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 }); const p = await c.newPage();
    await p.goto(url); await p.waitForTimeout(2000);
    await p.evaluate(mode => {
      const W = 1180, H = 820, F = mode === 'focus' ? 'c' : '';
      // id, x, y, w, rot, paper, title, lines, pin, kind, stamp, count
      const cards = [
        ['a', 190, 190, 215, -3.2, '#FFF3A6', 'التسويق', ['حملة إطلاق في تويتر', 'شراكة مع مؤثرين', 'صفحة هبوط'], '#E03131', '', '', 2],
        ['b', 590, 140, 215, 2, '#FDFDFB', 'المنتج', ['النسخة الأولى', 'تجربة المستخدم'], '#E03131', 'photo', 'ok', 3],
        ['c', 990, 190, 215, 3.4, '#FFC9DE', 'التمويل', ['ميزانية ٥٠ ألف', 'مستثمر محتمل', 'دعم حكومي؟'], '#2F6BFF', '', 'urgent', 4],
        ['d', 190, 640, 215, 2.6, '#FDFDFB', 'الفريق', ['مطوّر', 'مصمم', 'مسوّق بدوام جزئي'], '#E03131', '', '', 3],
        ['e', 590, 700, 215, -2, '#C9E7FF', 'الجدول الزمني', ['الشهر ١: النموذج', 'الشهر ٢: التجربة', 'الشهر ٣: الإطلاق'], '#F08C00', 'lift', '', 2],
        ['f', 990, 640, 215, -3, '#FFF3A6', 'المخاطر', ['منافس قوي', 'تأخر التمويل'], '#E03131', '', 'q', 2]
      ];
      const root = { x: 590, y: 410, w: 250 };
      const rels = [['a', 'd', 'يحتاج فريقاً', 0], ['b', 'c', 'يموّله', 0], ['c', 'f', 'يُحتمل أن يهدّده', 1], ['d', 'e', 'ثم', 0]];
      const hOf = k => 62 + k[7].length * 29 + (k[9] === 'photo' ? 76 : 0), pos = {};
      cards.forEach(k => { pos[k[0]] = { x: k[1], y: k[2] - hOf(k) / 2 + 8 }; });
      const conn = new Set(F ? [F] : []); if (F) { conn.add('root'); rels.forEach(r => { if (r[0] === F) conn.add(r[1]); if (r[1] === F) conn.add(r[0]); }); }
      const dim = id => F && !conn.has(id) ? .3 : 1;
      const sag = (x1, y1, x2, y2, s) => { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + s; return `M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`; };
      let svg = ''; const rp = { x: root.x, y: root.y - 52 };
      cards.forEach(k => { const q = pos[k[0]], hot = F === k[0], op = F ? (hot ? 1 : .22) : 1; svg += `<g opacity="${op}"><path d="${sag(rp.x, rp.y, q.x, q.y, 26)}" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="3.4" transform="translate(2,5)"/><path d="${sag(rp.x, rp.y, q.x, q.y, 26)}" fill="none" stroke="#C92A2A" stroke-width="${hot ? 3.6 : 2.4}" stroke-linecap="round"/></g>`; });
      let tags = '';
      rels.forEach(([a, bb, t, dash]) => { const A = pos[a], B = pos[bb], d = sag(A.x, A.y, B.x, B.y, 40), mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2 + 20, hot = F && (a === F || bb === F), op = F ? (hot ? 1 : .22) : 1;
        svg += `<g opacity="${op}"><path d="${d}" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="3.6" transform="translate(2,5)"/><path d="${d}" fill="none" stroke="#A61E4D" stroke-width="${hot ? 4 : 3}" ${dash ? 'stroke-dasharray="9 8"' : ''} stroke-linecap="round"/></g>`;
        tags += `<div style="position:absolute;left:${mx}px;top:${my}px;opacity:${op};transform:translate(-50%,-50%) rotate(${(mx % 5) - 2}deg);background:#FFFDF2;border:1.5px ${dash ? 'dashed' : 'solid'} #D9D2B6;padding:3px 12px;border-radius:4px;font:700 14px var(--font);color:#7A1F3D;box-shadow:0 2px 5px rgba(0,0,0,.28);white-space:nowrap">${t}</div>`; });
      const pin = (x, y, col, id) => `<div style="position:absolute;opacity:${dim(id)};left:${x - 11}px;top:${y - 11}px;width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 34% 30%,#fff9 0 14%,${col} 36%,${col} 100%);box-shadow:3px 6px 6px rgba(0,0,0,.4),inset -2px -3px 4px rgba(0,0,0,.35)"></div>`;
      const stamp = s => s === 'urgent' ? `<div style="position:absolute;left:-14px;bottom:18px;transform:rotate(-14deg);border:3px solid #C92A2A;color:#C92A2A;border-radius:6px;padding:0 12px;font:900 22px/1.5 var(--font);opacity:.88;background:rgba(255,255,255,.25)">عاجل</div>`
        : s === 'ok' ? `<div style="position:absolute;left:-10px;bottom:14px;transform:rotate(-10deg);border:3px solid #2B8A3E;color:#2B8A3E;border-radius:6px;padding:0 10px;font:900 18px/1.5 var(--font);opacity:.9;background:rgba(255,255,255,.55)">✓ تم التحقق</div>`
        : s === 'q' ? `<div style="position:absolute;left:-12px;bottom:-14px;width:44px;height:44px;border-radius:50%;background:#FFF;border:3px solid #E8590C;color:#E8590C;display:flex;align-items:center;justify-content:center;font:900 28px var(--font);box-shadow:0 3px 6px rgba(0,0,0,.3)">؟</div>` : '';
      const card = k => { const [id, x, y, w, rot, bg, ti, ls, pc, kind, st, cnt] = k, h = hOf(k), hot = F === id, lift = kind === 'lift' && mode === 'all';
        const ghost = lift ? `<div style="position:absolute;left:${x - w / 2 - 70}px;top:${y - h / 2 + 8 + 20}px;width:${w}px;height:${h}px;border:3px dashed rgba(255,255,255,.7);border-radius:6px"></div>` : '';
        return ghost + `<div style="position:absolute;opacity:${dim(id)};left:${x - w / 2}px;top:${y - h / 2 + 8}px;width:${w}px;transform:rotate(${lift ? 1 : rot}deg) ${lift ? 'scale(1.05) translateY(-10px)' : ''};background:${bg};border-radius:3px;padding:16px 16px 14px;box-shadow:${lift ? '0 22px 30px rgba(0,0,0,.45)' : '0 8px 14px rgba(0,0,0,.34)'}${hot ? ',0 0 0 4px #2F6BFF' : ''};color:#2B2A26">
        ${kind === 'photo' ? '<div style="height:62px;margin:2px 0 10px;background:linear-gradient(135deg,#9AA3AE,#55606C);display:flex;align-items:center;justify-content:center;border:5px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.3)"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M4 18l5-5 4 4 3-3 4 4"/></svg></div><div style="position:absolute;top:-8px;left:30%;width:70px;height:22px;background:rgba(240,230,170,.8);transform:rotate(-4deg);box-shadow:0 1px 3px rgba(0,0,0,.2)"></div>' : ''}
        <div style="font:800 21px var(--font);margin:6px 0 8px;border-bottom:2px solid rgba(0,0,0,.14);padding-bottom:6px">${ti}</div>${ls.map(l => `<div style="font:600 15px/1.9 var(--font)">• ${l}</div>`).join('')}
        <div style="position:absolute;right:-12px;bottom:-12px;min-width:30px;height:30px;border-radius:15px;background:#2B2A26;color:#fff;font:800 14px var(--font);display:flex;align-items:center;justify-content:center;gap:4px;padding:0 8px;box-shadow:0 2px 5px rgba(0,0,0,.4)"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FF6B6B" stroke-width="3" stroke-linecap="round"><path d="M3 20C8 4 16 22 21 4"/></svg>${cnt}</div>
        ${stamp(st)}</div>${lift ? `<div style="position:absolute;left:${x - 30}px;top:${y + 14}px;font-size:46px;filter:drop-shadow(0 3px 4px rgba(0,0,0,.4))">👆</div>` : ''}`; };
      const num = (n, x, y) => `<div style="position:absolute;left:${x}px;top:${y}px;width:36px;height:36px;border-radius:50%;background:#2F6BFF;color:#fff;font:800 19px/36px var(--font);text-align:center;box-shadow:0 3px 8px rgba(0,0,0,.4);border:2px solid #fff;z-index:9">${n}</div>`;
      const callouts = mode === 'all' ? num('١', 380, 640) + num('٣', 1130, 250) + num('٤', 1005, 405) + num('٥', 860, 195) + num('٦', 650, 30) : num('٢', 1080, 70);
      const board = document.createElement('div');
      board.style.cssText = `position:fixed;inset:0;z-index:300;direction:rtl;font-family:var(--font);overflow:hidden;background:radial-gradient(ellipse at 50% 40%,rgba(255,225,170,.55),rgba(120,70,25,.35) 100%),#B98A58`;
      board.innerHTML = `<svg width="0" height="0"><filter id="cork"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .2  0 0 0 0 .08  0 0 0 .55 0"/></filter></svg>
        <svg style="position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:multiply;opacity:.9"><rect width="100%" height="100%" filter="url(#cork)"/></svg>
        <div style="position:absolute;inset:0;box-shadow:inset 0 0 0 14px #6B4A2B,inset 0 0 0 16px #8A6238,inset 0 0 40px 18px rgba(0,0,0,.35)"></div>
        <svg style="position:absolute;left:0;top:0" width="${W}" height="${H}">${svg}</svg>
        ${cards.map(card).join('')}
        <div style="position:absolute;opacity:${F ? 1 : 1};left:${root.x - root.w / 2}px;top:${root.y - 52}px;width:${root.w}px;height:104px;transform:rotate(-1deg);background:#FDFDFB;border-radius:3px;box-shadow:0 10px 18px rgba(0,0,0,.4);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#2B2A26;border-top:7px solid #C92A2A"><div style="font:600 13px var(--font);color:#C92A2A;margin-bottom:2px">القضية</div><div style="font:800 28px var(--font)">إطلاق مشروعي</div></div>
        ${tags}${pin(root.x, root.y - 52, '#C92A2A', 'root')}${cards.map(k => pin(pos[k[0]].x, pos[k[0]].y, k[8], k[0])).join('')}${callouts}
        <div style="position:absolute;left:28px;bottom:24px;background:#fffd;padding:7px 14px;border-radius:999px;font:600 13px var(--font);box-shadow:0 2px 6px rgba(0,0,0,.25)">${F ? 'تركيز على «التمويل»: يبرز مع ما يتصل به ويخفت الباقي · المس اللوح لإلغاء التركيز' : 'الأفكار المترابطة · اسحب أي بطاقة لتغيير مكانها'}</div>`;
      document.body.append(board);
    }, mode);
    await p.waitForTimeout(500); await p.screenshot({ path: `/tmp/board_v2_${mode}.png` }); await c.close();
  }
  await b.close();
})();
