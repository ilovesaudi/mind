const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => {
    const W = 1180, H = 900, cx = 470, cy = 452, RB = [104, 184, 258, 328, 392];
    const rings = [['100%', 'الدائرة الأولى'], ['80%', 'مهم جداً'], ['50%', 'متوسط'], ['30%', 'خفيف'], ['0%', 'خارج الاهتمام']];
    const items = [[0, 'تعليم الأبناء', 1, 3, 0], [0, 'المحل', 0, 2, 0], [0, 'تطوير مهدي', 0, 3, 0], [1, 'دورات مبين', 1, 2, 1], [1, 'تهيئة مبين لسوق العمل', 0, 3, 2], [1, 'السفر الصيفي', 3, 4, 3], [2, 'تأثيث البيت', 1, 5, 4], [2, 'الموضوع الفرعي 3', 0, 1, 5], [2, 'متابعة الصحة', 2, 3, 0], [3, 'خروج فاضل والاستقبال', 3, 3, 2], [3, 'قراءة كتاب', 0, 1, 3], [4, 'محمد: إعادته لعياله', 0, 2, 1]];
    const root = document.createElement('div'); root.style.cssText = 'position:fixed;inset:0;z-index:200;background:var(--bg);direction:rtl;font-family:var(--font)';
    let svg = `<svg width="${W}" height="${H}" style="position:absolute;inset:0">`;
    const fills = ['var(--b0)', 'var(--b1)', 'var(--b2)', 'var(--b3)', 'var(--b4)'];
    for (let k = 4; k >= 0; k--) svg += `<circle cx="${cx}" cy="${cy}" r="${RB[k]}" fill="color-mix(in srgb,${fills[k]} ${k === 0 ? 20 : 8}%,var(--bg))" stroke="${fills[k]}" stroke-width="2.2" stroke-opacity=".75" ${k === 4 ? 'stroke-dasharray="7 7"' : ''}/>`;
    svg += `</svg>`; root.innerHTML = svg;
    const el = (html, st) => { const d = document.createElement('div'); d.style.cssText = st; d.innerHTML = html; root.append(d); return d; };
    const rad = a => a * Math.PI / 180, pol = (r, a) => [cx + r * Math.cos(rad(a)), cy + r * Math.sin(rad(a))];
    const prog = (done, tot, c) => { const C = 2 * Math.PI * 7, f = tot ? done / tot : 0; return `<svg width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="7" fill="none" stroke="rgba(127,127,127,.3)" stroke-width="3"/><circle cx="10" cy="10" r="7" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 10 10)"/></svg>`; };
    const byRing = {}; items.forEach(it => (byRing[it[0]] = byRing[it[0]] || []).push(it));
    let selPos = null;
    Object.entries(byRing).forEach(([k, arr]) => { k = +k; const r0 = k === 0 ? 0 : RB[k - 1], rm = k === 0 ? (arr.length > 1 ? 48 : 0) : (r0 + RB[k]) / 2; arr.forEach((it, j) => { const a = -90 + (360 / arr.length) * j + (k % 2 ? 30 : 0) + k * 14, [x, y] = pol(rm, a); const sel = it[1] === 'تعليم الأبناء'; if (sel) selPos = [x, y];
      el(`<span style="display:inline-flex;align-items:center;gap:7px">${prog(it[2], it[3], `var(--b${k})`)}<b style="font:700 13.5px var(--font)">${it[1]}</b><span style="font:700 11px var(--font);color:var(--muted)">${it[2]}/${it[3]}</span></span>`, `position:absolute;left:${x}px;top:${y}px;transform:translate(-50%,-50%);white-space:nowrap;background:var(--surface);border:2px solid ${sel ? 'var(--accent)' : `var(--b${k})`};${sel ? 'box-shadow:0 0 0 4px var(--accent-soft);' : ''}border-radius:999px;padding:5px 12px 5px 10px;color:var(--ink)`); }); });
    // ring tags (left axis), editable names
    rings.forEach(([pc, nm], k) => { const r = k === 0 ? 0 : (RB[k - 1] + RB[k]) / 2; el(`<b>${pc}</b> <span style="font-weight:500">${nm}</span>`, `position:absolute;left:${cx + RB[k] - 6}px;top:${cy - (k === 0 ? 0 : 0) - 0}px;transform:translate(-100%,-50%);display:none`); });
    rings.forEach(([pc, nm], k) => { const [x, y] = pol(RB[k] - 2, -90 + 0); el(`<b style="font:800 12.5px var(--font)">${pc}</b><span style="font:500 12.5px var(--font)">  ${nm}</span>`, `position:absolute;left:${cx}px;top:${cy - RB[k] + 14}px;transform:translateX(-50%);background:var(--ink);color:var(--bg);border-radius:999px;padding:2px 12px;white-space:nowrap;${k === 0 ? 'display:none' : ''}`); });
    el(`<b style="font:800 12.5px var(--font)">100%</b><span style="font:500 12.5px var(--font)">  الدائرة الأولى</span>`, `position:absolute;left:${cx}px;top:${cy + 84}px;transform:translateX(-50%);background:var(--ink);color:var(--bg);border-radius:999px;padding:2px 12px;white-space:nowrap`);
    // title + total
    el('<span style="font:800 25px var(--font)">الاهتمام والأولويات</span>', 'position:absolute;right:26px;top:22px');
    // tasks card of the selected item
    const [sx, sy] = selPos; const card = el(`<div style="display:flex;align-items:center;gap:8px"><b style="font:800 16px var(--font);flex:1">تعليم الأبناء</b><span style="font:700 12px var(--font);color:var(--muted)">1 من 3</span><span style="font:600 13px var(--font);color:var(--muted)">✕</span></div><div style="height:6px;border-radius:6px;background:rgba(127,127,127,.2);margin:10px 0 8px"><div style="width:33%;height:100%;border-radius:6px;background:var(--b0)"></div></div>`
      + [['التسجيل في المدرسة', 1], ['حجز الباص', 0], ['تجهيز لوازم الدراسة', 0]].map(([t, d]) => `<div style="display:flex;align-items:center;gap:10px;padding:9px 2px;border-top:1px solid var(--line)"><span style="width:22px;height:22px;border-radius:50%;border:2px solid ${d ? '#2B8A3E' : 'var(--muted)'};${d ? 'background:#2B8A3E;' : ''}display:flex;align-items:center;justify-content:center;color:#fff;font-size:13px">${d ? '✓' : ''}</span><span style="font:600 14.5px var(--font);${d ? 'text-decoration:line-through;color:var(--muted)' : ''}">${t}</span></div>`).join('')
      + `<div style="margin-top:8px;border:1.5px dashed var(--line);border-radius:12px;padding:8px 12px;font:500 13.5px var(--font);color:var(--muted)">＋ أضف مهمة…</div><div style="display:flex;gap:8px;margin-top:10px"><span style="flex:1;text-align:center;border:1.5px solid var(--line);border-radius:12px;padding:7px;font:600 12.5px var(--font)">نقل إلى دائرة أخرى</span><span style="flex:1;text-align:center;border:1.5px solid var(--line);border-radius:12px;padding:7px;font:600 12.5px var(--font)">تعديل</span></div>`,
      `position:absolute;left:${sx + 150}px;top:${sy - 92}px;width:300px;background:var(--surface);border:1px solid var(--line);border-radius:22px;padding:14px 16px 14px;box-shadow:0 18px 50px rgba(0,0,0,.2)`);
    document.body.append(root);
  });
  await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/interest2.png' }); await b.close();
})();
