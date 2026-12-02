const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1180, height: 860 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => {
    document.querySelectorAll('#mockI').forEach(e => e.remove());
    const W = 1180, H = 860, cx = 560, cy = 430, RB = [84, 156, 226, 292, 354]; // outer radius of each band: 100%, 75%, 50%, 25%, 0%
    const rings = [['100%', 'جوهري'], ['75%', 'مهم'], ['50%', 'جيد'], ['25%', 'عابر'], ['0%', 'خارج اهتمامي']];
    const topics = [['الدراسة', 0], ['العمل', 1], ['الصحة', 2], ['العائلة', 3], ['الهوايات', 4]];
    const pts = { 'الدراسة': [[0, 'التخرّج'], [1, 'اللغة الإنجليزية'], [1, 'مشروع البحث'], [2, 'دورة البرمجة'], [3, 'قراءة الكتب']], 'العمل': [[1, 'إطلاق المنتج'], [1, 'الميزانية'], [2, 'تطوير الفريق'], [3, 'مؤتمرات'], [4, 'اجتماعات روتينية']], 'الصحة': [[0, 'النوم'], [1, 'المشي اليومي'], [2, 'فحص دوري'], [3, 'الصيام المتقطع']], 'العائلة': [[0, 'الوالدان'], [1, 'تعليم الأبناء'], [2, 'رحلة الصيف'], [3, 'زيارة الأقارب']], 'الهوايات': [[2, 'التصوير'], [3, 'الخط العربي'], [3, 'الشطرنج'], [4, 'ألعاب الفيديو']] };
    const root = document.createElement('div'); root.id = 'mockI'; root.style.cssText = `position:fixed;inset:0;z-index:200;background:var(--bg);direction:rtl;font-family:var(--font)`;
    const rad = a => a * Math.PI / 180, pol = (r, a) => [cx + r * Math.cos(rad(a)), cy + r * Math.sin(rad(a))];
    let svg = `<svg width="${W}" height="${H}" style="position:absolute;inset:0">`;
    // wedges by topic (light), then rings
    topics.forEach(([t, i]) => { const a0 = -90 + i * 72 - 36 + 36, a1 = a0 + 72; const [x0, y0] = pol(RB[4], a0), [x1, y1] = pol(RB[4], a1); svg += `<path d="M${cx} ${cy}L${x0} ${y0}A${RB[4]} ${RB[4]} 0 0 1 ${x1} ${y1}Z" fill="color-mix(in srgb,var(--b${i}) 9%,var(--bg))"/>`; });
    for (let k = 4; k >= 0; k--) svg += `<circle cx="${cx}" cy="${cy}" r="${RB[k]}" fill="${k % 2 ? 'rgba(255,255,255,.0)' : 'rgba(127,127,127,.05)'}" stroke="var(--line)" stroke-width="1.6" ${k === 4 ? 'stroke-dasharray="6 6"' : ''}/>`;
    topics.forEach(([t, i]) => { const a = -90 + i * 72, [x, y] = pol(RB[4], a); svg += `<path d="M${cx} ${cy}L${x} ${y}" stroke="var(--b${i})" stroke-width="2" stroke-opacity=".55"/>`; });
    svg += `</svg>`; root.innerHTML = svg;
    const chip = (x, y, html, st) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:${x}px;top:${y}px;transform:translate(-50%,-50%);white-space:nowrap;${st}`; d.innerHTML = html; root.append(d); };
    // percent tags on the top spoke
    rings.forEach(([pc, nm], k) => { const r = k === 0 ? 0 : (RB[k - 1] + RB[k]) / 2; chip(cx, cy - (k === 0 ? 8 : r), `${pc}`, `font:800 12px var(--font);padding:2px 8px;border-radius:999px;background:var(--ink);color:var(--bg);${k === 0 ? 'transform:translate(-50%,-50%)' : ''}`); });
    // topic chips on the rim + points
    topics.forEach(([t, i]) => { const mid = -90 + i * 72 + 36, [tx, ty] = pol(RB[4] + 30, mid); chip(tx, ty, t, `font:700 16px var(--font);padding:7px 18px;border-radius:999px;background:var(--b${i});color:#fff`);
      const L = pts[t], byBand = {}; L.forEach(([k, txt]) => { (byBand[k] = byBand[k] || []).push(txt); });
      Object.entries(byBand).forEach(([k, arr]) => { k = +k; const r0 = k === 0 ? 0 : RB[k - 1], r1 = RB[k], rm = k === 0 ? 46 : (r0 + r1) / 2; arr.forEach((txt, j) => { const a = mid + (arr.length === 1 ? 0 : (j - (arr.length - 1) / 2) * (k <= 1 ? 40 : 30)), r = rm + (arr.length > 1 ? (j % 2 ? 16 : -16) : 0); const [x, y] = pol(r, a); chip(x, y, txt, `font:600 13px var(--font);padding:4px 11px;border-radius:999px;background:var(--surface);border:2px solid var(--b${i});color:var(--ink);box-shadow:0 1px 0 rgba(0,0,0,.05)`); }); }); });
    // legend: ring names (editable)
    const lg = document.createElement('div'); lg.style.cssText = 'position:absolute;right:22px;top:76px;width:200px;background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:14px 16px'; lg.innerHTML = `<div style="font:700 14px var(--font);margin-bottom:8px">مستويات الاهتمام <span style="float:left;color:var(--muted);font-weight:500;font-size:12px">✎ تعديل</span></div>` + rings.map(([pc, nm], k) => `<div style="display:flex;align-items:center;gap:9px;padding:6px 0;border-top:1px solid var(--line)"><span style="width:14px;height:14px;border-radius:50%;border:2px solid var(--ink);background:rgba(127,127,127,${.5 - k * .1})"></span><b style="font:800 13px var(--font);width:38px">${pc}</b><span style="font:500 13.5px var(--font)">${nm}</span></div>`).join(''); root.append(lg);
    const ttl = document.createElement('div'); ttl.style.cssText = 'position:absolute;right:22px;top:20px;font:800 24px var(--font)'; ttl.textContent = 'دوائر الاهتمام'; root.append(ttl);
    document.body.append(root);
  });
  await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/interest_map.png' });
  // settings panel
  await p.evaluate(() => {
    const d = document.createElement('div'); d.id = 'mockI2'; d.style.cssText = 'position:fixed;left:18px;top:60px;width:380px;z-index:300;background:var(--surface);border:1px solid var(--line);border-radius:26px;padding:18px 20px;box-shadow:0 18px 50px rgba(0,0,0,.2);direction:rtl;font-family:var(--font)';
    const rows = [['100', 'جوهري'], ['75', 'مهم'], ['50', 'جيد'], ['25', 'عابر'], ['0', 'خارج اهتمامي']];
    d.innerHTML = `<div style="font:800 17px var(--font);margin-bottom:4px">مستويات الاهتمام</div><div style="font:500 12.5px var(--font);color:var(--muted);margin-bottom:12px">عدّل النسبة والاسم لكل حلقة. المركز الأعلى نسبة.</div>` + rows.map(([pc, nm], k) => `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--line)"><span style="width:26px;height:26px;border-radius:50%;border:2px solid var(--ink);background:rgba(127,127,127,${.5 - k * .1});flex:none"></span><div style="width:84px;border:1.5px solid var(--line);border-radius:12px;padding:8px 10px;font:700 15px var(--font);display:flex;justify-content:space-between"><span>${pc}</span><span style="color:var(--muted)">%</span></div><div style="flex:1;border:1.5px solid var(--line);border-radius:12px;padding:8px 12px;font:600 15px var(--font)">${nm}</div></div>`).join('') + `<div style="display:flex;gap:8px;margin-top:12px"><span style="flex:1;text-align:center;padding:9px;border:1.5px solid var(--line);border-radius:12px;font:600 13px var(--font)">＋ حلقة</span><span style="flex:1;text-align:center;padding:9px;border:1.5px solid var(--line);border-radius:12px;font:600 13px var(--font)">إعادة الأصل</span></div>`;
    document.body.append(d);
  });
  await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/interest_panel.png' });
  await b.close();
})();
