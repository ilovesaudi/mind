// real screenshots of sub-maps: library, node badge, path bar, tools card
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1.2, isMobile: true, hasTouch: true }); const p = await c.newPage(); p.on('dialog', d => d.accept());
  await p.goto('file://' + path.resolve(__dirname, '../site/index.html') + '#edit'); await p.waitForTimeout(1800); await p.addStyleTag({ content: '#hint,#toast{display:none!important}' });
  const mk = async (i) => { await p.tap(`#nodes .tn.lv1 >> nth=${i}`); await p.waitForTimeout(200); await p.tap('#bTools'); await p.waitForTimeout(300); if (!(await p.locator('[data-subnew]').count())) await p.tap('[data-tool="sub"]'); await p.waitForTimeout(200); await p.tap('[data-subnew]'); await p.waitForTimeout(600); };
  await mk(0);
  await p.tap('#nodes .tn.lv0'); await p.keyboard.press('Enter'); await p.keyboard.type('تحليل السوق'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); await p.keyboard.press('Tab'); await p.keyboard.type('المنافسون'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  await p.tap('#nodes .tn.lv0'); await p.tap('#bTools'); await p.waitForTimeout(300); if (!(await p.locator('[data-subnew]').count())) await p.tap('[data-tool="sub"]'); await p.tap('[data-subnew]'); await p.waitForTimeout(600);
  await p.tap('#nodes .tn.lv0'); await p.keyboard.press('Enter'); await p.keyboard.type('الربع الأول'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  await p.screenshot({ path: '/tmp/ss_path.png' });
  await p.tap('#nbBack'); await p.waitForTimeout(500); await p.tap('#nbBack'); await p.waitForTimeout(700);
  await p.tap('#nodes .tn.lv1 >> nth=1'); await p.waitForTimeout(200); await p.tap('#bTools'); await p.waitForTimeout(300); await p.tap('[data-tool="sub"]'); await p.waitForTimeout(300);
  await p.screenshot({ path: '/tmp/ss_tools.png' });
  await p.tap('#xSty').catch(() => {}); await p.mouse.click(400, 1100).catch(() => {}); await p.waitForTimeout(400);
  await p.screenshot({ path: '/tmp/ss_badge.png' });
  await p.tap('#bMenu'); await p.waitForTimeout(250); await p.tap('#mLib'); await p.waitForTimeout(700);
  await p.screenshot({ path: '/tmp/ss_lib.png' });
  await b.close();
})();
