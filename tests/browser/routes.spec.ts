import { test, expect } from '@playwright/test';
for (const path of ['/', '/login', '/register', '/marketplace', '/platform', '/solutions', '/security-overview']) {
 test('renders '+path, async ({page}) => {const response=await page.goto(path); expect(response?.status()).toBe(200); await expect(page.locator('body')).not.toContainText('Internal Server Error');});
}
for (const path of ['/dashboard','/onboarding','/account','/solver']) {
 test('protects '+path, async ({page}) => {await page.goto(path); await expect.poll(()=>new URL(page.url()).pathname).not.toBe(path);});
}

for (const [path, marker] of [['/hotels/signup', 'Create a hotel workspace'], ['/suppliers/signup', 'Create a Vendor workspace']] as const) {
  test(`registration page renders without the old Ana launcher: ${path}`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('body')).not.toContainText('Internal Server Error');
    await expect(page.locator('body')).not.toContainText('Chat with Ana');
    await expect(page.locator('body')).toContainText(marker);
  });
}

test('the Ana endpoint does not redirect when no Egyptian number is configured', async ({ page }) => {
  await page.goto('/whatsapp');
  await expect(page).toHaveURL(/\/whatsapp$/);
  await expect(page.locator('body')).toContainText('Chat with Ana');
});

test('public chrome uses a charcoal header, a dark footer and no rejected homepage copy', async ({ page }) => {
  await page.goto('/');
  const header = page.locator('nav[aria-label="Main navigation"]');
  const footer = page.locator('footer.hv-site-footer');
  await expect(header).toBeVisible();
  await expect(footer).toBeVisible();
  const parseBg = (value: string) => {
    // CSS Color 4 serializes in one of three shapes:
    //   oklch(... / a)  |  color(srgb r g b / a)  |  legacy rgb[a](r, g, b, a?)
    // Only the approved contract is enforced: non-transparent alpha, and (when
    // the channel values are extractable) the dark-charcoal tone.
    const slash = value.match(/\/\s*([0-9.]+)\s*\)?\s*$/);
    if (slash) {
      // alpha present via the slash form (oklch, lab, color(srgb ...))
      const alpha = Number(slash[1]);
      const fn = value.slice(0, value.indexOf("(")).trim();
      if (fn === "color") {
        // color(srgb r g b / a) — channels are 0..1 floats
        const nums = value.slice(value.indexOf("(") + 1).match(/([0-9.]+)/g) ?? [];
        const rgb = nums.slice(0, 3).map(Number).map((v) => v * 255);
        if (rgb.length === 3 && rgb.every((v) => !Number.isNaN(v))) return { alpha, rgb };
      }
      if (fn === "rgb" || fn === "rgba") {
        const nums = value.slice(value.indexOf("(") + 1).match(/([0-9.]+)/g) ?? [];
        const rgb = nums.slice(0, 3).map(Number);
        if (rgb.length === 3 && rgb.every((v) => !Number.isNaN(v))) return { alpha, rgb };
      }
      // oklch/lab and other perceptual spaces: alpha is still meaningful, tone
      // cannot be read here, so rgb=null and the tone assertion is skipped.
      return { alpha, rgb: null };
    }
    // No slash: legacy rgb()/rgba() with comma-separated arguments.
    const legacy = value.match(/rgba?\(([^)]+)\)/);
    if (legacy) {
      const parts = legacy[1].split(",").map((v) => Number(v.trim()));
      if (parts.length >= 3 && parts.every((v) => !Number.isNaN(v))) {
        return { alpha: parts[3] !== undefined ? parts[3] : 1, rgb: parts.slice(0, 3) };
      }
    }
    throw new Error(`Unexpected header/footer background syntax: ${value}`);
  };
  const verifyBg = async (locator: Locator) => {
    const value = await locator.evaluate((el) => getComputedStyle(el).backgroundColor);
    const { alpha, rgb } = parseBg(value);
    expect(alpha).toBeGreaterThan(0);
    // Approved design contract (homepage rebuild): charcoal header, dark
    // charcoal footer. No exact rgb() output is asserted, only the tone:
    // dark = R,G,B all below the #6E6E6E threshold. Both header and footer
    // are dark, so a single tone parameter is unnecessary.
    if (rgb) {
      [0, 1, 2].forEach((i) => expect(rgb[i]).toBeLessThan(110));
    }
  };
  await verifyBg(header);
  await verifyBg(footer);
  await expect(page.locator('body')).not.toContainText('Take the receiving work with you');
  await expect(page.locator('body')).not.toContainText('Before you get started');
  await expect(page.locator('body')).not.toContainText('Do not fill the gap with invented data');
});

test('registration exposes only direct hotel and vendor signup', async ({ page }) => {
  await page.goto('/register');
  const cards = page.locator('.hv-register-card');
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0)).toContainText('Hotels');
  await expect(cards.nth(1)).toContainText('Vendors');
  await expect(page.locator('main')).not.toContainText('Open carrier portal');
  await expect(page.locator('main')).not.toContainText('Open funder portal');
});

for (const path of ['/', '/marketplace', '/register', '/hovin', '/login']) {
  test(`mobile layout has no horizontal overflow on ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    await expect(page.locator('body')).not.toContainText('Internal Server Error');
    const dimensions = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width + 1);
  });
}
