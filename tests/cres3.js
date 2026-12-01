const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1000, height: 520 } })).newPage();
  await p.goto('file://' + require('path').resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(2300);
  const seed = async (mst) => { await p.evaluate(m0 => { let l = JSON.parse(localStorage.getItem('zakerati.v2.local')); const m = l.maps[l.current]; const k = (id, text, children = []) => ({ id, text, time: '', desc: '', children });
    m.tree = k('root', 'الميزانية', [k('a', '=120+30'), k('b', 'مصروف = 460+575*2 ريال'), k('c', 'إيجار = 500')]); if (m0) m.tree.mst = m0; localStorage.setItem('zakerati.v2.local', JSON.stringify(l)); }, mst); await p.reload(); await p.waitForTimeout(2500); };
  await seed(null); await p.screenshot({ path: '/tmp/c_off.png' });
  await seed({ cr: 1, cf: 1 }); await p.screenshot({ path: '/tmp/c_f.png' });
  await b.close();
})();
