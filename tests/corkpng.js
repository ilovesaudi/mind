const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => { window.__saves = []; window.claude = { use: async n => n === 'downloads' ? { save: async o => { const d = o.data; let b64; if (d instanceof Blob) { const u = new Uint8Array(await d.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); b64 = btoa(s); } else b64 = btoa(unescape(encodeURIComponent(d))); window.__saves.push({ name: o.filename, b64 }); } } : null }; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../src/zakerati.html') + '#edit'); await p.waitForTimeout(2300);
  await p.evaluate(() => { let k = 0; const id = () => 'n' + (k++) + Math.random().toString(36).slice(2, 5); const mk = (t, kids) => ({ id: id(), text: t, time: '', desc: '', children: (kids || []).map(x => mk(x)) });
    const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.template = 'cork'; m.tree = { id: 'root', text: 'الافكار والبرامج', time: '', desc: '', mst: { po: 'p' }, children: [mk('موقع ذاكرتي', ['نجاح بنسبة 90%']), mk('تطبيق تبويب', ['اسم التطبيق', 'درج Daraj']), mk('نشرة المتاجر'), mk('العوامية هذا الاسبوع', ['فكرة مؤجلة'])] }; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(2300);
  await p.click('#bMenu'); await p.click('#mExp'); await p.waitForTimeout(300); await p.click('[data-exp="png"]'); await p.waitForFunction(() => window.__saves.length >= 1, null, { timeout: 40000 });
  const sv = await p.evaluate(() => window.__saves[0]); fs.writeFileSync('/tmp/cork-export.png', Buffer.from(sv.b64, 'base64')); console.log(sv.name, errs.join('') || 'no errors'); await b.close();
})();
