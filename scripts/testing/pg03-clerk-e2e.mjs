/**
 * PG-03 authenticated procurement lifecycle E2E (LOCAL-ONLY).
 *
 * Runs the real Next.js app (proxy.ts + Clerk middleware + server pages + route
 * handlers) against the local `hv_pg03_e2e` Postgres database, using genuine
 * Clerk test-instance sessions created through the supported
 * `@clerk/testing/playwright` ticket mechanism. No authentication cookies are
 * forged, no middleware is bypassed, and no secret is logged or written to
 * evidence.
 *
 * Prerequisites (local only):
 *   - .env.local contains the Clerk *test* instance publishable/secret keys
 *   - local Postgres on 127.0.0.1:55432
 *
 * Run: node scripts/testing/pg03-clerk-e2e.mjs
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';
import pg from 'pg';
import { chromium } from 'playwright';
import { clerk, clerkSetup } from '@clerk/testing/playwright';
import { createClerkClient } from '@clerk/backend';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DB_URL = 'postgresql://postgres@127.0.0.1:55432/hv_pg03_e2e';
if (!/^postgresql:\/\/postgres@127\.0\.0\.1:55432\/hv_pg03_e2e$/.test(DB_URL)) {
  throw new Error('PG-03 E2E only targets the local hv_pg03_e2e scratch database.');
}
const EVIDENCE = path.join(REPO, 'docs/release-readiness/evidence/pg03');
fs.mkdirSync(EVIDENCE, { recursive: true });
loadEnv({ path: path.join(REPO, '.env.local') });

const EXTERNAL_BASE = process.env.HV_PG03_BASE_URL || '';
const SERVER_PORT = 3103;
const BASE = EXTERNAL_BASE || `http://127.0.0.1:${SERVER_PORT}`;

const USERS = {
  buyer: { email: 'redsea.grand+clerk_test@example.com', platformRole: 'HOTEL', userId: 'pg03-user-buyer', name: 'buyer' },
  approver: { email: 'hovin-approver+clerk_test@example.com', platformRole: 'HOTEL', userId: 'pg03-user-approver', name: 'approver' },
  finance: { email: 'finance.redsea+clerk_test@example.com', platformRole: 'HOTEL', userId: 'pg03-user-finance', name: 'finance' },
  receiver: { email: 'field.lane+clerk_test@example.com', platformRole: 'HOTEL', userId: 'pg03-user-receiver', name: 'receiver' },
  supplier: { email: 'hovin-supplier+clerk_test@example.com', platformRole: 'SUPPLIER', userId: 'pg03-user-supplier', name: 'supplier' },
  admin: { email: 'hovin-admin+clerk_test@example.com', platformRole: 'ADMIN', userId: 'pg03-user-admin', name: 'admin' },
  funder: { email: 'delta.capital+clerk_test@example.com', platformRole: 'FACTORING', userId: 'pg03-user-funder', name: 'funder' },
  otherHotel: { email: 'cairo.linen+clerk_test@example.com', platformRole: 'HOTEL', userId: 'pg03-user-other-hotel', name: 'otherHotel' },
};
const IDS = {
  tenantHotel: 'pg03-hotel',
  supplierTenant: 'pg03-supplier',
  hotelId: 'pg03-hotel-property',
  supplierId: 'pg03-supplier-nile',
  productId: 'pg03-product-towels',
  productName: 'Hotel-grade bath towels',
  funderCompanyId: 'pg03-funder-company',
  funderName: 'Delta Capital Test Funder',
};

const results = [];
function check(name, condition, detail = '') {
  results.push({ name, ok: Boolean(condition), detail });
  console.log(`${condition ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
}

function runCommand(cmd, args, opts = {}) {
  const result = spawnSync(cmd, args, { cwd: REPO, encoding: 'utf8', ...opts });
  if (result.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed: ${result.stderr || result.stdout}`);
  return result;
}

async function waitForServer(url, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${url}/api/health`);
      if (r.ok) {
        const body = await r.json();
        if (body.database === 'ready') return;
      }
    } catch { /* retry */ }
    await sleep(500);
  }
  throw new Error(`server did not become ready: ${url}`);
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function resetAndSeedDatabase() {
  const adminPool = new pg.Pool({ connectionString: 'postgresql://postgres@127.0.0.1:55432/postgres' });
  try {
    await adminPool.query('DROP DATABASE IF EXISTS hv_pg03_e2e WITH (FORCE)');
    await adminPool.query('CREATE DATABASE hv_pg03_e2e');
  } finally {
    await adminPool.end();
  }
  runCommand('bash', ['scripts/setup-test-db.sh'], { env: { ...process.env, HV_TEST_DATABASE_URL: DB_URL } });
  runCommand('node', ['scripts/testing/pg03-e2e-fixture.mjs'], { env: { ...process.env, DATABASE_URL: DB_URL } });
}

const db = new pg.Pool({ connectionString: DB_URL });

async function dbQuery(sql, params = []) {
  return db.query(sql, params);
}
async function fetchOrderApi(page, orderId) {
  return page.evaluate(async (id) => {
    const r = await fetch(`/api/v2/orders/${encodeURIComponent(id)}`);
    return { status: r.status, body: await r.json().catch(() => null) };
  }, orderId);
}
async function waitForOrderStatus(page, orderId, expectedStatuses, timeoutMs = 15000) {
  const wanted = Array.isArray(expectedStatuses) ? expectedStatuses : [expectedStatuses];
  const start = Date.now();
  let last = null;
  while (Date.now() - start < timeoutMs) {
    last = await fetchOrderApi(page, orderId);
    if (last.status === 200 && wanted.includes(last.body?.order?.status)) return last.body.order;
    await sleep(250);
  }
  throw new Error(`order ${orderId} did not reach ${wanted.join('/')} (last ${JSON.stringify(last?.body?.order?.status)})`);
}

async function main() {
  let server = null;
  let browser = null;
  const contexts = [];

  try {
    console.log('PG03 setting up local database and fixture...');
    if (!EXTERNAL_BASE) {
      await resetAndSeedDatabase();
      console.log('PG03 starting next dev...');
      server = spawn('npx', ['next', 'dev', '-p', String(SERVER_PORT)], {
        cwd: REPO,
        env: { ...process.env, DATABASE_URL: DB_URL, NODE_ENV: 'development' },
        stdio: ['ignore', 'ignore', 'ignore'],
      });
      await waitForServer(BASE);
    }

    // Supported Clerk test-instance setup: fetch a testing token via the test
    // instance secret and expose the FAPI URL for the testing-token route.
    const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
    const secretKey = process.env.CLERK_SECRET_KEY;
    if (!publishableKey || !secretKey) throw new Error('Local Clerk test-instance keys are required in .env.local');
    const frontendApiUrl = 'https://' + Buffer.from(publishableKey.split('_')[2], 'base64').toString().replace(/\$$/, '');
    await clerkSetup({ publishableKey, secretKey, frontendApiUrl });
    const clerkBackend = createClerkClient({ secretKey });
    console.log('PG03 Clerk test instance prepared (frontend host:', new URL(process.env.CLERK_FAPI).host, ')');

    browser = await chromium.launch({ channel: 'chrome', headless: true });

    const sessions = {};
    async function signInAs(key) {
      if (sessions[key]) return sessions[key];
      const def = USERS[key];
      const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
      const page = await context.newPage();
      await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await clerk.signIn({ emailAddress: def.email, page });
      const cookieNames = (await context.cookies()).map((c) => c.name);
      const hasSession = cookieNames.some((name) => name === '__session' || name.startsWith('__session_'));
      if (!hasSession) throw new Error(`${key}: Clerk session cookie was not issued`);
      const me = await page.request.get(`${BASE}/api/v2/me`);
      const meBody = await me.json();
      if (me.status() !== 200 || meBody?.user?.platformRole !== def.platformRole || meBody?.user?.id !== def.userId) {
        throw new Error(`${key}: authenticated identity mismatch (${me.status()} ${JSON.stringify(meBody)})`);
      }
      sessions[key] = { context, page, def };
      contexts.push(context);
      return sessions[key];
    }

    const buyer = await signInAs('buyer');
    const approver = await signInAs('approver');
    const finance = await signInAs('finance');
    const receiver = await signInAs('receiver');
    const supplier = await signInAs('supplier');
    const funder = await signInAs('funder');
    const otherHotel = await signInAs('otherHotel');
    check('auth: genuine Clerk sessions for HOTEL/APPROVER/FINANCE/RECEIVER/SUPPLIER/FACTORING/OTHER-TENANT resolved through /api/v2/me', true, `${contexts.length} real sessions`);

    async function pageApi(page, url, init = {}) {
      return page.evaluate(async ({ url, init }) => {
        const method = init.method || 'GET';
        const headers = { ...(init.body ? { 'content-type': 'application/json' } : {}), ...(init.headers || {}) };
        const r = await fetch(url, { method, headers, body: init.body ? JSON.stringify(init.body) : undefined });
        return { status: r.status, body: await r.json().catch(() => null) };
      }, { url, init });
    }

    // Next.js renders an empty route-announcer with role=alert; wait for an
    // actual non-empty application alert instead of matching that element.
    async function waitForAlertText(page, timeoutMs = 15000) {
      const start = Date.now();
      while (Date.now() - start < timeoutMs) {
        const texts = await page.locator('[role="alert"]').allInnerTexts().catch(() => []);
        const text = texts.map((value) => value.trim()).find(Boolean);
        if (text) return text;
        await sleep(150);
      }
      throw new Error('application alert text did not appear');
    }

    async function clickAndWaitResponse(page, locator, urlPart, method = 'GET') {
      const [response] = await Promise.all([
        page.waitForResponse((r) => r.url().includes(urlPart) && r.request().method() === method, { timeout: 25000 }),
        locator.click(),
      ]);
      const body = await response.json().catch(() => null);
      return { status: response.status(), body };
    }

    // ---------- helpers for the procurement lifecycle UI ----------
    async function createRfqViaUi(quantity) {
      const page = buyer.page;
      await page.goto(`${BASE}/workspace/marketplace`, { waitUntil: 'networkidle' });
      await page.waitForSelector(`text=${IDS.productName}`);
      for (let i = 1; i < quantity; i += 1) {
        await page.getByRole('button', { name: `Increase ${IDS.productName} quantity` }).click();
      }
      const rfqResp = await clickAndWaitResponse(page, page.getByRole('button', { name: 'Request now' }), '/api/v2/rfq', 'POST');
      if (rfqResp.status !== 201) throw new Error(`RFQ create failed: ${rfqResp.status}`);
      await page.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('Sealed sourcing request recorded'));
      const list = await pageApi(page, '/api/v2/rfq');
      const rfq = list.body.rfqs.find((row) => row.requestedQty === quantity && row.status === 'PENDING');
      if (!rfq) throw new Error('RFQ was not persisted');
      return rfq;
    }

    async function submitQuoteViaUi(rfq, terms) {
      const page = supplier.page;
      await page.goto(`${BASE}/suppliers`, { waitUntil: 'networkidle' });
      const label = `RFQ-${rfq.id.slice(-8).toUpperCase()}`;
      const article = page.locator('article', { hasText: label });
      await article.waitFor();
      await article.getByRole('button', { name: /Prepare response/ }).click();
      await page.getByLabel(/Unit price/).fill(String(terms.unitPrice));
      await page.getByLabel(/Delivery fee/).fill(String(terms.deliveryFee));
      await page.getByLabel(/Tax amount/).fill(String(terms.taxAmount));
      const quoteResp = await clickAndWaitResponse(page, page.getByRole('button', { name: /Submit response/ }), '/api/v2/quotes', 'POST');
      if (quoteResp.status !== 201) throw new Error(`Quote submit failed: ${quoteResp.status} ${JSON.stringify(quoteResp.body)}`);
      await page.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('Commercial response recorded'));
      const quotes = await pageApi(page, '/api/v2/quotes');
      const quote = quotes.body.quotes.find((row) => row.rfqId === rfq.id);
      if (!quote) throw new Error('Quote was not persisted');
      return quote;
    }

    async function assertDuplicateQuoteRejected(rfq) {
      const attempt = await pageApi(supplier.page, '/api/v2/quotes', { method: 'POST', body: { rfqId: rfq.id, unitPrice: 100, quantity: rfq.requestedQty, deliveryFee: 20, taxAmount: 56 } });
      return attempt;
    }

    async function selectQuoteViaUi(quote, exceptionReason) {
      const page = buyer.page;
      await page.goto(`${BASE}/workspace/marketplace`, { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /Approval review/ }).click();
      await page.waitForSelector('text=Sealed comparable responses');
      await page.getByPlaceholder(/Why is this decision being taken/).fill(exceptionReason);
      const acceptResp = await clickAndWaitResponse(page, page.getByRole('button', { name: 'Close the window and select this offer' }), '/api/v2/quotes/accept', 'POST');
      if (acceptResp.status !== 201) throw new Error(`Quote accept failed: ${acceptResp.status} ${JSON.stringify(acceptResp.body)}`);
      await page.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('recorded for approval'));
      const orders = await pageApi(page, '/api/v2/orders');
      const order = orders.body.orders.find((row) => row.status === 'PENDING_APPROVAL' && row.items?.some((item) => item.product?.sku === 'PG03-TOWEL-001'));
      if (!order) throw new Error('Order was not created from accepted quote');
      return order;
    }

    async function createOrderFlow({ quantity, unitPrice, deliveryFee, taxAmount, exceptionReason }) {
      const rfq = await createRfqViaUi(quantity);
      const quote = await submitQuoteViaUi(rfq, { unitPrice, deliveryFee, taxAmount });
      const order = await selectQuoteViaUi(quote, exceptionReason);
      return { rfq, quote, order };
    }

    async function tryOrderAction(page, orderNumber, actionName) {
      await page.goto(`${BASE}/orders`, { waitUntil: 'networkidle' });
      const row = page.locator('table tbody tr', { hasText: orderNumber });
      await row.waitFor();
      await row.getByRole('button', { name: actionName }).click();
      await sleep(600);
    }

    async function approveOrderViaUi(order) {
      const page = approver.page;
      await page.goto(`${BASE}/orders`, { waitUntil: 'networkidle' });
      const row = page.locator('table tbody tr', { hasText: order.orderNumber });
      await row.waitFor();
      const approveResp = await clickAndWaitResponse(page, row.getByRole('button', { name: 'Approve' }), '/api/v2/orders', 'PATCH');
      if (approveResp.status !== 200) throw new Error(`Order approve failed: ${approveResp.status} ${JSON.stringify(approveResp.body)}`);
      const approved = await waitForOrderStatus(page, order.id, 'APPROVED');
      return approved;
    }

    async function supplierAcceptOrderViaUi(order) {
      const page = supplier.page;
      await page.goto(`${BASE}/orders`, { waitUntil: 'networkidle' });
      const row = page.locator('table tbody tr', { hasText: order.orderNumber });
      await row.waitFor();
      const acceptResp = await clickAndWaitResponse(page, row.getByRole('button', { name: 'Accept order' }), '/api/v2/orders', 'PATCH');
      if (acceptResp.status !== 200) throw new Error(`Supplier accept failed: ${acceptResp.status} ${JSON.stringify(acceptResp.body)}`);
      const accepted = await waitForOrderStatus(page, order.id, 'SUPPLIER_ACCEPTED');
      return accepted;
    }

    async function funderAssignmentStatus(page) {
      const res = await pageApi(page, '/api/v2/funding/order-assignment');
      return res.body.assignments;
    }

    async function selectFunderViaUi(order) {
      const page = approver.page;
      await page.goto(`${BASE}/funding`, { waitUntil: 'networkidle' });
      await page.waitForSelector('text=Order guarantee workflow');
      const article = page.locator('article', { hasText: order.orderNumber }).first();
      await article.waitFor();
      await article.locator('select').selectOption({ label: IDS.funderName });
      const assignResp = await clickAndWaitResponse(page, article.getByRole('button', { name: 'Select funder' }), '/api/v2/funding/order-assignment', 'POST');
      if (assignResp.status !== 201) throw new Error(`Funder select failed: ${assignResp.status} ${JSON.stringify(assignResp.body)}`);
      await page.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('Funder assignment recorded'));
      return funderAssignmentStatus(page);
    }

    async function funderDecideViaUi(orderNumber, decision, value) {
      const page = funder.page;
      await page.goto(`${BASE}/funding`, { waitUntil: 'networkidle' });
      await page.waitForSelector('text=Assigned order decisions');
      const article = page.locator('article', { hasText: orderNumber }).first();
      await article.waitFor();
      await article.getByRole('button', { name: decision === 'ACCEPT' ? 'Accept' : 'Decline' }).click();
      const form = page.locator('form', { hasText: 'Funder decision' });
      await form.waitFor();
      if (decision === 'ACCEPT') {
        await form.getByLabel('Funder reference').fill(value);
      } else {
        await form.getByLabel('Decline reason').fill(value);
      }
      const decisionResp = await clickAndWaitResponse(page, form.getByRole('button', { name: 'Record decision' }), '/api/v2/funding/order-assignment', 'PATCH');
      if (decisionResp.status !== 200) throw new Error(`Funder decision failed: ${decisionResp.status} ${JSON.stringify(decisionResp.body)}`);
      await sleep(300);
      return funderAssignmentStatus(page);
    }

    async function dispatchOrderViaUi(order) {
      const page = supplier.page;
      await page.goto(`${BASE}/orders`, { waitUntil: 'networkidle' });
      const row = page.locator('table tbody tr', { hasText: order.orderNumber });
      await row.waitFor();
      const dt = new Date(Date.now() + 2 * 86_400_000);
      const local = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}T10:00`;
      await page.getByLabel(`Committed delivery time for ${order.orderNumber}`).fill(local);
      const dispatchResp = await clickAndWaitResponse(page, row.getByRole('button', { name: 'Mark dispatched' }), '/api/v2/orders', 'PATCH');
      if (dispatchResp.status !== 200) throw new Error(`Dispatch failed: ${dispatchResp.status} ${JSON.stringify(dispatchResp.body)}`);
      const intransit = await waitForOrderStatus(page, order.id, 'IN_TRANSIT');
      return intransit;
    }

    async function attemptDispatchBeforeEtaViaUi(order) {
      const page = supplier.page;
      await page.goto(`${BASE}/orders`, { waitUntil: 'networkidle' });
      const row = page.locator('table tbody tr', { hasText: order.orderNumber });
      await row.waitFor();
      const dt = new Date(Date.now() + 2 * 86_400_000);
      const local = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}T10:00`;
      await page.getByLabel(`Committed delivery time for ${order.orderNumber}`).fill(local);
      const response = await clickAndWaitResponse(page, row.getByRole('button', { name: 'Mark dispatched' }), '/api/v2/orders', 'PATCH');
      const alert = await waitForAlertText(page);
      const rowNow = await dbQuery('SELECT status FROM "Order" WHERE id = $1', [order.id]);
      return { alert, status: rowNow.rows[0]?.status, response };
    }

    /**
     * LOCAL TEST FIXTURE ONLY: simulates the official ETA callback outcome on
     * the invoice so the ETA gate at dispatch can be exercised without a real
     * ETA submission. This is not a real ETA clearance and is labelled as an
     * external-boundary fixture in the evidence.
     */
    async function applyExternalEtaClearanceFixture(invoiceId, tag) {
      await dbQuery(
        `UPDATE "Invoice" SET status='VALIDATED', "etaStatus"='ACCEPTED', "etaUuid"=$2, "digitalSignature"=$3, "taxInvoiceVerified"=true WHERE id=$1`,
        [invoiceId, `pg03-eta-fixture-${tag}`, `pg03-eta-signature-fixture-${tag}`],
      );
    }

    async function fillInvoiceForm(page, order, invoiceNumber, { subtotalOverride, totalOverride } = {}) {
      const section = page.locator('section[aria-labelledby="supplier-invoice-form-title"]');
      await section.waitFor();
      const subtotal = Number(order.subtotal ?? 0) + Number(order.shippingCost ?? 0);
      const vat = Number(order.vatAmount ?? 0);
      const total = Number(order.total ?? 0);
      await section.locator('select').selectOption(order.id);
      await page.waitForFunction((expected) => {
        const input = document.querySelector('section[aria-labelledby="supplier-invoice-form-title"] input[type="number"]');
        return input && Number(input.value) === Number(expected);
      }, subtotal);
      await page.getByLabel('Invoice number', { exact: true }).fill(invoiceNumber);
      await page.getByLabel(/Subtotal/).fill(String(subtotalOverride ?? subtotal));
      await page.getByLabel('VAT amount', { exact: true }).fill(String(vat));
      await page.getByLabel('Total', { exact: true }).fill(String(totalOverride ?? total));
    }

    async function submitInvoiceViaUi(order, invoiceNumber, { mismatchFirst = false } = {}) {
      const page = supplier.page;
      let mismatchAlert = null;
      if (mismatchFirst) {
        await page.goto(`${BASE}/invoices`, { waitUntil: 'networkidle' });
        await page.waitForSelector('text=Record an invoice against a confirmed order');
        const subtotal = Number(order.subtotal ?? 0) + Number(order.shippingCost ?? 0);
        const total = Number(order.total ?? 0);
        await fillInvoiceForm(page, order, invoiceNumber, { subtotalOverride: subtotal + 10, totalOverride: total + 10 });
        const rejected = await clickAndWaitResponse(page, page.getByRole('button', { name: 'Record invoice' }), '/api/v2/invoices', 'POST');
        mismatchAlert = await waitForAlertText(page);
        if (rejected.status !== 409 || rejected.body?.error !== 'INVOICE_BASIS_MISMATCH') {
          throw new Error(`expected INVOICE_BASIS_MISMATCH, got ${rejected.status} ${JSON.stringify(rejected.body)}`);
        }
      }
      await page.goto(`${BASE}/invoices`, { waitUntil: 'networkidle' });
      await page.waitForSelector('text=Record an invoice against a confirmed order');
      await fillInvoiceForm(page, order, invoiceNumber);
      const created = await clickAndWaitResponse(page, page.getByRole('button', { name: 'Record invoice' }), '/api/v2/invoices', 'POST');
      if (created.status !== 201) throw new Error(`invoice submit failed: ${created.status} ${JSON.stringify(created.body)}`);
      const orders = await pageApi(page, '/api/v2/orders');
      const full = orders.body.orders.find((row) => row.id === order.id);
      const invoice = full.invoices.find((row) => row.invoiceNumber === invoiceNumber);
      return { invoice, mismatchAlert };
    }

    async function duplicateInvoiceAttemptViaUi(order, invoiceNumber) {
      const page = supplier.page;
      await page.goto(`${BASE}/invoices`, { waitUntil: 'networkidle' });
      await page.waitForSelector('text=Record an invoice against a confirmed order');
      await fillInvoiceForm(page, order, invoiceNumber);
      const response = await clickAndWaitResponse(page, page.getByRole('button', { name: 'Record invoice' }), '/api/v2/invoices', 'POST');
      const alert = await waitForAlertText(page);
      return { alert, response };
    }

    async function recordReceiptViaUi(order, { received, accepted, rejectionReason = '', conditionNotes = 'Accepted at receiving dock', evidence = 'https://carrier.pg03.example.test/proof/receipt-1.jpg' }) {
      const page = receiver.page;
      await page.goto(`${BASE}/orders`, { waitUntil: 'networkidle' });
      const row = page.locator('table tbody tr', { hasText: order.orderNumber });
      await row.waitFor();
      await row.getByRole('button', { name: 'Record receipt' }).click();
      const section = page.locator('section[aria-label="Goods receipt"]');
      await section.waitFor();
      const line = section.locator('div[style*="grid-template-columns"]').first();
      await line.getByLabel('Received').fill(String(received));
      await line.getByLabel('Accepted').fill(String(accepted));
      if (rejectionReason) await line.getByLabel('Rejection reason').fill(rejectionReason);
      await line.getByLabel('Condition notes').fill(conditionNotes);
      if (evidence) await section.locator('textarea').fill(evidence);
      const response = await clickAndWaitResponse(page, section.getByRole('button', { name: 'Save goods receipt' }), '/api/v2/grn', 'POST');
      if (response.status !== 201) throw new Error(`GRN submit failed: ${response.status} ${JSON.stringify(response.body)}`);
      await page.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('Receipt GRN-'));
      const notice = await page.locator('[role="status"]').first().innerText().catch(() => '');
      const receipt = await dbQuery('SELECT id, "grnNumber", status, "orderId" FROM "GoodsReceiptNote" WHERE "orderId" = $1 ORDER BY "createdAt" DESC LIMIT 1', [order.id]);
      return { notice, response, grn: receipt.rows[0] };
    }

    async function payableListViaUi(page) {
      await page.goto(`${BASE}/payables`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[aria-label="Accounts payable summary"]');
    }

    async function createPayableViaUi(page, invoiceId) {
      await page.goto(`${BASE}/payables?invoiceId=${encodeURIComponent(invoiceId)}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[aria-label="Accounts payable summary"]');
      await page.waitForFunction((id) => document.querySelector('input[placeholder="Invoice ID (from Invoices)"]')?.value === id, invoiceId);
      const response = await clickAndWaitResponse(page, page.getByRole('button', { name: 'Create payable' }), '/api/v2/payables', 'POST');
      const res = await pageApi(page, `/api/v2/payables?q=${encodeURIComponent(invoiceId)}`);
      return { response, payable: res.body.payables[0] };
    }

    async function selectPayableRow(page, invoiceNumber) {
      await payableListViaUi(page);
      const row = page.locator('table tbody tr', { hasText: invoiceNumber });
      await row.waitFor();
      await row.locator('button').first().click();
      await page.waitForFunction((inv) => document.querySelector('aside')?.textContent?.includes(inv), invoiceNumber);
    }

    async function payableDetailApi(page, payableId) {
      const res = await pageApi(page, `/api/v2/payables/${encodeURIComponent(payableId)}`);
      return res.body?.payable;
    }

    async function externalPaymentRecord({ id, number, invoiceId, amount, status, paidAt, referenceCode }) {
      await dbQuery(
        `INSERT INTO "Payment"(id,"tenantId","hotelId","invoiceId","paymentNumber",amount,currency,status,method,"paidAt","referenceCode","createdAt","updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,'EGP',$7,'BANK_TRANSFER',$8,$9,NOW(),NOW())`,
        [id, IDS.tenantHotel, IDS.hotelId, invoiceId, number, amount, status, paidAt, referenceCode],
      );
    }

    // ================= CASE A: end-to-end happy path with failures/retries =================
    console.log('\n== CASE A: full procurement lifecycle (funder decline -> retry -> partial -> invoice -> AP -> external payments) ==');
    const a = await createOrderFlow({ quantity: 4, unitPrice: 100, deliveryFee: 20, taxAmount: 56, exceptionReason: 'Single verified supplier; urgent housekeeping replenishment requires early selection.' });
    check('A1: buyer creates RFQ, supplier submits quote, buyer selects quote -> order PENDING_APPROVAL', Boolean(a.order?.id), `${a.order.orderNumber} total=${a.order.total}`);
    await buyer.page.screenshot({ path: path.join(EVIDENCE, '01-rfq-quote-selected.png'), fullPage: true });

    // Duplicate quote submission rejected (server-side; supplier UI already hides the response button).
    const dupQuote = await assertDuplicateQuoteRejected(a.rfq);
    check('A2: duplicate supplier quote submission rejected', dupQuote.status === 409, JSON.stringify(dupQuote));
    // Duplicate RFQ idempotency key returns the same RFQ.
    const idemKey = `pg03-rfq-idem-${Date.now()}`;
    const idemFirst = await pageApi(buyer.page, '/api/v2/rfq', { method: 'POST', headers: { 'x-idempotency-key': idemKey }, body: { productId: IDS.productId, quantity: 1 } });
    const idemSecond = await pageApi(buyer.page, '/api/v2/rfq', { method: 'POST', headers: { 'x-idempotency-key': idemKey }, body: { productId: IDS.productId, quantity: 1 } });
    check('A3: duplicate RFQ idempotency key returns same RFQ without a second record', idemFirst.status === 201 && idemSecond.body?.idempotent === true && idemSecond.body?.rfq?.id === idemFirst.body?.rfq?.id, JSON.stringify({ first: idemFirst.status, second: idemSecond.status, idem: idemSecond.body?.idempotent }));

    // Unauthorized approval: buyer is GM but not the designated policy approver.
    await tryOrderAction(buyer.page, a.order.orderNumber, 'Approve');
    const buyerApproveAlert = await waitForAlertText(buyer.page).catch(() => '');
    const stillPending = await dbQuery('SELECT status FROM "Order" WHERE id = $1', [a.order.id]);
    await buyer.page.screenshot({ path: path.join(EVIDENCE, '01b-unauthorized-approval.png'), fullPage: true });
    check('A4: unauthorized buyer approval rejected and order remains PENDING_APPROVAL', stillPending.rows[0].status === 'PENDING_APPROVAL' && /APPROVAL_DELEGATE_REQUIRED|APPROVER|permission|role/i.test(buyerApproveAlert), `alert="${buyerApproveAlert}"`);

    // Designated approver approves.
    const approvedOrderA = await approveOrderViaUi(a.order);
    check('A5: designated approver approves order', approvedOrderA.status === 'APPROVED');

    // Supplier accepts order.
    const supplierAcceptedA = await supplierAcceptOrderViaUi(a.order);
    check('A6: supplier accepts approved order', supplierAcceptedA.status === 'SUPPLIER_ACCEPTED' && !supplierAcceptedA.paymentGuaranteed);

    // Funder external confirmation: decline first, then retry and accept.
    const firstAssign = await selectFunderViaUi(a.order);
    const pendingAssignmentA = firstAssign.find((row) => row.order?.orderNumber === a.order.orderNumber && row.status === 'PENDING');
    check('A7: hotel approver selects verified network funder (assignment PENDING)', Boolean(pendingAssignmentA));
    const declined = await funderDecideViaUi(a.order.orderNumber, 'DECLINE', 'Test funder decline to prove retry recovery path.');
    const declinedOrder = await dbQuery('SELECT status, "paymentGuaranteed" FROM "Order" WHERE id = $1', [a.order.id]);
    check('A8: external funder decline leaves order SUPPLIER_ACCEPTED and unguaranteed', declined.some((row) => row.status === 'DECLINED' && row.order?.orderNumber === a.order.orderNumber) && declinedOrder.rows[0].status === 'SUPPLIER_ACCEPTED' && declinedOrder.rows[0].paymentGuaranteed === false, JSON.stringify(declinedOrder.rows[0]));
    await selectFunderViaUi(a.order);
    const acceptedAssign = await funderDecideViaUi(a.order.orderNumber, 'ACCEPT', 'PG03-GUAR-0001');
    const confirmedOrderA = await dbQuery('SELECT status, "paymentGuaranteed", "paymentGuaranteeReference" FROM "Order" WHERE id = $1', [a.order.id]);
    check('A9: retry funder selection + external acceptance confirms order with guarantee', acceptedAssign.some((row) => row.status === 'ACCEPTED' && row.order?.orderNumber === a.order.orderNumber) && confirmedOrderA.rows[0].status === 'CONFIRMED' && confirmedOrderA.rows[0].paymentGuaranteed === true && confirmedOrderA.rows[0].paymentGuaranteeReference === 'PG03-GUAR-0001', JSON.stringify(confirmedOrderA.rows[0]));

    // Supplier records invoice (no mismatch on A), duplicate invoice number rejected.
    const invoiceA = await submitInvoiceViaUi(a.order, 'PG03-INV-A-001');
    await supplier.page.screenshot({ path: path.join(EVIDENCE, '02a-supplier-invoice-recorded.png'), fullPage: true });
    check('A10: supplier records invoice from locked order basis (DRAFT / ETA PENDING)', Boolean(invoiceA.invoice?.id) && invoiceA.invoice.status === 'DRAFT', JSON.stringify(invoiceA.invoice));
    const dupInvoice = await duplicateInvoiceAttemptViaUi(a.order, 'PG03-INV-A-001');
    const invoiceACount = await dbQuery('SELECT count(*)::int AS c FROM "Invoice" WHERE "invoiceNumber" = $1', ['PG03-INV-A-001']);
    check('A11: duplicate invoice submission rejected and only one invoice row exists', dupInvoice.response.status === 409 && /already exists/i.test(dupInvoice.alert) && invoiceACount.rows[0].c === 1, `alert="${dupInvoice.alert}" status=${dupInvoice.response.status} count=${invoiceACount.rows[0].c}`);

    // Dispatch is blocked until ETA clearance exists (external boundary). Then apply the local ETA fixture and retry.
    const preEtaDispatch = await attemptDispatchBeforeEtaViaUi(a.order);
    check('A12: dispatch without ETA clearance is rejected (ETA_CLEARANCE_REQUIRED) and order stays CONFIRMED', /ETA_CLEARANCE_REQUIRED/.test(preEtaDispatch.alert) && preEtaDispatch.status === 'CONFIRMED', JSON.stringify(preEtaDispatch));
    await applyExternalEtaClearanceFixture(invoiceA.invoice.id, 'A');
    const dispatchedA = await dispatchOrderViaUi(a.order);
    check('A13: retry dispatch with committed delivery time succeeds after external ETA clearance fixture', dispatchedA.status === 'IN_TRANSIT' && Boolean(dispatchedA.estimatedDelivery));

    // Partial delivery: receive/accept 2 of 4.
    const partial = await recordReceiptViaUi(a.order, { received: 2, accepted: 2, conditionNotes: 'First partial delivery accepted' });
    const partialOrderRow = await dbQuery('SELECT status FROM "Order" WHERE id = $1', [a.order.id]);
    await receiver.page.screenshot({ path: path.join(EVIDENCE, '03a-partial-receipt.png'), fullPage: true });
    check('A14: partial receipt creates GRN and moves order to PARTIALLY_DELIVERED', partial.grn?.status === 'ACCEPTED' && partialOrderRow.rows[0].status === 'PARTIALLY_DELIVERED', JSON.stringify({ grn: partial.grn, order: partialOrderRow.rows[0] }));

    // AP created before full receipt -> ON_HOLD discrepancy because invoice covers full order (420) while accepted GRN is 200 + delivery 20 = 220.
    const payableAHeld = await createPayableViaUi(finance.page, invoiceA.invoice.id);
    check('A14: payable created from invoice is held ON_HOLD while accepted receipts cover only part of the order', payableAHeld.payable?.status === 'ON_HOLD' && payableAHeld.payable?.validationStatus === 'DISCREPANCY' && /differs from accepted GRN value 200\.00 plus delivery 20\.00 by 200\.00/.test(payableAHeld.payable?.discrepancyReason ?? ''), JSON.stringify({ status: payableAHeld.payable?.status, reason: payableAHeld.payable?.discrepancyReason }));

    // Second partial receipt completes delivery.
    const finalReceipt = await recordReceiptViaUi(a.order, { received: 2, accepted: 2, conditionNotes: 'Final partial delivery accepted' });
    const deliveredA = await dbQuery('SELECT status FROM "Order" WHERE id = $1', [a.order.id]);
    check('A15: remaining receipt moves order to DELIVERED and issues supplier fee document', finalReceipt.grn?.status === 'ACCEPTED' && deliveredA.rows[0].status === 'DELIVERED', JSON.stringify({ grn: finalReceipt.grn, order: deliveredA.rows[0] }));

    // Revalidate payable from current receipts -> PENDING_APPROVAL MATCHED.
    await selectPayableRow(finance.page, 'PG03-INV-A-001');
    const revalidateRespA = await clickAndWaitResponse(finance.page, finance.page.getByRole('button', { name: 'Revalidate match' }), '/api/v2/payables/', 'PATCH');
    await finance.page.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('Payable match revalidated'));
    const revalidatedA = await payableDetailApi(finance.page, payableAHeld.payable.id);
    check('A16: revalidation after full receipt moves payable to PENDING_APPROVAL / MATCHED', revalidateRespA.status === 200 && revalidatedA.status === 'PENDING_APPROVAL' && revalidatedA.validationStatus === 'MATCHED' && revalidatedA.acceptedGrnValue === '400', JSON.stringify({ status: revalidatedA.status, validation: revalidatedA.validationStatus, accepted: revalidatedA.acceptedGrnValue }));

    // Unauthorized AP approval: buyer (GM) is not a payable approver role.
    await selectPayableRow(buyer.page, 'PG03-INV-A-001');
    const buyerApproveDisabled = await buyer.page.getByRole('button', { name: 'Approve payable' }).isDisabled();
    const buyerApproveAttempt = await pageApi(buyer.page, `/api/v2/payables/${payableAHeld.payable.id}`, { method: 'PATCH', body: { action: 'APPROVE' } });
    check('A17: unauthorized AP approval by buyer rejected (403 PAYABLE_APPROVER_ROLE_REQUIRED)', buyerApproveAttempt.status === 403 && buyerApproveAttempt.body?.error === 'PAYABLE_APPROVER_ROLE_REQUIRED' && buyerApproveDisabled === false, JSON.stringify({ attempt: buyerApproveAttempt, disabled: buyerApproveDisabled }));

    // Finance controller approves payable.
    await selectPayableRow(finance.page, 'PG03-INV-A-001');
    await finance.page.getByPlaceholder('Evidence or approval note').fill('PG-03 E2E: full receipt matched, approved by Financial Controller.');
    const approveRespA = await clickAndWaitResponse(finance.page, finance.page.getByRole('button', { name: 'Approve payable' }), '/api/v2/payables/', 'PATCH');
    await finance.page.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('Payable approved and recorded'));
    const approvedA = await payableDetailApi(finance.page, payableAHeld.payable.id);
    await finance.page.screenshot({ path: path.join(EVIDENCE, '04a-payable-approved.png'), fullPage: true });
    check('A18: Financial Controller approves matched payable (APPROVED, approved amount 476)', approveRespA.status === 200 && approvedA.status === 'APPROVED' && approvedA.approvedAmount === '476' && approvedA.approvedById === USERS.finance.userId, JSON.stringify({ status: approvedA.status, approved: approvedA.approvedAmount }));

    // External payment confirmation boundary: FAILED/PENDING records excluded; only externally confirmed PAID rows count.
    await externalPaymentRecord({ id: 'pg03-pay-a-unpaid', number: 'PG03-PAY-A-UNPAID', invoiceId: invoiceA.invoice.id, amount: 200, status: 'UNPAID', paidAt: null, referenceCode: 'UNCONFIRMED-EXT-1' });
    await externalPaymentRecord({ id: 'pg03-pay-a-pending', number: 'PG03-PAY-A-PENDING', invoiceId: invoiceA.invoice.id, amount: 276, status: 'PENDING', paidAt: null, referenceCode: 'PENDING-EXT-1' });
    await selectPayableRow(finance.page, 'PG03-INV-A-001');
    await clickAndWaitResponse(finance.page, finance.page.getByRole('button', { name: 'Refresh reconciliation' }), '/api/v2/payables/', 'PATCH');
    await finance.page.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('reconciliation refreshed'));
    const afterFailed = await payableDetailApi(finance.page, payableAHeld.payable.id);
    check('A19: unconfirmed/overdue-for-confirmation external payment records are shown but excluded from settlement', afterFailed.status === 'APPROVED' && afterFailed.paidAmount === '0' && afterFailed.reconciliation.confirmedPaidAmount === 0 && afterFailed.payments.length === 2, JSON.stringify({ status: afterFailed.status, paid: afterFailed.paidAmount, confirmed: afterFailed.reconciliation.confirmedPaidAmount, payments: afterFailed.payments.length }));

    // Externally confirmed partial payment 200 -> PARTIALLY_PAID remaining 276.
    await externalPaymentRecord({ id: 'pg03-pay-a-confirmed-1', number: 'PG03-PAY-A-CONF-1', invoiceId: invoiceA.invoice.id, amount: 200, status: 'PAID', paidAt: new Date().toISOString(), referenceCode: 'EXT-CONF-1' });
    await selectPayableRow(finance.page, 'PG03-INV-A-001');
    await clickAndWaitResponse(finance.page, finance.page.getByRole('button', { name: 'Refresh reconciliation' }), '/api/v2/payables/', 'PATCH');
    await finance.page.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('reconciliation refreshed'));
    const afterPartialPay = await payableDetailApi(finance.page, payableAHeld.payable.id);
    check('A20: reconciliation reflects externally confirmed partial payment (PARTIALLY_PAID, remaining 276)', afterPartialPay.status === 'PARTIALLY_PAID' && afterPartialPay.paidAmount === '200' && afterPartialPay.reconciliation.remaining === 276, JSON.stringify({ status: afterPartialPay.status, paid: afterPartialPay.paidAmount, remaining: afterPartialPay.reconciliation.remaining }));

    // Externally confirmed final payment 276 -> PAID remaining 0.
    await externalPaymentRecord({ id: 'pg03-pay-a-confirmed-2', number: 'PG03-PAY-A-CONF-2', invoiceId: invoiceA.invoice.id, amount: 276, status: 'PAID', paidAt: new Date().toISOString(), referenceCode: 'EXT-CONF-2' });
    await selectPayableRow(finance.page, 'PG03-INV-A-001');
    await clickAndWaitResponse(finance.page, finance.page.getByRole('button', { name: 'Refresh reconciliation' }), '/api/v2/payables/', 'PATCH');
    await finance.page.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('reconciliation refreshed'));
    const afterFullPay = await payableDetailApi(finance.page, payableAHeld.payable.id);
    check('A21: reconciliation reaches PAID when externally confirmed payments cover the approved amount', afterFullPay.status === 'PAID' && afterFullPay.paidAmount === '476' && afterFullPay.reconciliation.remaining === 0, JSON.stringify({ status: afterFullPay.status, paid: afterFullPay.paidAmount, remaining: afterFullPay.reconciliation.remaining }));
    await finance.page.screenshot({ path: path.join(EVIDENCE, '02-ap-reconciled-paid.png'), fullPage: true });

    // Duplicate payable creation is idempotent.
    const dupPayable = await createPayableViaUi(finance.page, invoiceA.invoice.id);
    const payableCount = await dbQuery('SELECT count(*)::int AS c FROM "Payable" WHERE "invoiceId" = $1', [invoiceA.invoice.id]);
    check('A22: duplicate create-from-invoice returns idempotent existing payable', dupPayable.response.status === 200 && dupPayable.response.body?.idempotent === true && payableCount.rows[0].c === 1, JSON.stringify({ status: dupPayable.response.status, idempotent: dupPayable.response.body?.idempotent, count: payableCount.rows[0].c }));

    // ================= CASE B: rejected GRN then retry/recovery =================
    console.log('\n== CASE B: rejected GRN -> retry accepted -> payable revalidation ==');
    const b = await createOrderFlow({ quantity: 2, unitPrice: 120, deliveryFee: 15, taxAmount: 38.5, exceptionReason: 'Single verified supplier; urgent replacement towels for arriving group.' });
    await approveOrderViaUi(b.order);
    await supplierAcceptOrderViaUi(b.order);
    await selectFunderViaUi(b.order);
    await funderDecideViaUi(b.order.orderNumber, 'ACCEPT', 'PG03-GUAR-0002');
    const invoiceB = await submitInvoiceViaUi(b.order, 'PG03-INV-B-001');
    await applyExternalEtaClearanceFixture(invoiceB.invoice.id, 'B');
    await dispatchOrderViaUi(b.order);
    const orderBConfirmed = await dbQuery('SELECT status, "paymentGuaranteed" FROM "Order" WHERE id = $1', [b.order.id]);
    check('B1: second order confirmed/guaranteed/dispatched and invoice recorded', orderBConfirmed.rows[0].status === 'IN_TRANSIT' && orderBConfirmed.rows[0].paymentGuaranteed === true && Boolean(invoiceB.invoice?.id));

    // First receipt rejects all delivered units (received 2, accepted 0).
    await recordReceiptViaUi(b.order, { received: 2, accepted: 0, rejectionReason: 'Cartons damaged and water-stained on arrival', conditionNotes: 'Rejected entire delivery at dock' });
    const rejectedGrnRow = await dbQuery('SELECT id, status FROM "GoodsReceiptNote" WHERE "orderId" = $1 ORDER BY "createdAt" DESC LIMIT 1', [b.order.id]);
    const rejectedOrderRow = await dbQuery('SELECT status FROM "Order" WHERE id = $1', [b.order.id]);
    await receiver.page.screenshot({ path: path.join(EVIDENCE, '05a-rejected-grn.png'), fullPage: true });
    check('B2: rejected GRN persisted as REJECTED while order stays receivable', rejectedGrnRow.rows[0].status === 'REJECTED' && rejectedOrderRow.rows[0].status === 'PARTIALLY_DELIVERED', JSON.stringify({ grn: rejectedGrnRow.rows[0], order: rejectedOrderRow.rows[0] }));

    // Payable created after rejected-only receipt -> ON_HOLD no accepted GRN.
    const payableBHeld = await createPayableViaUi(finance.page, invoiceB.invoice.id);
    check('B3: payable created with only a rejected GRN is held ON_HOLD (no accepted goods receipt)', payableBHeld.payable?.status === 'ON_HOLD' && /No accepted goods receipt/.test(payableBHeld.payable?.discrepancyReason ?? ''), JSON.stringify({ status: payableBHeld.payable?.status, reason: payableBHeld.payable?.discrepancyReason }));

    // Retry delivery: accepted receipt for full quantity.
    const retryReceipt = await recordReceiptViaUi(b.order, { received: 2, accepted: 2, conditionNotes: 'Replacement delivery accepted after rejection' });
    const retryOrderRow = await dbQuery('SELECT status FROM "Order" WHERE id = $1', [b.order.id]);
    check('B4: retry receipt after rejection succeeds and delivers order', retryReceipt.grn?.status === 'ACCEPTED' && retryOrderRow.rows[0].status === 'DELIVERED', JSON.stringify({ grn: retryReceipt.grn, order: retryOrderRow.rows[0] }));

    await selectPayableRow(finance.page, 'PG03-INV-B-001');
    const revalidateRespB = await clickAndWaitResponse(finance.page, finance.page.getByRole('button', { name: 'Revalidate match' }), '/api/v2/payables/', 'PATCH');
    await finance.page.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('Payable match revalidated'));
    const revalidatedB = await payableDetailApi(finance.page, payableBHeld.payable.id);
    check('B5: revalidation after accepted retry receipt matches payable (accepted 240 + delivery 15 = invoice 255)', revalidateRespB.status === 200 && revalidatedB.status === 'PENDING_APPROVAL' && revalidatedB.validationStatus === 'MATCHED' && revalidatedB.acceptedGrnValue === '240' && revalidatedB.invoiceSubtotal === '255', JSON.stringify({ status: revalidatedB.status, accepted: revalidatedB.acceptedGrnValue, subtotal: revalidatedB.invoiceSubtotal }));

    // ================= CASE C: quantity discrepancy + invoice basis mismatch =================
    console.log('\n== CASE C: invoice price mismatch blocked; accepted quantity shortfall holds payable ==');
    const c = await createOrderFlow({ quantity: 4, unitPrice: 80, deliveryFee: 10, taxAmount: 44.8, exceptionReason: 'Single verified supplier; recurring monthly linen order requires early confirmation.' });
    await approveOrderViaUi(c.order);
    await supplierAcceptOrderViaUi(c.order);
    await selectFunderViaUi(c.order);
    await funderDecideViaUi(c.order.orderNumber, 'ACCEPT', 'PG03-GUAR-0003');
    const invoiceC = await submitInvoiceViaUi(c.order, 'PG03-INV-C-001', { mismatchFirst: true });
    const invoiceCRows = await dbQuery('SELECT id, "invoiceNumber" FROM "Invoice" WHERE "invoiceNumber" = $1', ['PG03-INV-C-001']);
    check('C1: altered invoice price is rejected (INVOICE_BASIS_MISMATCH); corrected submission persists once', Boolean(invoiceC.invoice?.id) && /INVOICE_BASIS_MISMATCH/.test(invoiceC.mismatchAlert ?? '') && invoiceCRows.rows.length === 1, `alert="${invoiceC.mismatchAlert}"`);
    await applyExternalEtaClearanceFixture(invoiceC.invoice.id, 'C');
    await dispatchOrderViaUi(c.order);

    // Receive 4, accept 3, reject 1 -> PARTIALLY_ACCEPTED; invoice full basis 330 vs 250 (240+10) => discrepancy 80.
    await recordReceiptViaUi(c.order, { received: 4, accepted: 3, rejectionReason: 'One box short/expired on inspection', conditionNotes: 'Accepted 3 of 4 boxes' });
    const payableCHeld = await createPayableViaUi(finance.page, invoiceC.invoice.id);
    check('C2: quantity shortfall creates ON_HOLD payable with discrepancy of 80', payableCHeld.payable?.status === 'ON_HOLD' && payableCHeld.payable?.validationStatus === 'DISCREPANCY' && /differs from accepted GRN value 240\.00 plus delivery 10\.00 by 80\.00/.test(payableCHeld.payable?.discrepancyReason ?? ''), JSON.stringify({ status: payableCHeld.payable?.status, reason: payableCHeld.payable?.discrepancyReason }));
    const approveHeldAttempt = await pageApi(finance.page, `/api/v2/payables/${payableCHeld.payable.id}`, { method: 'PATCH', body: { action: 'APPROVE' } });
    check('C3: held discrepancy payable cannot be approved (409 PAYABLE_NOT_APPROVABLE)', approveHeldAttempt.status === 409 && approveHeldAttempt.body?.error === 'PAYABLE_NOT_APPROVABLE', JSON.stringify(approveHeldAttempt));
    await selectPayableRow(finance.page, 'PG03-INV-C-001');
    const approveDisabled = await finance.page.getByRole('button', { name: 'Approve payable' }).isDisabled();
    const revalidateRespC = await clickAndWaitResponse(finance.page, finance.page.getByRole('button', { name: 'Revalidate match' }), '/api/v2/payables/', 'PATCH');
    await finance.page.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('Payable match'));
    const revalidatedC = await payableDetailApi(finance.page, payableCHeld.payable.id);
    check('C4: revalidation keeps genuine quantity discrepancy ON_HOLD and approve disabled', revalidateRespC.status === 200 && approveDisabled && revalidatedC.status === 'ON_HOLD' && revalidatedC.validationStatus === 'DISCREPANCY', JSON.stringify({ disabled: approveDisabled, status: revalidatedC.status }));
    await finance.page.screenshot({ path: path.join(EVIDENCE, '03-discrepancy-held.png'), fullPage: true });

    // ================= authorization / session / tenant isolation =================
    console.log('\n== AUTH: cross-tenant, role and unauthenticated boundaries ==');
    const otherOrders = await pageApi(otherHotel.page, '/api/v2/orders');
    const otherDetail = await pageApi(otherHotel.page, `/api/v2/orders/${encodeURIComponent(a.order.id)}`);
    const otherOrderPatch = await pageApi(otherHotel.page, '/api/v2/orders', { method: 'PATCH', body: { id: a.order.id, status: 'APPROVED' } });
    const otherPayable = await pageApi(otherHotel.page, `/api/v2/payables/${encodeURIComponent(payableAHeld.payable.id)}`);
    const otherPayableCreate = await pageApi(otherHotel.page, '/api/v2/payables', { method: 'POST', body: { invoiceId: invoiceA.invoice.id } });
    const otherPayablesList = await pageApi(otherHotel.page, '/api/v2/payables');
    check('AUTH1: cross-tenant order/payable reads and actions are denied / empty', otherOrders.status === 200 && otherOrders.body.orders.length === 0 && otherDetail.status === 404 && otherOrderPatch.status === 404 && otherPayable.status === 404 && otherPayableCreate.status === 404 && otherPayablesList.body.payables.length === 0, JSON.stringify({ orders: otherOrders.body.orders.length, detail: otherDetail.status, patch: otherOrderPatch.status, payable: otherPayable.status, create: otherPayableCreate.status }));

    // Supplier cannot open the hotel AP page or API.
    const supplierPayablesApi = await pageApi(supplier.page, '/api/v2/payables');
    await supplier.page.goto(`${BASE}/payables`, { waitUntil: 'networkidle' });
    const supplierPayablesUrl = supplier.page.url();
    check('AUTH2: supplier is refused AP API (403) and redirected away from /payables', supplierPayablesApi.status === 403 && /access=denied/.test(supplierPayablesUrl), JSON.stringify({ api: supplierPayablesApi.status, url: supplierPayablesUrl.replace(BASE, '') }));

    // Unsigned-in requests are refused by proxy.ts; sign-out removes the real Clerk session.
    const anonContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    contexts.push(anonContext);
    const anonPage = await anonContext.newPage();
    const anonApiResponse = await anonPage.request.get(`${BASE}/api/v2/orders`);
    await anonPage.goto(`${BASE}/payables`, { waitUntil: 'networkidle' });
    check('AUTH3: unauthenticated API returns 401 and protected page redirects to /login', anonApiResponse.status() === 401 && /\/login/.test(anonPage.url()), JSON.stringify({ api: anonApiResponse.status(), url: anonPage.url().replace(BASE, '') }));

    // Signed-out session (Clerk signOut) -> API unauthenticated.
    const tempSession = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    contexts.push(tempSession);
    const tempPage = await tempSession.newPage();
    await tempPage.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await clerk.signIn({ emailAddress: USERS.receiver.email, page: tempPage });
    const beforeSignOut = await tempPage.request.get(`${BASE}/api/v2/me`);
    await clerk.signOut({ page: tempPage });
    const afterSignOut = await tempPage.request.get(`${BASE}/api/v2/orders`);
    await tempPage.goto(`${BASE}/payables`, { waitUntil: 'networkidle' });
    check('AUTH4: real Clerk sign-out ends the session; protected API returns 401 and /payables redirects to /login', beforeSignOut.status() === 200 && afterSignOut.status() === 401 && /\/login/.test(tempPage.url()), JSON.stringify({ before: beforeSignOut.status(), after: afterSignOut.status(), url: tempPage.url().replace(BASE, '') }));

    // Real Clerk session revocation (session no longer valid) -> protected API/page reject the old cookie session.
    const revokedSession = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    contexts.push(revokedSession);
    const revokedPage = await revokedSession.newPage();
    await revokedPage.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await clerk.signIn({ emailAddress: USERS.receiver.email, page: revokedPage });
    const sessionId = await revokedPage.evaluate(() => window.Clerk?.session?.id ?? null);
    if (!sessionId) throw new Error('could not resolve Clerk session id for revocation check');
    const sessionCookie = (await revokedSession.cookies()).find((cookie) => cookie.name === '__session');
    let tokenExpiresAt = null;
    if (sessionCookie?.value?.includes('.')) {
      try {
        const payload = JSON.parse(Buffer.from(sessionCookie.value.split('.')[1], 'base64url').toString());
        tokenExpiresAt = Number(payload.exp) * 1000;
      } catch { tokenExpiresAt = null; }
    }
    if (!tokenExpiresAt) throw new Error('could not resolve session token expiry for the session-expiry check');
    const revokedAt = await clerkBackend.sessions.revokeSession(sessionId);
    // Clerk's short-lived session JWT remains verifiable until its exp; after
    // expiry the revoked session must no longer refresh or pass middleware.
    const waitMs = Math.max(0, tokenExpiresAt + 2000 - Date.now());
    await sleep(waitMs);
    const revokedApiResponse = await revokedPage.request.get(`${BASE}/api/v2/me`);
    await revokedPage.goto(`${BASE}/orders`, { waitUntil: 'networkidle' });
    check('AUTH5: revoked Clerk session is rejected after token expiry (401 API; protected page redirects to /login)', (revokedAt?.status === 'revoked' || revokedAt?.id === sessionId) && revokedApiResponse.status() === 401 && /\/login/.test(revokedPage.url()), JSON.stringify({ revokedStatus: revokedAt?.status, waitedMs: waitMs, api: revokedApiResponse.status(), url: revokedPage.url().replace(BASE, '') }));

    // ================= independent DB verification =================
    console.log('\n== DB verification ==');
    const orderA = (await dbQuery('SELECT id, "orderNumber", status, "paymentGuaranteed", "paymentGuaranteeReference" FROM "Order" WHERE id = $1', [a.order.id])).rows[0];
    const grnsA = (await dbQuery('SELECT id, "grnNumber", status, "orderId" FROM "GoodsReceiptNote" WHERE "orderId" = $1 ORDER BY "createdAt" ASC', [a.order.id])).rows;
    const payableA = (await dbQuery('SELECT id, status, "approvedAmount", "paidAmount", "creditNoteAmount", "validationStatus" FROM "Payable" WHERE "invoiceId" = $1', [invoiceA.invoice.id])).rows[0];
    const auditA = (await dbQuery(`SELECT "actionType", changes FROM "AuditLog" WHERE "tenantId" = $1 AND "entityId" IN ($2, $3) ORDER BY "createdAt" ASC`, [IDS.tenantHotel, a.order.id, invoiceA.invoice.id])).rows;
    const feeDocA = (await dbQuery('SELECT "feeNumber", "feeBase", "appliedRate", "feeAmount" FROM "SupplierFeeInvoice" WHERE "orderId" = $1', [a.order.id])).rows;
    const ledgerA = await dbQuery('SELECT "eventCount" FROM "NetworkTransaction" WHERE "orderId" = $1', [a.order.id]);
    const orderB = (await dbQuery('SELECT status FROM "Order" WHERE id = $1', [b.order.id])).rows[0];
    const grnsB = (await dbQuery('SELECT status FROM "GoodsReceiptNote" WHERE "orderId" = $1 ORDER BY "createdAt" ASC', [b.order.id])).rows.map((r) => r.status);
    const orderC = (await dbQuery('SELECT status FROM "Order" WHERE id = $1', [c.order.id])).rows[0];
    const payableC = (await dbQuery('SELECT status, "validationStatus" FROM "Payable" WHERE "invoiceId" = $1', [invoiceC.invoice.id])).rows[0];
    check('DB1: order A persisted DELIVERED, guaranteed, with 2 accepted GRNs and fee document', orderA?.status === 'DELIVERED' && orderA?.paymentGuaranteed === true && grnsA.length === 2 && grnsA.every((g) => g.status === 'ACCEPTED') && feeDocA.length === 1, JSON.stringify({ order: orderA, grns: grnsA.map((g) => g.status), fee: feeDocA[0] }));
    check('DB2: payable A persisted APPROVED -> PAID with 476 approved/paid and audit trail', payableA?.status === 'PAID' && Number(payableA.approvedAmount) === 476 && Number(payableA.paidAmount) === 476 && auditA.some((row) => row.changes?.kind === 'PAYABLE_CREATED') && auditA.some((row) => row.changes?.kind === 'PAYABLE_REVALIDATED') && auditA.some((row) => row.changes?.kind === 'PAYABLE_APPROVED') && auditA.some((row) => row.changes?.kind === 'PAYABLE_RECONCILED'), JSON.stringify({ payable: payableA, auditKinds: auditA.map((x) => x.changes?.kind).filter(Boolean) }));
    check('DB3: order B has REJECTED then ACCEPTED GRNs and DELIVERED status', orderB?.status === 'DELIVERED' && grnsB.length === 2 && grnsB[0] === 'REJECTED' && grnsB[1] === 'ACCEPTED', JSON.stringify({ order: orderB, grns: grnsB }));
    check('DB4: order C remains PARTIALLY_DELIVERED and payable C stays ON_HOLD/DISCREPANCY', orderC?.status === 'PARTIALLY_DELIVERED' && payableC?.status === 'ON_HOLD' && payableC?.validationStatus === 'DISCREPANCY', JSON.stringify({ order: orderC, payable: payableC }));
    check('DB5: network transaction ledger recorded events for order A chain', ledgerA.rows.length === 1 && Number(ledgerA.rows[0].eventCount) >= 5, JSON.stringify(ledgerA.rows[0]));

    // Screenshots for evidence (captured after key states).
    await buyer.page.goto(`${BASE}/workspace/marketplace`, { waitUntil: 'networkidle' });
    await buyer.page.screenshot({ path: path.join(EVIDENCE, '04-buyer-marketplace.png'), fullPage: true });
    await approver.page.goto(`${BASE}/funding`, { waitUntil: 'networkidle' });
    await approver.page.screenshot({ path: path.join(EVIDENCE, '05-funding-workflow.png'), fullPage: true });
    await supplier.page.goto(`${BASE}/invoices`, { waitUntil: 'networkidle' });
    await supplier.page.screenshot({ path: path.join(EVIDENCE, '06-supplier-invoices.png'), fullPage: true });
    await receiver.page.goto(`${BASE}/orders`, { waitUntil: 'networkidle' });
    await receiver.page.screenshot({ path: path.join(EVIDENCE, '07-receiver-orders.png'), fullPage: true });
  } finally {
    if (browser) await browser.close().catch(() => {});
    for (const ctx of contexts) { try { await ctx.close(); } catch { /* ignore */ } }
    await db.end().catch(() => {});
    if (server) { try { server.kill('SIGTERM'); } catch { /* ignore */ } }
  }

  const failed = results.filter((r) => !r.ok);
  const report = {
    generatedAt: new Date().toISOString(),
    database: DB_URL,
    baseUrl: BASE,
    transport: 'Real Next.js app (proxy.ts + Clerk middleware + server pages + route handlers) with real Clerk test-instance sessions via @clerk/testing ticket sign-in and local Postgres hv_pg03_e2e',
    externalBoundaries: [
      'Clerk test instance (probable-locust-9748.clerk.accounts.dev) — test identities only, no production account',
      'Funder decision exercised via test-instance funder user in the actual funding UI/route; not a real lender approval',
      'ETA clearance fixture applied directly to local Postgres after proving the ETA_CLEARANCE_REQUIRED gate; not a real ETA submission or clearance',
      'Payments inserted directly as external provider confirmation fixtures (UNPAID/PENDING/PAID); HV did not execute any payment',
    ],
    total: results.length,
    passed: results.length - failed.length,
    failed: failed.length,
    results,
    screenshots: fs.readdirSync(EVIDENCE).filter((f) => f.endsWith('.png')).sort(),
  };
  fs.writeFileSync(path.join(EVIDENCE, 'browser-verification.json'), JSON.stringify(report, null, 2));
  console.log(`\nSUMMARY total=${report.total} passed=${report.passed} failed=${report.failed}`);
  process.exitCode = failed.length ? 1 : 0;
}

main().catch((error) => {
  console.error('PG03_E2E_ERROR', error?.message ?? error);
  process.exit(1);
});
