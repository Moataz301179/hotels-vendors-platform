#!/usr/bin/env node
/**
 * Create isolated local Playwright states for the five Clerk acceptance roles.
 * Secrets are read only from HV_AUTH_PASSWORD and are never logged or written.
 */
import { chromium } from '@playwright/test';
import { createClerkClient } from '@clerk/backend';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { clerk, clerkSetup } from '@clerk/testing/playwright';

loadEnv({ path: '.env.local' });
await clerkSetup();

const baseURL = process.env.HV_E2E_BASE_URL ?? 'http://127.0.0.1:3100';
const stateDir = path.resolve(process.env.HV_AUTH_STATE_DIR ?? '.auth');
const roles = [
  ['hotel', process.env.HV_E2E_EMAIL_HOTEL ?? 'e2e-hotel@hotelsvendors-e2e.com'],
  ['supplier', process.env.HV_E2E_EMAIL_SUPPLIER ?? 'e2e-supplier@hotelsvendors-e2e.com'],
  ['carrier', process.env.HV_E2E_EMAIL_CARRIER ?? 'e2e-carrier@hotelsvendors-e2e.com'],
  ['funder', process.env.HV_E2E_EMAIL_FUNDER ?? 'e2e-funder@hotelsvendors-e2e.com'],
  ['admin', process.env.HV_E2E_EMAIL_ADMIN ?? 'e2e-admin@hotelsvendors-e2e.com'],
];
const target = new URL(baseURL);
if (!['127.0.0.1', 'localhost', '::1'].includes(target.hostname) || process.env.HV_AUTH_ENV !== 'local') {
  throw new Error('Refusing: auth states are only created for the local isolated harness (HV_AUTH_ENV=local).');
}
if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_test_') || !process.env.CLERK_SECRET_KEY?.startsWith('sk_test_')) {
  throw new Error('Refusing: dedicated non-production Clerk test keys (pk_test_ / sk_test_) are required.');
}

const clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

/** Ensure each isolated test user belongs to its own test organization. */
async function ensureTestOrganization(role, userId) {
  try {
    const name = `E2E ${role} organization`;
    const list = await clerkClient.organizations.getOrganizationList({ limit: 100 });
    let organization = list.data.find((item) => item.name === name || item.slug === `e2e-${role}-org`);
    if (!organization) {
      // Organization slugs are disabled by default in new Clerk instances, so
      // create by name only.
      organization = await clerkClient.organizations.createOrganization({ name, createdBy: userId });
    }
    try {
      await clerkClient.organizations.createOrganizationMembership({ organizationId: organization.id, userId, role: 'org:admin' });
    } catch (error) {
      if (!/already|exists/i.test(String(error?.message ?? ''))) throw error;
    }
    return organization.id;
  } catch (error) {
    // Organizations may be disabled in a given test instance; fall back to plain ticket sign-in.
    const message = error instanceof Error ? error.message : String(error);
    if (!/not enabled/i.test(message)) console.warn(`${role}: organization setup skipped (${message})`);
    return null;
  }
}

async function signInTestUser(page, role, identifier) {
  const users = await clerkClient.users.getUserList({ emailAddress: [identifier] });
  const user = users.data?.[0];
  if (!user) throw new Error(`${role}: seeded Clerk test user was not found`);
  const organizationId = await ensureTestOrganization(role, user.id);
  const token = await clerkClient.signInTokens.createSignInToken({
    userId: user.id, expiresInSeconds: 300, ...(organizationId ? { orgId: organizationId } : {}),
  });
  // Ticket sign-in with the test organization activates the session directly,
  // avoiding a pending "choose-organization" session task on instances that
  // require organization selection.
  await clerk.signIn({ page, signInParams: { strategy: 'ticket', ticket: token.token } });
}

mkdirSync(stateDir, { recursive: true, mode: 0o700 });
const browser = await chromium.launch({ headless: process.env.HV_AUTH_HEADLESS !== '0' });
try {
  for (const [role, identifier] of roles) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${baseURL}/`, { waitUntil: 'networkidle' });
    await signInTestUser(page, role, identifier);
    await page.waitForFunction(() => Boolean(window.Clerk?.user?.id));
    // Wait briefly for the browser to persist the Clerk session cookie, then
    // verify the server-side boundary. Retry the navigation to absorb the
    // occasional client/session handshake race on slow CI runners.
    let identityStatus = 0;
    let authenticated = false;
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await page.goto(`${baseURL}/dashboard`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1500);
      const identity = await page.request.get(`${baseURL}/api/v2/me`);
      identityStatus = identity.status();
      if (!page.url().includes('/login') && identityStatus === 200) {
        authenticated = true;
        break;
      }
      await page.waitForTimeout(1000);
    }
    const cookieNames = (await context.cookies()).map(({ name }) => name);
    if (!authenticated) {
      const pathname = new URL(page.url()).pathname;
      const hasClerkUser = await page.evaluate(() => Boolean(window.Clerk?.user?.id)).catch(() => false);
      throw new Error(`${role}: Clerk did not produce an authenticated session (path=${pathname}, me=${identityStatus}, clerkUser=${hasClerkUser}, cookies=${cookieNames.join(',') || 'none'})`);
    }
    if (!cookieNames.some((name) => name === '__session' || name.startsWith('__session_'))) {
      throw new Error(`${role}: authenticated session cookie was not established`);
    }
    await context.storageState({ path: path.join(stateDir, `${role}.json`) });
    console.log(`BATCH_AUTH_OK: ${role}`);
    await context.close();
  }
} finally {
  await browser.close();
}
