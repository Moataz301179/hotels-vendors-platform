import { chromium } from 'playwright';
import fs from 'node:fs';
const base=process.env.OC_BASE_URL||'http://localhost:3118';
const out=process.env.OC_OUT||'docs/deploy-evidence/oc-step8c';
fs.mkdirSync(out,{recursive:true});
function assert(c,m){if(!c)throw new Error(m)}
(async()=>{
 const browser=await chromium.launch({executablePath: process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true});
 for (const vp of [{w:1440,h:900,s:'desktop'},{w:390,h:844,s:'mobile'}]) {
  const context=await browser.newContext({viewport:{width:vp.w,height:vp.h}});
  const page=await context.newPage();
  await page.goto(base+'/dev-login',{waitUntil:'domcontentloaded',timeout:45000});
  await page.fill('#dev-key','oc-demo-local-key');
  await page.check('input[name="role"][value="RECEIVING_CLERK"]');
  const btn=page.locator('button:has-text("Open workspace")');
  if(await btn.isDisabled()){await page.fill('#dev-key',''); await page.type('#dev-key','oc-demo-local-key');}
  await btn.click({timeout:15000}); await page.waitForTimeout(2000);
  const resp=await page.goto(base+'/invoices',{waitUntil:'domcontentloaded',timeout:45000});
  await page.waitForTimeout(2500);
  const body=await page.locator('body').innerText().catch(()=>'');
  const status=resp?.status()??0;
  const file=`${out}/receiving-clerk-invoices-blocked-${vp.s}.${'png'}`;
  await page.screenshot({path:file, fullPage:true});
  fs.writeFileSync(file+'.txt',`status=${status}\nurl=${page.url()}\n\n${body.slice(0,4000)}`);
  assert(status<400, 'bad status');
  assert(body.includes('Invoices not available for receiving clerk'), 'missing block message');
  assert(!/EGP\s*\d|Total|Three-way match/i.test(body), 'financial content leaked');
  console.log('ok',vp.s,status);
  await context.close();
 }
 await browser.close();
})();
