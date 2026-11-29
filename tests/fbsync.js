// Account + sync against the Firebase emulators (auth 9099, firestore 8080) with the real security rules.
// Start first: firebase emulators:start --only auth,firestore --project demo-mind   and   node serve.js <built site with a test config> 8098 --emu
const { chromium } = require('playwright');
const CFG = { apiKey: 'fake', projectId: 'demo-mind', authDomain: 'localhost', useEmulator: true };
const URL = 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const mk = async name => { const ctx = await b.newContext({ viewport: { width: 1100, height: 760 } }); await ctx.addInitScript(c => { window.__FB_CFG = c; }, CFG);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ' ' + e.message)); p.on('console', m => { const t = m.text(); if (m.type() === 'error' || /Content Security Policy/i.test(t)) errs.push(name + ' ' + t.slice(0, 200)); }); return { ctx, p }; };
  const lib = p => p.evaluate(() => { const l = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /^zakerati\.v2\./.test(k) && !/local$/.test(k)) || 'zakerati.v2.local')); return Object.values(l.maps).map(m => m.title); });
  const A = await mk('A'); await A.p.goto(URL); await A.p.waitForTimeout(2500);
  ok(await A.p.evaluate(() => !!(window.__fb && window.__fb.enabled)), 'A: firebase adapter enabled');
  // make a map before signing in (anonymous/local), then sign in
  await A.p.click('#bBrand'); await A.p.waitForTimeout(400);
  ok(await A.p.locator('#libSignIn').count() === 1, 'A: sign-in button shown when logged out');
  await A.p.keyboard.press('Escape'); await A.p.waitForTimeout(300);
  await A.p.evaluate(() => window.__fb.testSignIn('ali@example.com', 'علي')); await A.p.reload(); await A.p.waitForTimeout(4000);
  await A.p.click('#bBrand'); await A.p.waitForTimeout(500);
  console.log('A account header:', await A.p.evaluate(() => (document.querySelector('.acct') || {}).textContent));
  ok(await A.p.locator('#libSignOut').count() === 1, 'A: signed in, sign-out button shown'); await A.p.keyboard.press('Escape'); await A.p.waitForTimeout(400);
  const t0 = await lib(A.p); console.log('A maps:', JSON.stringify(t0));
  const uid = await A.p.evaluate(() => window.__fb.user().uid);
  // device B, same account: should receive A's maps
  const B = await mk('B'); await B.p.goto(URL); await B.p.waitForTimeout(2000);
  await B.p.evaluate(() => window.__fb.testSignIn('ali@example.com', 'علي')); await B.p.reload(); await B.p.waitForTimeout(5000);
  const tB = await lib(B.p); console.log('B maps:', JSON.stringify(tB));
  ok(tB.length >= 1 && t0.every(t => tB.includes(t)), 'B receives the maps of A through Firestore');
  // edit on B -> A sees it live
  await B.p.evaluate(() => { document.querySelector('#bBrand'); });
  const idB = await B.p.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /^zakerati\.v2\./.test(k) && !/local$/.test(k)))).current);
  await B.p.locator('.tn.lv0 .t').first().dblclick({ force: true }); await B.p.waitForTimeout(300); await B.p.keyboard.press('Control+a'); await B.p.keyboard.type('عنوان من B'); await B.p.keyboard.press('Enter'); await B.p.waitForTimeout(4000);
  const tA = await lib(A.p); console.log('A maps after B edit:', JSON.stringify(tA));
  ok(tA.includes('عنوان من B'), 'A sees B\'s edit in real time');
  // security rules: other user cannot read; owner can
  const tok1 = await A.p.evaluate(() => window.__fb.user().getIdToken());
  const C = await mk('C'); await C.p.goto(URL); await C.p.waitForTimeout(1500); await C.p.evaluate(() => window.__fb.testSignIn('eve@example.com', 'eve')); const tok2 = await C.p.evaluate(() => window.__fb.user().getIdToken());
  const rest = async (tok, path) => (await fetch(`http://127.0.0.1:8080/v1/projects/demo-mind/databases/(default)/documents/${path}`, { headers: tok ? { Authorization: 'Bearer ' + tok } : {} })).status;
  ok(await rest(tok1, `users/${uid}/maps`) === 200, 'owner can read own maps (REST)');
  ok(await rest(tok2, `users/${uid}/maps`) === 403, 'other user is denied (403)');
  ok(await rest('', `users/${uid}/maps`) === 403, 'anonymous is denied (403)');
  // offline edit then back online
  await A.ctx.setOffline(true); await A.p.waitForTimeout(500);
  await A.p.locator('.tn.lv0 .t').first().dblclick({ force: true }); await A.p.waitForTimeout(300); await A.p.keyboard.press('Control+a'); await A.p.keyboard.type('تعديل دون اتصال'); await A.p.keyboard.press('Enter'); await A.p.waitForTimeout(1500);
  await A.ctx.setOffline(false); await A.p.evaluate(() => window.dispatchEvent(new Event('online'))); await A.p.waitForTimeout(6000);
  const tB2 = await lib(B.p); console.log('B maps after A offline edit:', JSON.stringify(tB2));
  ok(tB2.includes('تعديل دون اتصال'), 'offline edit on A reaches B after reconnect');
  // sign out
  await A.p.click('#bBrand'); await A.p.waitForTimeout(400); A.p.once('dialog', d => d.accept()); await A.p.click('#libSignOut'); await A.p.waitForTimeout(3500);
  await A.p.click('#bBrand'); await A.p.waitForTimeout(400);
  ok(await A.p.locator('#libSignIn').count() === 1, 'A: after sign-out the sign-in button returns');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
