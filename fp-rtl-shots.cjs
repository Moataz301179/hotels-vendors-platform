const fs = require('fs');
const { chromium } = require('playwright');
(async () => {
  const cache = process.env.HOME + '/Library/Caches/ms-playwright';
  const dirs = fs.existsSync(cache) ? fs.readdirSync(cache) : [];
  let exe = null;
  for (const d of dirs) {
    const p1 = cache + '/' + d + '/chrome-mac/Chromium.app/Contents/MacOS/Chromium';
    const p2 = cache + '/' + d + '/chrome-mac/headless_shell';
    if (fs.existsSync(p1)) { exe = p1; break; }
    if (fs.existsSync(p2)) { exe = p2; break; }
  }
  console.log('EXE=' + exe + ' DIRS=' + dirs.join(','));
  const opts = exe ? { executablePath: exe } : {};
  const browser = await chromium.launch({channel:'chrome'});
  for (const mode of ['mobile', 'desktop']) {
    const vw = mode === 'mobile' ? 390 : 1280;
    const vh = mode === 'mobile' ? 844 : 720;
    const ys = mode === 'mobile' ? [0, 844, 1688] : [0, 720, 1440];
    const ctx = await browser.newContext({ viewport: { width: vw, height: vh } });
    await ctx.addInitScript(k => { try { localStorage.setItem(k, 'ar'); } catch (e) {} }, 'hv_locale');
    const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(4000);
    for (const y of ys) {
      if (y > 0) await page.evaluate(v => window.scrollTo(0, v), y);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: '/Users/Moatazi/hv-shots-after/rtl-' + mode + '-y' + y + '.png' });
    }
    const sample = await page.evaluate(() => (document.body.innerText || '').slice(0, 70));
    console.log('RTLDONE-' + mode + ' :: ' + sample.replace(/\n/g, ' '));
    await ctx.close();
  }
  await browser.close();
})().catch(e => { console.error('ERR ' + e.message); process.exit(1); });
