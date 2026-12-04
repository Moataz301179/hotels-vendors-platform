const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function run() {
  const out = path.join(process.cwd(), 'docs/design/frontpage/shots');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    executablePath: '/home/ocagent/.cache/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-linux64/chrome-headless-shell',
    args: ['--no-sandbox']
  });
  const base = process.env.BASE_URL || 'http://127.0.0.1:3015';

  async function snap(name, viewport, opts = {}) {
    const context = await browser.newContext({
      viewport,
      locale: opts.ar ? 'ar-EG' : 'en-US',
      reducedMotion: opts.reduced ? 'reduce' : 'no-preference',
    });
    await context.addInitScript((ar) => {
      localStorage.setItem('hv_locale', ar ? 'ar' : 'en');
      localStorage.setItem('hv_theme', 'light');
    }, !!opts.ar);
    const page = await context.newPage();
    await page.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForLoadState('load', { timeout: 60000 }).catch(() => {});
    await page.locator('[data-homepage]').first().waitFor({ timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1200);
    if (opts.action) await opts.action(page);
    await page.waitForTimeout(opts.wait || 600);
    await page.screenshot({ path: path.join(out, name), fullPage: !!opts.fullPage });
    await context.close();
    console.log('shot', name);
  }

  await snap('desktop-1280-hero-rest.png', { width: 1280, height: 800 });
  await snap('desktop-1280-hero-first-flip.png', { width: 1280, height: 800 }, {
    action: async (page) => { await page.mouse.wheel(0, 900); }
  });
  await snap('desktop-1280-stage-01.png', { width: 1280, height: 800 }, {
    action: async (page) => { await page.mouse.wheel(0, 1700); }
  });
  await snap('desktop-1280-stage-02.png', { width: 1280, height: 800 }, {
    action: async (page) => { await page.mouse.wheel(0, 2500); }
  });
  await snap('desktop-1280-stage-03.png', { width: 1280, height: 800 }, {
    action: async (page) => { await page.mouse.wheel(0, 3300); }
  });
  await snap('desktop-1280-stage-04.png', { width: 1280, height: 800 }, {
    action: async (page) => { await page.mouse.wheel(0, 4100); }
  });
  await snap('desktop-1280-stage-05.png', { width: 1280, height: 800 }, {
    action: async (page) => { await page.mouse.wheel(0, 4900); }
  });
  await snap('desktop-1280-exec-bottom.png', { width: 1280, height: 800 }, {
    action: async (page) => {
      await page.mouse.wheel(0, 1700);
      await page.waitForTimeout(400);
      await page.evaluate(() => {
        const el = document.querySelector('[class*="execApproval"]');
        if (el) el.scrollIntoView({ block: 'end' });
        const exec = document.querySelector('[class*="exec_"], [class*="exec"]');
        if (exec) exec.scrollTop = exec.scrollHeight;
      });
    },
    wait: 500,
  });
  await snap('desktop-1280-hovin.png', { width: 1280, height: 800 }, {
    action: async (page) => { await page.mouse.wheel(0, 5800); }
  });
  await snap('mobile-390-hero.png', { width: 390, height: 844 });
  await snap('mobile-390-exec-collapsed.png', { width: 390, height: 844 }, {
    action: async (page) => { await page.mouse.wheel(0, 750); }
  });
  await snap('mobile-390-exec-expanded.png', { width: 390, height: 844 }, {
    action: async (page) => {
      await page.mouse.wheel(0, 750);
      await page.waitForTimeout(400);
      const toggle = page.getByRole('button', { name: /Show details|عرض التفاصيل/ });
      await toggle.waitFor({ timeout: 15000 });
      await toggle.click();
    }
  });
  await snap('mobile-390-exec.png', { width: 390, height: 844 }, {
    action: async (page) => { await page.mouse.wheel(0, 750); }
  });
  await snap('mobile-390-stage.png', { width: 390, height: 844 }, {
    action: async (page) => { await page.mouse.wheel(0, 1700); }
  });
  await snap('mobile-390-hovin.png', { width: 390, height: 844 }, {
    action: async (page) => { await page.mouse.wheel(0, 4300); }
  });
  await snap('arabic-1280-hero.png', { width: 1280, height: 800 }, { ar: true });
  await snap('arabic-1280-exec-bottom.png', { width: 1280, height: 800 }, {
    ar: true,
    action: async (page) => {
      await page.mouse.wheel(0, 900);
      await page.waitForTimeout(400);
      await page.evaluate(() => {
        const el = document.querySelector('[class*="execApproval"]');
        if (el) el.scrollIntoView({ block: 'end' });
        const exec = Array.from(document.querySelectorAll('div')).find(d => d.className && String(d.className).includes('exec') && d.scrollHeight > d.clientHeight);
        if (exec) exec.scrollTop = exec.scrollHeight;
      });
    },
    wait: 500,
  });
  await snap('arabic-1280-exec.png', { width: 1280, height: 800 }, { ar: true, action: async (page) => { await page.mouse.wheel(0, 900); } });
  await snap('arabic-390-hero.png', { width: 390, height: 844 }, { ar: true });
  await snap('arabic-390-exec.png', { width: 390, height: 844 }, { ar: true, action: async (page) => { await page.mouse.wheel(0, 750); } });

  await browser.close();
}
run().catch((e) => { console.error(e); process.exit(1); });
