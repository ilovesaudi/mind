// mockup: a link shown as a web card inside the node (big card / compact card) + the «شكل الرابط» choice in the link tool
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const IMG = process.env.OG_IMG; const og = 'data:image/jpeg;base64,' + fs.readFileSync(IMG).toString('base64');
const LINK = '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>';
const CSS = `<style>
.lc{position:fixed;z-index:30;box-sizing:border-box;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:14px;overflow:hidden;box-shadow:0 6px 22px rgba(0,0,0,.18);direction:rtl;font-family:var(--font);text-align:start}
.lc img{display:block;width:100%;aspect-ratio:1200/630;object-fit:cover;background:#111}
.lc .b{padding:9px 12px 10px}.lc h6{margin:0;font-size:15px;font-weight:700;line-height:1.35}.lc p{margin:3px 0 0;font-size:12.5px;color:var(--muted);line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.lc .f{display:flex;align-items:center;gap:6px;margin-top:8px;font-size:12px;color:var(--muted);direction:ltr}.lc .f svg{margin-inline-start:auto;color:var(--accent)}
.lc.sm{display:flex;align-items:stretch;border-radius:12px}.lc.sm img{width:76px;height:auto;aspect-ratio:auto;flex:none}.lc.sm .b{padding:8px 10px;min-width:0}.lc.sm h6{font-size:14px}.lc.sm .f{margin-top:4px}
.cap{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:60;background:var(--ink);color:var(--bg);font:600 15px var(--font);padding:10px 16px;border-radius:14px;direction:rtl;max-width:92%;text-align:center;line-height:1.6}
.seg{display:flex;gap:6px;margin:12px 0 4px}.seg b{flex:1;text-align:center;padding:10px 4px;border:1px solid var(--line);border-radius:12px;font:600 13.5px var(--font);background:var(--bg)}.seg b.on{background:var(--accent);border-color:var(--accent);color:#fff}
.sgh{margin:14px 2px 0;font:700 13px var(--font);color:var(--muted)}.sgn{margin:8px 2px 0;font:12.5px/1.6 var(--font);color:var(--muted)}
</style>`;
const TREE = { id: 'root', text: 'تطبيق الإذان', children: [
  { id: 'a1', text: 'الميزات', children: [{ id: 'a2', text: 'مواقيت الصلاة', children: [] }, { id: 'a3', text: 'اتجاه القبلة', children: [] }] },
  { id: 'b1', text: 'التحميل', children: [{ id: 'lk', text: 'موقع التطبيق', link: 'https://adhan.qatif.link/', desc: 'أذان .. وعبادة وأكثر', children: [] }] },
  { id: 'c1', text: 'الدعم', children: [{ id: 'c2', text: 'تواصل معنا', children: [] }] }] };
(async () => {
  const b = await chromium.launch(); const url = 'file://' + path.resolve(__dirname, '../src/zakerati.html') + '#edit'; const shots = [];
  const open = async () => {
    const c = await b.newContext({ viewport: { width: 820, height: 1000 }, deviceScaleFactor: 1.2, hasTouch: true }); const p = await c.newPage(); await p.goto(url); await p.waitForTimeout(1500);
    await p.evaluate(T => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; m.tree = T; m.title = T.text; m.template = 'radial'; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); sessionStorage.setItem('zakerati.view', 'map'); }, TREE);
    await p.reload(); await p.waitForTimeout(1500); await p.click('#bFit'); await p.waitForTimeout(900); await p.mouse.move(450, 820); await p.mouse.down(); await p.mouse.move(300, 820, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(400); await p.addStyleTag({ content: '#hint,#toast{display:none!important}' }); return p;
  };
  const card = (p, small) => p.evaluate(({ CSS, og, LINK, small }) => {
    document.body.insertAdjacentHTML('beforeend', CSS);
    const el = [...document.querySelectorAll('#nodes .tn')].find(e => /موقع التطبيق/.test(e.textContent)); const r = el.getBoundingClientRect(); el.style.visibility = 'hidden';
    const w = small ? 250 : 236, d = document.createElement('div'); d.className = 'lc' + (small ? ' sm' : '');
    const ic = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${LINK}</svg>`;
    d.innerHTML = `<img src="${og}" alt=""><div class="b"><h6>تطبيق الأذان</h6><p>أذان .. وعبادة وأكثر</p><div class="f"><span>adhan.qatif.link</span>${ic}</div></div>`;
    d.style.width = w + 'px'; document.body.appendChild(d); const h = d.offsetHeight;
    d.style.left = Math.round(r.left + r.width / 2 - w / 2) + 'px'; d.style.top = Math.round(r.top + r.height / 2 - h / 2) + 'px';
    const n = document.createElement('div'); n.className = 'cap'; n.textContent = small ? 'بطاقة صغيرة: صورة جانبية وسطر عنوان' : 'بطاقة كبيرة: صورة وعنوان ووصف والنطاق'; document.body.appendChild(n);
  }, { CSS, og, LINK, small });
  let p = await open(); await card(p, false); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/lc1.png' }); shots.push('/tmp/lc1.png'); await p.close();
  p = await open(); await card(p, true); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/lc2.png' }); shots.push('/tmp/lc2.png'); await p.close();
  p = await open();
  await p.locator('#nodes .tn').filter({ hasText: 'موقع التطبيق' }).first().click(); await p.waitForTimeout(250); await p.click('#bTools'); await p.waitForTimeout(500); await p.click('[data-tool="link"]'); await p.waitForTimeout(400);
  await p.evaluate(({ CSS }) => { document.body.insertAdjacentHTML('beforeend', CSS); const ed = document.querySelector('#toolEd'); const row = ed.querySelector('.srow');
    row.insertAdjacentHTML('afterend', `<div class="sgh">شكل الرابط</div><div class="seg"><b>أيقونة</b><b class="on">بطاقة كبيرة</b><b>بطاقة صغيرة</b></div><div class="sgn">البطاقة تأخذ <b>الصورة</b> من صورة العقدة، و<b>العنوان</b> من نصها، و<b>الوصف</b> من حقل الوصف، وتعرض النطاق في أسفلها. لمسها يفتح الموقع.</div>`);
    const n = document.createElement('div'); n.className = 'cap'; n.textContent = 'اختيار الشكل من أداة «رابط»'; document.body.appendChild(n); }, { CSS });
  await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/lc3.png' }); shots.push('/tmp/lc3.png'); await p.close(); await b.close();
  const html = `<body style="margin:0;background:#E9ECF2;padding:16px;display:flex;gap:14px;justify-content:center">${shots.map(f => `<img src="file://${f}" style="width:520px;border-radius:14px;box-shadow:0 4px 20px rgba(0,0,0,.2)">`).join('')}</body>`;
  fs.writeFileSync('/tmp/lc_all.html', html);
  const b2 = await chromium.launch(); const c2 = await b2.newContext({ viewport: { width: 1640, height: 700 } }); const p2 = await c2.newPage(); await p2.goto('file:///tmp/lc_all.html'); await p2.waitForTimeout(700); await p2.screenshot({ path: '/tmp/linkcard_mock.png' }); await b2.close();
})();
