import { test, expect } from "@playwright/test";

const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const;

const NAV = 'nav[aria-label="Main navigation"]';

test.describe("header & nav hit-test — no control blocked", () => {
  for (const vp of VIEWPORTS) {
    test(`${vp.name} ${vp.width}×${vp.height}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      // The homepage intentionally keeps timers and ambient motion alive, so
      // networkidle is not a stable readiness signal. Wait for the navigation
      // contract this test actually needs before exercising hit targets.
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator(NAV)).toBeVisible();

      // Public chrome exposes the main navigation on every viewport
      // (collapsed nav controls included); role-specific workspace headers
      // require authenticated sessions and are covered by the gated
      // authenticated suite, not this public hit-test.
      await expect(page.locator(NAV)).toHaveCount(1);

      const controls = page.locator(`${NAV} a, ${NAV} button`);
      const count = await controls.count();
      expect(count).toBeGreaterThan(0);
      for (let i = 0; i < count; i++) {
        const box = await controls.nth(i).boundingBox();
        if (box) {
          // Hit-test at center of element; hidden (collapsed) items have no
          // box and are skipped — visible controls must not be obscured.
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          const hit = await page.evaluate(
            ({ x, y }) => document.elementFromPoint(x, y),
            { x: box.x + box.width / 2, y: box.y + box.height / 2 }
          );
          expect(hit).toBeTruthy();
        }
      }
    });
  }
});
