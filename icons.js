const { chromium } = require('playwright'); const fs=require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({deviceScaleFactor:1});
  const mark = '<g fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><path d="M15 15 8.5 9M15 15l6.5-6M15 15v7.5"/></g><circle cx="15" cy="15" r="3.4" fill="#fff"/><circle cx="8" cy="8.5" r="2" fill="#fff"/><circle cx="22" cy="8.5" r="2" fill="#fff"/><circle cx="15" cy="23" r="2" fill="#fff"/>';
  const make = async (name, size, kind) => {
    const svg = kind==='any' ? `<rect width="30" height="30" rx="9" fill="#0F1115"/>${mark}` : kind==='square' ? `<rect width="30" height="30" fill="#0F1115"/>${mark}` : `<rect width="30" height="30" fill="#0F1115"/><g transform="translate(6 6) scale(.6)">${mark}</g>`;
    await p.setViewportSize({width:size,height:size});
    await p.setContent(`<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30" width="${size}" height="${size}" style="display:block">${svg}</svg></body>`);
    await p.screenshot({path:`site/${name}`, omitBackground:true, clip:{x:0,y:0,width:size,height:size}});
  };
  await make('icon-192.png',192,'any'); await make('icon-512.png',512,'any'); await make('icon-180.png',180,'square'); await make('icon-maskable-512.png',512,'mask');
  await b.close(); console.log(fs.readdirSync('site_build').join(' '));
})();
