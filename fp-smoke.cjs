const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  const page = await (await browser.newContext({viewport:{width:1280,height:720}})).newPage();
  await page.route(/clerk/i, r => r.abort());
  await page.goto('http://localhost:3000/', {waitUntil:'domcontentloaded', timeout:60000});
  await page.waitForTimeout(6000);
  const t = await page.title();
  const txt = await page.evaluate(() => document.body.innerText.slice(0,200));
  console.log('TITLE', t);
  console.log('TEXT', JSON.stringify(txt));
  await page.screenshot({path:'/Users/Moatazi/hv-shots-after/smoke.png'});
  await browser.close();
  console.log('SMOKE-DONE');
})().catch(e => { console.log('SMOKE-ERR', e.message.slice(0,200)); process.exit(1); });
