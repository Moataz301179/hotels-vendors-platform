import { chromium } from 'playwright';
import fs from 'node:fs';
const base = process.env.OC_BASE_URL || 'http://localhost:3118';
const out = process.env.OC_OUT || 'docs/deploy-evidence/oc-step8c';
fs.mkdirSync(out,{recursive:true});
function assert(c,m){if(!c) throw new Error(m)}
(async()=>{
 const browser=await chromium.launch({executablePath: process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:900}});
 const page=await context.newPage();
 // login as admin in local demo
 await page.goto(base+'/dev-login',{waitUntil:'domcontentloaded',timeout:45000});
 await page.fill('#dev-key','oc-demo-local-key');
 await page.check('input[name="role"][value="ADMIN"]');
 const btn=page.locator('button:has-text("Open workspace")');
 if(await btn.isDisabled()){await page.fill('#dev-key',''); await page.type('#dev-key','oc-demo-local-key');}
 await btn.click({timeout:15000}); await page.waitForTimeout(2000);
 const resp = await page.goto(base+'/this-route-does-not-exist-oc', {waitUntil:'domcontentloaded',timeout:45000});
 await page.waitForTimeout(2000);
 const body = await page.locator('body').innerText().catch(()=>'');
 const status = resp?.status() ?? 0;
 await page.screenshot({path:`${out}/unknown-route-desktop.png`, fullPage:true});
 fs.writeFileSync(`${out}/unknown-route-desktop.txt`, `status=${status}\nurl=${page.url()}\n\n${body.slice(0,4000)}`);
 assert(status === 404 || status === 200, `unexpected status ${status}`); // Next may return 200 with not-found UI in dev sometimes; prefer 404 but check content
 assert(body.includes('Page not found') || body.includes('This route is not available'), 'missing not-found content');
 assert(!body.includes("This page couldn’t load") && !body.includes('Application error'), 'crash/error screen');
 console.log('ok', status, page.url());
 await browser.close();
})();
