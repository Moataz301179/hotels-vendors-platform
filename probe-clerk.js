// Probe: does the identity provider's sign-up form mount on /register/supplier?
// Runs against the live release (3008) and the candidate (3011) and prints both.
const { chromium } = require('playwright');

async function probe(base) {
  const browser = await chromium.launch({ executablePath: '/root/.cache/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-linux64/chrome-headless-shell' });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const out = { base, startedAt: new Date().toISOString() };
  try {
    const resp = await page.goto(base + '/register/supplier', { waitUntil: 'domcontentloaded', timeout: 30000 });
    out.status = resp ? resp.status() : null;
    out.landedOn = page.url();
    out.anonymousNotRedirected = page.url().includes('/register/supplier');

    // Walk to the account screen the way a supplier does.
    await page.getByRole('button', { name: 'Start' }).click();
    await page.getByRole('textbox', { name: 'Company name' }).fill('ZZ TEST - INSTINCT LANE PROBE');
    await page.getByRole('textbox', { name: /Tax ID/ }).fill('TEST-PROBE-20261206');
    await page.getByRole('textbox', { name: 'Position' }).fill('Test contact');
    await page.getByRole('textbox', { name: 'City' }).fill('Cairo');
    await page.getByRole('textbox', { name: 'Governorate' }).fill('Cairo');
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Yes, I can sign' }).click();
    await page.waitForTimeout(3000);

    out.accountScreen = await page.evaluate(() => ({
      heading: document.querySelector('h2, h1')?.textContent?.trim() ?? null,
      clerkElements: document.querySelectorAll('[class*=cl-]').length,
      iframes: document.querySelectorAll('iframe').length,
      signUpRoots: document.querySelectorAll('#cl-signUp, .cl-signUp-root, .cl-rootBox').length,
      emailInputs: document.querySelectorAll('input[type=email], input[name=identifier], input[name=emailAddress]').length,
      passwordInputs: document.querySelectorAll('input[type=password]').length,
      clerkGlobal: typeof window.Clerk,
    }));
  } catch (err) {
    out.error = String(err).slice(0, 300);
  }
  await browser.close();
  return out;
}

(async () => {
  for (const base of process.argv.slice(2)) {
    const r = await probe(base);
    console.log(JSON.stringify(r, null, 2));
  }
})();
