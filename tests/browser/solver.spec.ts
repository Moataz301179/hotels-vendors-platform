import { expect, test } from '@playwright/test';

/* Solver decision dashboard is a protected workspace surface. An anonymous
   visitor is never shown the decision view and the read-only Solver brief APIs
   refuse an anonymous caller. */
test('solver dashboard is protected for anonymous visitors', async ({ page }) => {
  await page.goto('/solver');
  await expect.poll(() => new URL(page.url()).pathname).not.toBe('/solver');
  await expect(page.locator('body')).not.toContainText('Internal Server Error');
  await expect(page.locator('body')).not.toContainText('Decision hierarchy');
});

test('read-only solver brief APIs refuse an anonymous caller', async ({ request }) => {
  for (const url of ['/api/v2/intelligence/solver', '/api/v2/intelligence/solver/suppliers', '/api/v2/intelligence/solver/budget']) {
    const response = await request.get(url);
    expect(response.status(), url).toBe(401);
  }
});
