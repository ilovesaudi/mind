// helpers for the three panels: open every collapsible section / pick a tool card
exports.openAll = async p => { await p.evaluate(() => document.querySelectorAll('#styBody .acc:not(.open) .ah').forEach(b => b.click())); await p.waitForTimeout(150); };
exports.tool = async (p, k) => { if (!(await p.locator(`[data-tool="${k}"].on`).count())) await p.click(`[data-tool="${k}"]`); await p.waitForTimeout(250); };
