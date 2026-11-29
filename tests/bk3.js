const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:800}});
await ctx.addInitScript(()=>{window.claude={use:async n=>n==='downloads'?{save:async()=>{}}:null}; if(!localStorage.getItem('zakerati.firstSeen')) localStorage.setItem('zakerati.firstSeen', String(Date.now()-20*864e5));});
const p=await ctx.newPage();const url='file:///home/user/mind/src/zakerati.html';
await p.goto(url);await p.waitForTimeout(1500);await p.setInputFiles('#fileIn',['xm_test/deep.json','xm_test/flow.json']);
let seen=''; for(let i=0;i<14;i++){await p.waitForTimeout(500);const t=await p.locator('#toast').textContent();if(/نسخة احتياطية من خرائطك/.test(t))seen=t;}
console.log('reminder toast:',seen||'NONE');
await p.reload();let again='';for(let i=0;i<10;i++){await p.waitForTimeout(500);const t=await p.locator('#toast').textContent();if(/نسخة احتياطية من خرائطك/.test(t))again=t;}
console.log('second load same day:',again||'none (good)');await b.close();})();
