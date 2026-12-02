// share by link: owner creates / protects / stops a link; a visitor opens it read-only (Firebase is mocked with an in-memory store)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(); const base = 'file://' + path.resolve(__dirname, '../site/index.html');
  const store = new Map(); let bad = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) bad++; };
  const mk = async (ctxOpt, user) => {
    const c = await b.newContext(ctxOpt); const p = await c.newPage(); p.on('pageerror', e => { console.log('PAGEERR', e.message); bad++; });
    await p.exposeFunction('__sget', id => store.has(id) ? JSON.stringify(store.get(id)) : null); await p.exposeFunction('__sset', (id, d) => { store.set(id, JSON.parse(d)); }); await p.exposeFunction('__sdel', id => { store.delete(id); });
    await p.addInitScript(u => { window.__fb = { enabled: true, user: () => u, shareGet: async id => { const r = await window.__sget(id); if (!r) throw Object.assign(new Error('x'), { code: 'permission-denied' }); return JSON.parse(r); }, shareSet: async (id, d) => { await window.__sset(id, JSON.stringify(d)); }, shareDelete: async id => { await window.__sdel(id); } }; }, user);
    return p;
  };
  const owner = await mk({ viewport: { width: 1180, height: 820 } }, { uid: 'u1' });
  await owner.goto(base + '#edit'); await owner.waitForTimeout(2200);
  await owner.evaluate(() => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, ch = [], x = {}) => Object.assign({ id, text, time: '', desc: '', children: ch }, x);
    m.template = 'radial'; m.title = 'خطة رحلة الصيف'; m.tree = k('root', 'خطة رحلة الصيف', [k('a', 'الحجوزات', [k('a1', 'الطيران', [], { note: 'سري: الرحلة رقم 77' }), k('a2', 'الفندق', [], { link: 'https://example.com/hotel' })]), k('b', 'الميزانية'), k('c', 'الأماكن')]); localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); });
  await owner.reload(); await owner.waitForTimeout(2500);
  // 1) create
  await owner.click('#bMenu'); await owner.click('#mShare'); await owner.waitForSelector('#shOn');
  await owner.click('#shOn'); await owner.waitForSelector('#shLink');
  const link = await owner.inputValue('#shLink'); const id = (/#s\/(.+)$/.exec(link) || [])[1];
  ok(id && id.length >= 16, 'link created ' + link.slice(-24)); ok(store.size === 1 && store.get(id).owner === 'u1' && !store.get(id).enc, 'document stored, no password');
  ok(/الرحلة رقم 77/.test(store.get(id).p), 'notes included by default');
  { const d = store.get(id); ok(/رحلة الصيف/.test(d.ti) && /عقدة/.test(d.ds), 'preview name + description published'); require('fs').writeFileSync('/tmp/share_thumb.jpg', Buffer.from(d.th, 'base64')); ok(d.th && d.th.startsWith('/9j/') && d.th.length > 2000, 'thumbnail is a JPEG (' + Math.round(d.th.length / 1024) + 'KB b64)'); }
  await owner.screenshot({ path: '/tmp/share_sheet_real.png' });
  // 2) hide notes + live toggle
  await owner.click('[data-shh="n"]'); await owner.waitForTimeout(300);
  ok(!/الرحلة رقم 77/.test(store.get(id).p) && /الطيران/.test(store.get(id).p), 'hiding notes removes them from the published copy');
  ok(!store.get(id).th, 'thumbnail dropped while notes are hidden'); await owner.click('[data-shh="n"]'); await owner.waitForTimeout(1500); ok(!!store.get(id).th, 'thumbnail back when notes shown again');
  await owner.click('[data-shp="nm"]'); await owner.waitForTimeout(1500); ok(!store.get(id).ti, 'name switch off removes the title from the card'); await owner.click('[data-shp="nm"]'); await owner.waitForTimeout(1500);
  await owner.click('[data-shh="n"]'); await owner.waitForTimeout(1500);
  await owner.click('[data-shmode="1"]'); await owner.waitForTimeout(300); ok(store.get(id).live === 1, 'live mode flag');
  // 3) password
  await owner.fill('#shPw', 'ab'); await owner.click('[data-shpw]'); await owner.waitForTimeout(200); ok(!store.get(id).enc, 'short password refused');
  await owner.fill('#shPw', 'sirr1234'); await owner.click('[data-shpw]'); await owner.waitForTimeout(1500);
  ok(!store.get(id).ti && !store.get(id).th && !store.get(id).ds, 'password: no title, description or thumbnail in the card data');
  const d1 = store.get(id); ok(d1.enc && d1.enc.s && d1.enc.i && !/الطيران|رحلة/.test(d1.p), 'password: ciphertext only, title not readable');
  await owner.screenshot({ path: '/tmp/share_sheet_pw.png' });
  // expiry
  await owner.selectOption('#shEx', '7'); await owner.waitForTimeout(1200); ok(store.get(id).exp > Date.now() + 6 * 864e5, 'expiry set');
  // live edit goes out
  await owner.click('#xShare'); await owner.waitForTimeout(500);
  await owner.evaluate(() => { document.querySelector('#bFold'); });
  // 4) viewer, wrong then right password
  const vw = await mk({ viewport: { width: 400, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, null);
  await vw.goto(base + '#s/' + id); await vw.waitForSelector('#vpw');
  await vw.screenshot({ path: '/tmp/share_gate.png' });
  await vw.fill('#vpw', 'wrong'); await vw.press('#vpw', 'Enter'); await vw.waitForFunction(() => /غير صحيحة/.test(document.querySelector('#vpe').textContent), null, { timeout: 8000 }); ok(true, 'wrong password rejected');
  await vw.fill('#vpw', 'sirr1234'); await vw.press('#vpw', 'Enter'); await vw.waitForSelector('#vgate', { state: 'hidden', timeout: 8000 }); await vw.waitForTimeout(800);
  ok(/رحلة الصيف/.test(await vw.textContent('#vTitle')), 'opens with the right password');
  ok((await vw.locator('#nodes [data-id]').count()) >= 5, 'nodes drawn');
  const keys = await vw.evaluate(() => Object.keys(localStorage).filter(k => /zakerati\.v2/.test(k))); ok(!keys.length, 'viewer wrote no library to the device');
  const top = await vw.locator('.top').isVisible(), dock = await vw.locator('#dock').isVisible(); ok(!top && !dock, 'editing chrome hidden');
  const node = vw.locator('#nodes [data-id]', { hasText: 'الفندق' }).first(); await node.dblclick(); await vw.waitForTimeout(400);
  ok(!(await vw.locator('[contenteditable="true"]').count()), 'double tap does not start editing'); ok(!/الرحلة رقم 77/.test(await vw.content()), 'hidden note is not in the page');
  await vw.screenshot({ path: '/tmp/share_view_real.png' });
  // 5) copy to my maps
  await Promise.all([vw.waitForNavigation().catch(() => {}), vw.click('#vCopy')]); await vw.waitForTimeout(3200);
  const mine = await vw.evaluate(() => { const l = JSON.parse(localStorage.getItem('zakerati.v2.local') || 'null'); return l ? Object.values(l.maps).map(m => m.title) : []; });
  ok(mine.some(t => /رحلة الصيف/.test(t)), 'copied into my maps: ' + JSON.stringify(mine));
  // 6) no password -> opens directly
  await owner.evaluate(() => {}); await owner.click('#bMenu'); await owner.click('#mShare'); await owner.waitForSelector('[data-shpwx]'); await owner.click('[data-shpwx]'); await owner.waitForTimeout(600); ok(!store.get(id).enc, 'password removed');
  const v2 = await mk({ viewport: { width: 400, height: 780 } }, null); await v2.goto(base + '#s/' + id); await v2.waitForSelector('#vbar:not([hidden])', { timeout: 8000 }); ok(true, 'opens straight without a password');
  // 7) stop sharing
  await owner.click('#shOff'); await owner.click('#shOff'); await owner.waitForTimeout(600); ok(store.size === 0, 'stopping deletes the document');
  const v3 = await mk({ viewport: { width: 400, height: 780 } }, null); await v3.goto(base + '#s/' + id); await v3.waitForTimeout(1500); ok(/غير متاح/.test(await v3.textContent('#vgate')), 'dead link says unavailable');
  await b.close(); console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
