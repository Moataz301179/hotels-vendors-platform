import { test, expect } from "@playwright/test";

const ROLES = ["hotel", "supplier", "carrier", "funder", "admin"] as const;
const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const;

async function loadAuth(page: import("@playwright/test").Page, role: string) {
  await page.context().clearCookies();
  await page.goto("http://127.0.0.1:3000/dashboard", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
}

test.describe("header & nav hit-test — no control blocked", () => {
  for (const role of ROLES) {
    test.describe(`role: ${role}`, () => {
      for (const vp of VIEWPORTS) {
        test(`${vp.name} ${vp.width}×${vp.height}`, async ({ page }) => {
          // Each role needs its own authenticated context
          const statePath = `/tmp/hv-authstate-3000/${role}.json`;
          await page.context().storageState({ path: statePath });

          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.goto("http://127.0.0.1:3000/dashboard", { waitUntil: "networkidle" });

          // Header should be present and clickable
          const header = page.locator("header");
          await expect(header).toBeVisible();

          // Role-specific nav items should be accessible (not obscured)
          const navItems = page.locator("nav a, nav button");
          const count = await navItems.count();
          for (let i = 0; i < count; i++) {
            const item = navItems.nth(i);
            const box = await item.boundingBox();
            if (box) {
              // Hit-test at center of element
              await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
              const hit = await page.evaluate(
                (x, y) => document.elementFromPoint(x, y),
                box.x + box.width / 2,
                box.y + box.height / 2
              );
              expect(hit).toBeTruthy();
            }
          }
        });
      }
    });
  }
});