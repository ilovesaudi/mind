const { chromium } = require('playwright'); const fs=require('fs');
(async () => {
  const list = (process.argv[2]||'radial').split(',');
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1100,height:800}});
  for (const t of list) {
    fs.writeFileSync(`svgout/${t}.html`, `<body style="margin:0;background:#ddd"><img style="max-width:1100px;max-height:800px;display:block;margin:auto" src="${t}.svg">`);
    await p.goto('file://'+require('path').resolve(__dirname,'svgout')+'/'+t+'.html'); await p.waitForTimeout(700); await p.screenshot({path:`svgout/${t}-svg.png`});
  }
  await b.close();
})();
