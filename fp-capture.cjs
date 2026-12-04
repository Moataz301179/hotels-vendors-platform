const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const out = '/Users/Moatazi/hv-shots-after';
  fs.mkdirSync(out, {recursive:true});
  const base = 'http://localhost:3000';
  const browser = await chromium.launch({channel:'chrome'});
  async function shots(name, vp, mobile, scrolls, opts) {
    opts = opts || {};
    const ctx = await browser.newContext({viewport: vp, isMobile: !!mobile, hasTouch: !!mobile, reducedMotion: opts.rm ? 'reduce' : 'no-preference'});
    const page = await ctx.newPage();
    try {
      await page.goto(base + '/', {waitUntil:'domcontentloaded', timeout:60000});
      await page.waitForTimeout(7000);
      if (opts.rtl) {
        const btn = page.locator('button:has-text("AR"), button:has-text("العربية"), [aria-label*="Arabic" i], [aria-label*="عربي"]').first();
        if (await btn.count()) { await btn.click(); await page.waitForTimeout(2500); }
        console.log(name, 'dir =', await page.evaluate(() => document.documentElement.dir || 'none'));
      }
      for (const s of scrolls) {
        await page.evaluate(y => window.scrollTo(0, y), s);
        await page.waitForTimeout(1200);
        await page.screenshot({path: out + '/' + name + '-y' + s + '.png'});
        console.log('SHOT', name, s);
      }
    } catch (e) { console.log('ERR', name, e.message.slice(0,120)); }
    await ctx.close();
  }
  await shots('desktop1440', {width:1440,height:900}, false, [0,900,1800,2700,3600]);
  await shots('laptop1280', {width:1280,height:720}, false, [0,720,1440,2160,2880]);
  await shots('mobile390', {width:390,height:844}, true, [0,844,1688]);
  await shots('narrow320', {width:320,height:700}, true, [0,700]);
  await shots('rtl-desktop', {width:1280,height:720}, false, [0,720,1440], {rtl:true});
  await shots('rtl-mobile', {width:390,height:844}, true, [0,844], {rtl:true});
  await shots('rm-desktop', {width:1280,height:720}, false, [0,1440], {rm:true});
  await browser.close();
  fs.writeFileSync('/tmp/hv-shots.done', 'done');
  console.log('CAPTURE-DONE');
})().catch(e => { console.log('FATAL', e.message.slice(0,150)); try{require('fs').writeFileSync('/tmp/hv-shots.done','fatal')}catch(x){} process.exit(1); });
