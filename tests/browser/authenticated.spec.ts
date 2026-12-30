import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Authenticated acceptance contract.
 *
 * Storage states are created by an approved Clerk test-identity setup and are
 * deliberately external to the repository. This test never accepts passwords,
 * tokens, or production credentials from source control.
 *
 * Run with:
 *   HV_AUTH_ENV=local HV_AUTH_E2E=1 HV_E2E_BASE_URL=http://127.0.0.1:3100 \
 *   HV_AUTH_STATE_DIR=.auth playwright test --project=chromium-authenticated
 */
const roles = ['hotel', 'supplier', 'carrier', 'funder', 'admin'] as const;
const expectedPlatformRoles = {
  hotel: 'HOTEL',
  supplier: 'SUPPLIER',
  carrier: 'SHIPPING',
  funder: 'FACTORING',
  admin: 'ADMIN',
} as const;
const stateDir = process.env.HV_AUTH_STATE_DIR ?? '.auth';
const statePath = (role: (typeof roles)[number]) => path.resolve(stateDir, `${role}.json`);

async function browserFetch(page: import('@playwright/test').Page, url: string) {
  return page.evaluate(async (requestUrl) => {
    const response = await fetch(requestUrl, { credentials: 'same-origin' });
    return { status: response.status, body: await response.json() };
  }, url);
}
const configured = process.env.HV_AUTH_E2E === '1' && process.env.HV_AUTH_ENV === 'local';

test.describe('authenticated role and tenant boundaries', () => {
  test.skip(!configured, 'Set HV_AUTH_E2E=1 with approved Clerk storage states to run authenticated acceptance tests.');

  for (const role of roles) {
    test(`${role} can open its workspace and identity is authenticated`, async ({ browser }) => {
      const state = statePath(role);
      expect(fs.statSync(state, { throwIfNoEntry: false })?.isFile(), `Missing approved storage state: ${state}`).toBe(true);
      const context = await browser.newContext({ storageState: state });
      const page = await context.newPage();
      const response = await page.goto('/dashboard');
      expect(response?.status()).toBe(200);
      await expect(page.locator('body')).not.toContainText('UNAUTHENTICATED');
      const identity = await browserFetch(page, '/api/v2/me');
      expect(identity.status).toBe(200);
      const identityBody = identity.body as { user?: { platformRole?: string; tenantId?: string } };
      expect(identityBody).toMatchObject({
        user: { platformRole: expectedPlatformRoles[role], tenantId: expect.any(String) },
      });
      expect(identityBody.user?.tenantId).not.toBe('unrelated-tenant');
      await page.setViewportSize({ width: 320, height: 844 });
      const viewport = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      expect(viewport.scrollWidth).toBeLessThanOrEqual(viewport.clientWidth + 1);
      await context.close();
    });
  }

  test.describe('read-only role and tenant boundaries', () => {
    const probes = {
      hotel: '/api/v2/orders?tenantId=unrelated-tenant',
      supplier: '/api/v2/orders?tenantId=unrelated-tenant',
      carrier: '/api/v2/shipments',
      funder: '/api/v2/funding',
      admin: '/api/v2/audit?tenantId=unrelated-tenant',
    } as const;

    for (const role of roles) {
      test(`${role} read probe is authenticated and tenant-scoped`, async ({ browser }) => {
        const state = statePath(role);
        expect(fs.statSync(state, { throwIfNoEntry: false })?.isFile(), `Missing approved storage state: ${state}`).toBe(true);
        const context = await browser.newContext({ storageState: state });
        // Let Clerk complete its browser session handshake before issuing the
        // API-only tenant probe. A fresh request context can otherwise miss the
        // client session activation even when the stored state is valid.
        const page = await context.newPage();
        const pageResponse = await page.goto('/dashboard');
        expect(pageResponse?.status()).toBe(200);
        const identity = await browserFetch(page, '/api/v2/me');
        expect(identity.status).toBe(200);
        const identityBody = identity.body as { user?: { tenantId?: string } };
        const tenantId = identityBody.user?.tenantId;
        expect(tenantId).toEqual(expect.any(String));

        const response = await browserFetch(page, probes[role]);
        expect([200, 403, 404]).toContain(response.status);
        const body = response.body as Record<string, unknown>;
        expect(JSON.stringify(body)).not.toContain('unrelated-tenant');
        if (role === 'admin' && response.status === 200) {
          expect(body).toMatchObject({ platformTenantId: tenantId });
        }
        await context.close();
      });
    }
  });

  test.describe('role permissions and protected workflows', () => {
    test('unauthenticated visitors are redirected from protected workspace routes', async ({ browser }) => {
      const context = await browser.newContext();
      const page = await context.newPage();
      for (const path of ['/properties', '/account', '/properties/any/pilot', '/admin', '/solver']) {
        await page.goto(path);
        expect(new URL(page.url()).pathname).toBe('/login');
        await expect(page.locator('body')).not.toContainText('Internal Server Error');
      }
      await context.close();
    });

    test('hotel opens properties and account profile completion, and is refused admin endpoints', async ({ browser }) => {
      const context = await browser.newContext({ storageState: statePath('hotel') });
      const page = await context.newPage();
      const properties = await page.goto('/properties');
      expect(properties?.status()).toBe(200);
      await expect(page.locator('body')).toContainText('Group plan');
      const account = await page.goto('/account');
      expect(account?.status()).toBe(200);
      await expect(page.locator('body')).toContainText('Commercial Registration');
      const pending = await browserFetch(page, '/api/v2/admin/pending-users');
      expect(pending.status).toBe(403);
      const taxQueue = await browserFetch(page, '/api/v2/admin/tax-verification');
      expect(taxQueue.status).toBe(403);
      const onboarding = await page.goto('/onboarding');
      expect(onboarding?.status()).toBe(200);
      // The onboarding screen loads the actor's profile asynchronously.
      await expect(page.getByRole('heading', { name: /Tell us only|Profile connected|Application submitted/ })).toBeVisible();
      if ((await page.getByRole('button', { name: 'Continue' }).count()) > 0) {
        for (const label of ['City', 'Governorate', 'Operating address', 'Contact phone']) {
          await expect(page.getByLabel(label, { exact: false })).toBeVisible();
        }
      } else {
        await expect(page.locator('body')).toContainText(/Profile connected|Application submitted/);
      }
      await context.close();
    });

    test('supplier is kept out of hotel property surfaces and admin endpoints', async ({ browser }) => {
      const context = await browser.newContext({ storageState: statePath('supplier') });
      const page = await context.newPage();
      await page.goto('/dashboard');
      await page.goto('/properties');
      expect(new URL(page.url()).pathname).not.toBe('/properties');
      const taxQueue = await browserFetch(page, '/api/v2/admin/tax-verification');
      expect(taxQueue.status).toBe(403);
      await context.close();
    });

    test('admin opens the trust and tax verification queues', async ({ browser }) => {
      const context = await browser.newContext({ storageState: statePath('admin') });
      const page = await context.newPage();
      const admin = await page.goto('/admin?mode=trust');
      expect(admin?.status()).toBe(200);
      await expect(page.locator('body')).not.toContainText('Internal Server Error');
      const taxQueue = await browserFetch(page, '/api/v2/admin/tax-verification');
      expect(taxQueue.status).toBe(200);
      const pending = await browserFetch(page, '/api/v2/admin/pending-users');
      expect(pending.status).toBe(200);
      await context.close();
    });
  });

  test.describe('solver decision dashboard', () => {
    test('hotel and admin open the solver decisions dashboard and its read-only brief APIs', async ({ browser }) => {
      for (const role of ['hotel', 'admin'] as const) {
        const context = await browser.newContext({ storageState: statePath(role) });
        const page = await context.newPage();
        const response = await page.goto('/solver');
        expect(response?.status()).toBe(200);
        await expect(page.locator('body')).toContainText('Solver decisions');
        await expect(page.locator('body')).toContainText('Decision hierarchy');
        await expect(page.locator('[data-testid="solver-capabilities"]')).toBeVisible();
        await expect(page.locator('[data-testid="solver-capabilities"] [data-status="not_implemented"]').first()).toBeVisible();
        // No approval, rejection, scheduling or execution control is rendered.
        expect(await page.getByRole('button', { name: /approve|reject|execute|schedule/i }).count()).toBe(0);
        const briefs = await browserFetch(page, '/api/v2/intelligence/solver');
        expect(briefs.status).toBe(200);
        const suppliers = await browserFetch(page, '/api/v2/intelligence/solver/suppliers');
        expect(suppliers.status).toBe(200);
        const budget = await browserFetch(page, '/api/v2/intelligence/solver/budget');
        expect(budget.status).toBe(200);
        await context.close();
      }
    });

    test('non-hotel roles are kept out of the solver dashboard and its read-only APIs', async ({ browser }) => {
      for (const role of ['supplier', 'carrier', 'funder'] as const) {
        const context = await browser.newContext({ storageState: statePath(role) });
        const page = await context.newPage();
        await page.goto('/dashboard');
        await page.goto('/solver');
        // The server component redirects non-hotel roles to /dashboard?access=denied;
        // wait for that navigation to settle before asserting the final path.
        await expect(page).not.toHaveURL(/\/solver(?:[?#]|$)/);
        expect(new URL(page.url()).pathname).not.toBe('/solver');
        const briefs = await browserFetch(page, '/api/v2/intelligence/solver');
        expect(briefs.status).toBe(403);
        await context.close();
      }
    });
  });
});
