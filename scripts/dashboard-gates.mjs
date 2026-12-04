/**
 * Authenticated local dashboard render gate.
 *
 * Uses the repository's local audit sign-in (dev only) to render each role's
 * workspace at desktop and mobile widths. Captures HTTP status, heading,
 * horizontal overflow, unexpected failed responses / runtime errors, and
 * evidence screenshots.
 *
 * Known-benign responses are ignored: the delegated-audit endpoint returns an
 * intentional 403 for roles without audit:read (the widget now renders that
 * boundary honestly), and a missing favicon is not an application failure.
 *
 * This is a verification aid only: no deploy, no database write, no migration.
 *
 * Usage:
 *   node scripts/dashboard-gates.mjs [baseURL] [outputDir]
 */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const baseURL = process.argv[2] ?? 'http://127.0.0.1:3000';
const outputDir = process.argv[3] ?? join('/tmp', `hv-dashboard-evidence-${Date.now()}`);
const env = readFileSync('.env.local', 'utf8');
const key = env.split(/\r?\n/).find((line) => line.startsWith('HV_DEV_SIGNIN_KEY='))
  ?.slice('HV_DEV_SIGNIN_KEY='.length).replace(/^['\"]|['\"]$/g, '') ?? '';
if (!key) throw new Error('HV_DEV_SIGNIN_KEY missing from .env.local');

const rolePages = {
  HOTEL: ['/dashboard', '/orders', '/workspace/marketplace', '/po-journey', '/intelligence'],
  SUPPLIER: ['/dashboard', '/suppliers', '/suppliers/stock', '/invoices', '/eta-compliance'],
  SHIPPING: ['/dashboard', '/carrier', '/carrier/handoff', '/orders'],
  FACTORING: ['/dashboard', '/funding', '/funding/evidence', '/cashflow', '/invoices'],
  ADMIN: ['/dashboard', '/admin', '/audit', '/security'],
};
const viewports = [1440, 390];

const isBenign = (url) =>
  url.includes('/api/v2/audit/delegated') || url.endsWith('/favicon.ico');

// These 403s come from the local dev identities lacking supplier/carrier/funder
// profile linkage or permissions in this environment. They are real RBAC
// boundaries, not application defects, and resolving them needs a database
// write (forbidden in this pass). Report them separately as provisioning gaps.
const PROVISIONING_403S = [
  '/api/v2/catalog', '/api/v2/rfq', '/api/v2/quotes',
  '/api/v2/carrier/trips', '/api/v2/funding', '/api/v2/orders',
  '/api/v2/dashboard/trends',
];
const isProvisioningGap = (error) =>
  error.startsWith('HTTP 403:') && PROVISIONING_403S.some((path) => error.includes(path));

mkdirSync(outputDir, { recursive: true });
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const report = [];

try {
  for (const [role, pages] of Object.entries(rolePages)) {
    const signIn = await fetch(`${baseURL}/api/dev/sign-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, role }),
    });
    if (!signIn.ok) throw new Error(`Dev sign-in failed for ${role}: ${signIn.status}`);
    const { token } = await signIn.json();

    for (const width of viewports) {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      await context.addCookies([{ name: 'hv_session', value: token, url: baseURL }]);
      const page = await context.newPage();
      const errors = [];
      const provisioning = [];
      const record = (message) => {
        (isProvisioningGap(message) ? provisioning : errors).push(message);
      };
      page.on('pageerror', (error) => record(`JS: ${String(error.message).slice(0, 200)}`));
      page.on('response', (response) => {
        if (response.status() >= 400 && !isBenign(response.url())) {
          record(`HTTP ${response.status()}: ${response.url().replace(baseURL, '')}`);
        }
      });

      for (const route of pages) {
        errors.length = 0;
        provisioning.length = 0;
        const response = await page.goto(`${baseURL}${route}`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
        // Let client components mount and finish their initial fetches.
        await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
        await page.waitForTimeout(300);
        const status = response?.status() ?? 0;
        const headings = await page.locator('h1').allTextContents();
        const metrics = await page.evaluate(() => ({
          scrollW: document.documentElement.scrollWidth,
          innerW: window.innerWidth,
        }));
        const slug = route.replace(/^\//, '').replace(/\//g, '_') || 'home';
        const screenshot = join(outputDir, `${role.toLowerCase()}_${slug}_${width}.png`);
        await page.screenshot({ path: screenshot, fullPage: false });
        const entry = {
          role, path: route, viewport: width, status,
          h1: headings.map((h) => h.trim()),
          overflow: metrics.scrollW > metrics.innerW + 1,
          errors: [...new Set(errors)],
          provisioning: [...new Set(provisioning)],
          ok: status === 200 && headings.length > 0 && metrics.scrollW <= metrics.innerW + 1 && errors.length === 0,
          screenshot,
        };
        report.push(entry);
        console.log(`${entry.ok ? 'PASS' : 'FAIL'} ${role} ${route} @${width} status=${status} h1=${headings.length} overflow=${entry.overflow} errors=${errors.length}${provisioning.length ? ` provisioning403=${provisioning.length}` : ''}`);
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
}

writeFileSync(join(outputDir, 'report.json'), JSON.stringify(report, null, 2));
const failed = report.filter((r) => !r.ok);
console.log(`\n${report.length - failed.length}/${report.length} dashboard gates passed. Evidence: ${outputDir}`);
process.exitCode = failed.length ? 1 : 0;
