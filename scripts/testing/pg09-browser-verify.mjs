/**
 * PG-09 Accounts Payable browser verification (LOCAL-ONLY).
 *
 * Renders the real `components/v2/payables-client.tsx` (built with Vite) in
 * Chromium against the real Next.js API route handlers
 * (`app/api/v2/payables/**`) and a real local Postgres database
 * (`hv_credit_sandbox` on 127.0.0.1:55432), using the local-only actor seam in
 * `lib/v2-auth.ts`. It never touches production, never mints auth cookies and
 * never suppresses Clerk in `proxy.ts`.
 *
 * Run: node scripts/testing/pg09-browser-verify.mjs
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { chromium } from 'playwright';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DB_URL = 'postgresql://postgres@127.0.0.1:55432/hv_credit_sandbox';
const EVIDENCE = path.join(REPO, 'docs/release-readiness/evidence/pg09');

if (!/^postgresql:\/\/postgres@127\.0\.0\.1:55432\/hv_credit_sandbox$/.test(DB_URL)) {
  throw new Error('PG-09 browser verification only runs against the local scratch database.');
}

fs.mkdirSync(EVIDENCE, { recursive: true });

async function resetFixture() {
  const pool = new pg.Pool({ connectionString: DB_URL });
  const q = (sql, params = []) => pool.query(sql, params);
  const now = new Date().toISOString();
  const dueSoon = new Date(Date.now() + 3 * 86400000).toISOString();
  const overdue = new Date(Date.now() - 2 * 86400000).toISOString();
  const T = 'tenant-ap-pg09';
  const OT = 'tenant-ap-other';
  const H = 'hotel-ap-pg09';
  const OH = 'hotel-ap-other';
  const S = 'supplier-ap-pg09';
  const OS = 'supplier-ap-other';

  await q(`DELETE FROM "AuditLog" WHERE "entityId" IN ('inv-ap-001','inv-ap-002','inv-ap-003','inv-ap-004','inv-ap-other','pay-ap-001','pay-ap-002','pay-ap-other')`);
  await q(`DELETE FROM "Payable" WHERE "invoiceId" IN ('inv-ap-003','inv-ap-004','inv-ap-other')`);
  await q(`UPDATE "Payable" SET status='PENDING_APPROVAL', "approvedAmount"=NULL, "approvalNote"=NULL, "approvedById"=NULL, "approvedAt"=NULL, "creditNoteAmount"=0, "paidAmount"=0 WHERE id='pay-ap-001'`);
  await q(`UPDATE "Payable" SET status='APPROVED', "approvedAmount"=2500, "creditNoteAmount"=0, "paidAmount"=500 WHERE id='pay-ap-002'`);
  await q(`INSERT INTO "Payable"(id,"tenantId","hotelId","supplierId","orderId","invoiceId",currency,"invoiceSubtotal","invoiceTax","invoiceTotal","creditNoteAmount","paidAmount",status,"validationStatus","dueDate","createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,'EGP',999,0,999,0,0,'PENDING_APPROVAL','MATCHED',$7,NOW(),NOW()) ON CONFLICT ("invoiceId") DO NOTHING`, ['pay-ap-other', OT, OH, OS, 'ord-ap-other', 'inv-ap-other', dueSoon]);

  await q(`INSERT INTO "Tenant"(id,name,slug,status,"createdAt","updatedAt") VALUES ($1,$2,$3,'ACTIVE',NOW(),NOW()) ON CONFLICT (id) DO NOTHING`, [T, 'AP PG09 Tenant', 'ap-pg09-tenant']);
  await q(`INSERT INTO "Tenant"(id,name,slug,status,"createdAt","updatedAt") VALUES ($1,$2,$3,'ACTIVE',NOW(),NOW()) ON CONFLICT (id) DO NOTHING`, [OT, 'Other Tenant', 'other-tenant-ap']);
  await q(`INSERT INTO "Hotel"(id,"tenantId",name,"taxId",city,governorate,status,"createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,'ACTIVE',NOW(),NOW()) ON CONFLICT (id) DO NOTHING`, [H, T, 'Cairo Nile Hotel', 'TAX-AP-001', 'Cairo', 'Cairo']);
  await q(`INSERT INTO "Hotel"(id,"tenantId",name,"taxId",city,governorate,status,"createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,'ACTIVE',NOW(),NOW()) ON CONFLICT (id) DO NOTHING`, [OH, OT, 'Other Hotel', 'TAX-OTHER-001', 'Alex', 'Alex']);
  await q(`INSERT INTO "Supplier"(id,"tenantId",name,"taxId",city,governorate,email,status,"createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,$7,'ACTIVE',NOW(),NOW()) ON CONFLICT (id) DO NOTHING`, [S, T, 'Fresh Farms Egypt', 'SUP-TAX-001', 'Cairo', 'Cairo', 'fresh@example.com']);
  await q(`INSERT INTO "Supplier"(id,"tenantId",name,"taxId",city,governorate,email,status,"createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,$7,'ACTIVE',NOW(),NOW()) ON CONFLICT (id) DO NOTHING`, [OS, OT, 'Other Supplier', 'SUP-TAX-OTHER', 'Alex', 'Alex', 'other@example.com']);
  await q(`INSERT INTO "Role"(id,"tenantId",name,"isGlobal","createdAt","updatedAt") VALUES ($1,$2,'ACCOUNTING',false,NOW(),NOW()) ON CONFLICT (id) DO NOTHING`, ['role-ap-finance', T]);
  for (const code of ['finance:read', 'finance:manage', 'order:read']) {
    const r = await q(`INSERT INTO "Permission"(id,code,name,"createdAt") VALUES ($1,$2,$2,NOW()) ON CONFLICT (code) DO UPDATE SET name=EXCLUDED.name RETURNING id`, ['perm-' + code.replace(':', '-'), code]);
    await q(`INSERT INTO "RolePermission"("roleId","permissionId","assignedAt") VALUES ($1,$2,NOW()) ON CONFLICT ("roleId","permissionId") DO NOTHING`, ['role-ap-finance', r.rows[0].id]);
  }

  const users = [
    ['user-ap-pg09', 'ap.operator@example.com', 'AP Operator', 'HOTEL', T, H, 'FINANCIAL_CONTROLLER'],
    ['user-ap-viewer', 'ap.viewer@example.com', 'AP Viewer', 'HOTEL', T, H, 'RECEIVING_CLERK'],
    ['user-ap-supplier', 'ap.supplier@example.com', 'AP Supplier', 'SUPPLIER', T, H, 'OWNER'],
    ['user-ap-other', 'ap.other@example.com', 'AP Other Tenant', 'HOTEL', OT, OH, 'FINANCIAL_CONTROLLER'],
  ];
  for (const [id, email, name, platformRole, tenantId, hotelId, role] of users) {
    await q(`INSERT INTO "User"(id,email,name,"clerkUserId","platformRole","tenantId","hotelId","roleId",role,status,"createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,$7,'role-ap-finance',$8,'ACTIVE',NOW(),NOW()) ON CONFLICT (id) DO UPDATE SET role=EXCLUDED.role,status='ACTIVE',"tenantId"=EXCLUDED."tenantId","hotelId"=EXCLUDED."hotelId","platformRole"=EXCLUDED."platformRole"`, [id, email, name, 'clerk-' + id, platformRole, tenantId, hotelId, role]);
  }

  for (const [id, orderNumber, total] of [['ord-ap-001', 'PO-2026-001', 1500], ['ord-ap-002', 'PO-2026-002', 2500], ['ord-ap-003', 'PO-2026-003', 1500], ['ord-ap-004', 'PO-2026-004', 500], ['ord-ap-other', 'PO-OTHER-001', 999]]) {
    if (id === 'ord-ap-other') {
      await q(`INSERT INTO "Order"(id,"tenantId","hotelId","supplierId","requesterId",status,total,currency,"orderNumber","createdAt","updatedAt") VALUES ($1,$2,$3,$4,'user-ap-other','CONFIRMED',$5,'EGP',$6,NOW(),NOW()) ON CONFLICT (id) DO NOTHING`, [id, OT, OH, OS, total, orderNumber]);
    } else {
      await q(`INSERT INTO "Order"(id,"tenantId","hotelId","supplierId","requesterId",status,total,currency,"orderNumber","createdAt","updatedAt") VALUES ($1,$2,$3,$4,'user-ap-pg09','CONFIRMED',$5,'EGP',$6,NOW(),NOW()) ON CONFLICT (id) DO NOTHING`, [id, T, H, S, total, orderNumber]);
    }
  }

  for (const [id, invoiceNumber, orderId, hotelId, supplierId, tenantId, total, dueDate] of [
    ['inv-ap-001', 'INV-2026-001', 'ord-ap-001', H, S, T, 1500, dueSoon],
    ['inv-ap-002', 'INV-2026-002', 'ord-ap-002', H, S, T, 2500, overdue],
    ['inv-ap-003', 'INV-2026-003', 'ord-ap-003', H, S, T, 1500, dueSoon],
    ['inv-ap-004', 'INV-2026-004', 'ord-ap-004', H, S, T, 500, dueSoon],
    ['inv-ap-other', 'INV-OTHER-001', 'ord-ap-other', OH, OS, OT, 999, dueSoon],
  ]) {
    await q(`INSERT INTO "Invoice"(id,"tenantId","hotelId","supplierId","orderId","invoiceNumber",status,"issueDate","dueDate",subtotal,"vatAmount",total,"netPayable",currency,"createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,'ISSUED',$7,$8,$9,0,$9,$9,'EGP',NOW(),NOW()) ON CONFLICT (id) DO NOTHING`, [id, tenantId, hotelId, supplierId, orderId, invoiceNumber, now, dueDate, total]);
  }

  await q(`INSERT INTO "Payable"(id,"tenantId","hotelId","supplierId","orderId","invoiceId",currency,"invoiceSubtotal","invoiceTax","invoiceTotal","creditNoteAmount","paidAmount",status,"validationStatus","dueDate","createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,'EGP',1500,0,1500,0,0,'PENDING_APPROVAL','MATCHED',$7,NOW(),NOW()) ON CONFLICT ("invoiceId") DO NOTHING`, ['pay-ap-001', T, H, S, 'ord-ap-001', 'inv-ap-001', dueSoon]);
  await q(`INSERT INTO "Payable"(id,"tenantId","hotelId","supplierId","orderId","invoiceId",currency,"invoiceSubtotal","invoiceTax","invoiceTotal","approvedAmount","creditNoteAmount","paidAmount",status,"validationStatus","dueDate","approvedById","approvedAt","createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,'EGP',2500,0,2500,2500,0,500,'APPROVED','MATCHED',$7,'user-ap-pg09',$8,NOW(),NOW()) ON CONFLICT ("invoiceId") DO NOTHING`, ['pay-ap-002', T, H, S, 'ord-ap-002', 'inv-ap-002', overdue, now]);
  await q(`INSERT INTO "Payment"(id,"tenantId","hotelId","invoiceId","paymentNumber",amount,currency,status,method,"paidAt","referenceCode","createdAt","updatedAt") VALUES ($1,$2,$3,$4,'PMT-AP-001',500,'EGP','PAID','BANK_TRANSFER',$5,'BANK-REF-1',NOW(),NOW()) ON CONFLICT (id) DO NOTHING`, ['paymt-ap-001', T, H, 'inv-ap-002', now]);
  await q(`INSERT INTO "CreditNote"(id,"tenantId",number,"invoiceId",amount,currency,reason,status,"createdAt") VALUES ($1,$2,$3,$4,200,'EGP','Damaged goods credit','ISSUED',NOW()) ON CONFLICT (id) DO NOTHING`, ['cn-ap-002', T, 'CN-2026-002', 'inv-ap-002']);

  for (const [id, sku, name] of [['prod-ap-001', 'AP-SKU-001', 'Fresh Produce Box'], ['prod-ap-002', 'AP-SKU-002', 'Housekeeping Pack']]) {
    await q(`INSERT INTO "Product"(id,"tenantId","supplierId",sku,name,category,status,source,"unitOfMeasure","unitPrice","createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,'CONSUMABLES','ACTIVE','MANUAL','box',1,NOW(),NOW()) ON CONFLICT (id) DO NOTHING`, [id, T, S, sku, name]);
  }
  await q(`INSERT INTO "OrderItem"(id,"orderId","productId",quantity,"unitPrice","creditPrice",total) VALUES ($1,$2,$3,2,750,750,1500) ON CONFLICT (id) DO NOTHING`, ['oi-ap-003', 'ord-ap-003', 'prod-ap-001']);
  await q(`INSERT INTO "OrderItem"(id,"orderId","productId",quantity,"unitPrice","creditPrice",total) VALUES ($1,$2,$3,1,400,400,500) ON CONFLICT (id) DO NOTHING`, ['oi-ap-004', 'ord-ap-004', 'prod-ap-002']);
  for (const [id, num, orderId] of [['grn-ap-003', 'GRN-2026-003', 'ord-ap-003'], ['grn-ap-004', 'GRN-2026-004', 'ord-ap-004']]) {
    await q(`INSERT INTO "GoodsReceiptNote"(id,"grnNumber",status,"orderId","hotelId","supplierId","tenantId","receivedAt","acceptedAt","createdAt","updatedAt") VALUES ($1,$2,'ACCEPTED',$3,$4,$5,$6,NOW(),NOW(),NOW(),NOW()) ON CONFLICT (id) DO NOTHING`, [id, num, orderId, H, S, T]);
  }
  await q(`INSERT INTO "GrnLineItem"(id,"grnId","orderItemId","productId","orderedQuantity","receivedQuantity","acceptedQuantity","rejectedQuantity") VALUES ($1,$2,$3,$4,2,2,2,0) ON CONFLICT (id) DO NOTHING`, ['gli-ap-003', 'grn-ap-003', 'oi-ap-003', 'prod-ap-001']);
  await q(`INSERT INTO "GrnLineItem"(id,"grnId","orderItemId","productId","orderedQuantity","receivedQuantity","acceptedQuantity","rejectedQuantity") VALUES ($1,$2,$3,$4,1,1,1,0) ON CONFLICT (id) DO NOTHING`, ['gli-ap-004', 'grn-ap-004', 'oi-ap-004', 'prod-ap-002']);

  await pool.end();
}

function run(cmd, args, opts = {}) {
  const result = spawnSync(cmd, args, { cwd: REPO, encoding: 'utf8', ...opts });
  if (result.status !== 0) {
    throw new Error(`${cmd} ${args.join(' ')} failed: ${result.stderr || result.stdout}`);
  }
  return result;
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`harness did not start: ${url}`);
}

async function main() {
  console.log('PG09 resetting local fixture...');
  await resetFixture();
  console.log('PG09 building harness bundle...');
  run('npx', ['vite', 'build', '--config', 'scripts/testing/.pg09-local-harness/vite.config.mjs']);

  const actors = [
    [3199, 'user-ap-pg09'],
    [3200, 'user-ap-viewer'],
    [3201, 'user-ap-supplier'],
    [3202, 'user-ap-other'],
  ];
  const children = actors.map(([port, actor]) => spawn('npx', ['tsx', 'scripts/testing/.pg09-local-harness/server.ts', String(port), actor], { cwd: REPO, stdio: 'ignore' }));
  const cleanup = () => { for (const c of children) { try { c.kill('SIGTERM'); } catch { /* ignore */ } } };
  process.on('exit', cleanup);

  const results = [];
  const check = (name, condition, detail = '') => {
    results.push({ name, ok: Boolean(condition), detail });
    console.log(`${condition ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  };

  let browser;
  try {
    for (const [port] of actors) await waitForServer(`http://127.0.0.1:${port}/`);
    browser = await chromium.launch({ channel: 'chrome', headless: true });

    // --- Authorized AP operator (FINANCIAL_CONTROLLER, HOTEL) ---
    const operator = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const p = await operator.newPage();
    const consoleErrors = [];
    p.on('pageerror', (e) => consoleErrors.push(String(e)));
    await p.goto('http://127.0.0.1:3199/', { waitUntil: 'networkidle' });
    await p.waitForSelector('table tbody tr');

    const metrics = await p.locator('[aria-label="Accounts payable summary"] strong').allTextContents();
    check('operator: summary loaded from DB', metrics.length === 4 && metrics[0] === '2' && metrics[1] === '3,500.00 EGP' && metrics[2] === '1', JSON.stringify(metrics));
    const rowsText = await p.locator('table tbody').innerText();
    check('operator: DB payables rendered with supplier/property/invoice refs', rowsText.includes('INV-2026-001') && rowsText.includes('INV-2026-002') && rowsText.includes('Fresh Farms Egypt') && rowsText.includes('Cairo Nile Hotel') && rowsText.includes('PO-2026-002'));

    await p.waitForFunction(() => document.querySelector('aside')?.textContent?.includes('CN-2026-002'));
    const detailText = await p.locator('aside').innerText();
    check('operator: detail shows invoice, confirmed payment, credit note, reconciliation evidence', detailText.includes('INV-2026-002') && detailText.includes('PMT-AP-001') && detailText.includes('CN-2026-002') && detailText.includes('Confirmed payments (status PAID with paidAt)'));
    await p.screenshot({ path: path.join(EVIDENCE, '01-operator-list-detail.png'), fullPage: true });

    await p.locator('select').nth(0).selectOption('PENDING_APPROVAL');
    await p.getByRole('button', { name: 'Apply' }).click();
    await p.waitForFunction(() => document.querySelectorAll('table tbody tr').length === 1);
    const filtered = await p.locator('table tbody').innerText();
    check('operator: status filter narrows rows', filtered.includes('INV-2026-001') && !filtered.includes('INV-2026-002'));
    await p.getByRole('button', { name: 'Clear' }).click();
    await p.waitForFunction(() => document.querySelectorAll('table tbody tr').length === 2);

    await p.getByPlaceholder('Invoice/order/supplier ID').fill('INV-2026-002');
    await p.getByPlaceholder('Invoice/order/supplier ID').press('Enter');
    await p.waitForFunction(() => document.querySelectorAll('table tbody tr').length === 1);
    check('operator: search filter narrows rows', (await p.locator('table tbody').innerText()).includes('INV-2026-002'));
    await p.getByRole('button', { name: 'Clear' }).click();
    await p.waitForFunction(() => document.querySelectorAll('table tbody tr').length === 2);

    await p.locator('select').nth(1).selectOption('overdue');
    await p.getByRole('button', { name: 'Apply' }).click();
    await p.waitForFunction(() => document.querySelectorAll('table tbody tr').length === 1);
    check('operator: due filter narrows rows', (await p.locator('table tbody').innerText()).includes('INV-2026-002'));
    await p.getByRole('button', { name: 'Clear' }).click();
    await p.waitForFunction(() => document.querySelectorAll('table tbody tr').length === 2);

    // Reconcile pay-ap-002
    await p.getByRole('button', { name: 'Refresh reconciliation' }).click();
    await p.waitForSelector('[role="status"]');
    check('operator: reconcile action persisted notice', (await p.locator('[role="status"]').innerText()).includes('reconciliation refreshed'));
    await p.waitForFunction(() => document.querySelector('aside')?.textContent?.includes('PAYABLE_RECONCILED'));
    const reconciledDetail = await p.locator('aside').innerText();
    check('operator: reconciliation evidence and audit entry visible', reconciledDetail.includes('500.00') && reconciledDetail.includes('200.00') && reconciledDetail.includes('PAYABLE_RECONCILED'));

    // Approve pay-ap-001
    await p.locator('table tbody tr', { hasText: 'INV-2026-001' }).locator('button').first().click();
    await p.waitForFunction(() => document.querySelector('aside')?.textContent?.includes('INV-2026-001'));
    await p.getByPlaceholder('Evidence or approval note').fill('PG-09 browser verification approval');
    await p.getByRole('button', { name: 'Approve payable' }).click();
    await p.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('Payable approved and recorded'));
    await p.waitForFunction(() => document.querySelector('aside')?.textContent?.includes('PAYABLE_APPROVED'));
    const approvedDetail = await p.locator('aside').innerText();
    check('operator: approved state and audit trail visible', approvedDetail.includes('Approved') && approvedDetail.includes('PAYABLE_APPROVED') && approvedDetail.includes('user-ap-pg09'));

    // Create from matched invoice (accepted GRN)
    await p.getByPlaceholder('Invoice ID (from Invoices)').fill('inv-ap-003');
    await p.getByRole('button', { name: 'Create payable' }).click();
    await p.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('Payable created from invoice'));
    await p.waitForFunction(() => document.querySelector('aside')?.textContent?.includes('GRN-2026-003'));
    const createdDetail = await p.locator('aside').innerText();
    check('operator: create from matched invoice shows GRN line evidence', createdDetail.includes('INV-2026-003') && createdDetail.includes('GRN-2026-003') && createdDetail.includes('Fresh Produce Box') && createdDetail.includes('Accepted 2 / 2 ordered'));

    // Create from discrepancy invoice (invoice 500 vs accepted GRN 400)
    await p.getByPlaceholder('Invoice ID (from Invoices)').fill('inv-ap-004');
    await p.getByRole('button', { name: 'Create payable' }).click();
    await p.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('Payable created from invoice'));
    await p.waitForFunction(() => document.querySelector('aside')?.textContent?.includes('INV-2026-004') && document.querySelector('aside')?.textContent?.includes('On hold'));
    const holdDetail = await p.locator('aside').innerText();
    const approveDisabled = await p.getByRole('button', { name: 'Approve payable' }).isDisabled();
    check('operator: discrepancy payable held ON_HOLD and approve disabled', holdDetail.includes('On hold') && holdDetail.includes('differs from accepted GRN value 400.00') && approveDisabled);

    // Duplicate create is idempotent
    await p.getByPlaceholder('Invoice ID (from Invoices)').fill('inv-ap-001');
    await p.getByRole('button', { name: 'Create payable' }).click();
    await p.waitForFunction(() => document.querySelector('[role="status"]')?.textContent?.includes('Payable already exists for this invoice'));
    check('operator: duplicate invoice prevented idempotently', true);

    await p.screenshot({ path: path.join(EVIDENCE, '02-operator-after-actions.png'), fullPage: true });

    const apiChecks = await p.evaluate(async () => {
      const out = {};
      const patch = async (id, body) => {
        const r = await fetch(`/api/v2/payables/${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        return { status: r.status, body: await r.json().catch(() => null) };
      };
      const payables = await (await fetch('/api/v2/payables?take=50')).json();
      const onHold = payables.payables.find((x) => x.validationStatus === 'DISCREPANCY');
      out.invalidApprove = onHold ? await patch(onHold.id, { action: 'APPROVE' }) : null;
      out.invalidAction = await patch('pay-ap-002', { action: 'MARK_PAID' });
      out.crossTenantDetail = await fetch('/api/v2/payables/pay-ap-other').then(async (r) => ({ status: r.status, body: await r.json() }));
      out.crossTenantAction = await patch('pay-ap-other', { action: 'APPROVE' });
      out.crossTenantCreate = await fetch('/api/v2/payables', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ invoiceId: 'inv-ap-other' }) }).then(async (r) => ({ status: r.status, body: await r.json() }));
      out.pagination = await fetch('/api/v2/payables?take=2&skip=1').then(async (r) => ({ status: r.status, body: await r.json() }));
      out.created = payables.payables.find((x) => x.invoiceId === 'inv-ap-003');
      out.approved = payables.payables.find((x) => x.id === 'pay-ap-001');
      return out;
    });
    check('operator: invalid approve on discrepancy rejected', apiChecks.invalidApprove?.status === 409 && apiChecks.invalidApprove?.body?.error === 'PAYABLE_NOT_APPROVABLE', JSON.stringify(apiChecks.invalidApprove));
    check('operator: unsupported payment action rejected', apiChecks.invalidAction?.status === 400 && apiChecks.invalidAction?.body?.error === 'PAYABLE_ACTION_REQUIRED', JSON.stringify(apiChecks.invalidAction));
    check('operator: cross-tenant detail/action/create rejected', apiChecks.crossTenantDetail?.status === 404 && apiChecks.crossTenantAction?.status === 404 && apiChecks.crossTenantCreate?.status === 404, JSON.stringify([apiChecks.crossTenantDetail?.status, apiChecks.crossTenantAction?.status, apiChecks.crossTenantCreate?.status]));
    check('operator: pagination returns slice + total', apiChecks.pagination?.status === 200 && apiChecks.pagination.body.payables.length === 2 && apiChecks.pagination.body.total === 4, JSON.stringify({ total: apiChecks.pagination?.body?.total, len: apiChecks.pagination?.body?.payables?.length }));
    check('operator: approve and create persisted to DB via API read-back', apiChecks.approved?.status === 'APPROVED' && apiChecks.created?.status === 'PENDING_APPROVAL' && apiChecks.created?.validationStatus === 'MATCHED', JSON.stringify({ approved: apiChecks.approved?.status, created: apiChecks.created?.status }));
    check('operator: no browser page errors', consoleErrors.length === 0, consoleErrors.join('; '));

    // --- Viewer (RECEIVING_CLERK, HOTEL) ---
    const viewer = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const v = await viewer.newPage();
    await v.goto('http://127.0.0.1:3200/', { waitUntil: 'networkidle' });
    await v.waitForSelector('table tbody tr');
    await v.waitForFunction(() => document.querySelector('aside')?.textContent?.includes('INV-'));
    const viewerApprovalDisabled = await v.getByRole('button', { name: 'Approve payable' }).isDisabled();
    const viewerApi = await v.evaluate(async () => {
      const patch = async (id, body) => {
        const r = await fetch(`/api/v2/payables/${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        return { status: r.status, body: await r.json() };
      };
      const create = await fetch('/api/v2/payables', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ invoiceId: 'inv-ap-003' }) });
      return { approve: await patch('pay-ap-001', { action: 'APPROVE' }), reconcile: await patch('pay-ap-002', { action: 'RECONCILE' }), create: { status: create.status, body: await create.json() } };
    });
    check('viewer: APPROVE forbidden; reconcile/create allowed for PAYABLE_READ_ROLES per backend', viewerApprovalDisabled && viewerApi.approve.status === 403 && viewerApi.approve.body.error === 'PAYABLE_APPROVER_ROLE_REQUIRED' && viewerApi.reconcile.status === 200 && viewerApi.create.status === 200, JSON.stringify({ approve: viewerApi.approve, reconcile: viewerApi.reconcile.status, create: viewerApi.create.status }));
    await v.screenshot({ path: path.join(EVIDENCE, '03-viewer-readonly.png'), fullPage: true });

    // --- Supplier (SUPPLIER, OWNER) ---
    const supplier = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const s = await supplier.newPage();
    await s.goto('http://127.0.0.1:3201/', { waitUntil: 'networkidle' });
    await s.waitForSelector('[role="alert"]');
    const supplierAlert = await s.locator('[role="alert"]').innerText();
    const supplierApi = await s.evaluate(async () => {
      const r = await fetch('/api/v2/payables?take=50');
      return { status: r.status, body: await r.json() };
    });
    check('supplier: portal refused with role message and 403 PAYABLE_ROLE_REQUIRED', supplierAlert.includes('does not have access') && supplierApi.status === 403 && supplierApi.body.error === 'PAYABLE_ROLE_REQUIRED', JSON.stringify({ alert: supplierAlert, api: supplierApi }));
    await s.screenshot({ path: path.join(EVIDENCE, '04-supplier-denied.png'), fullPage: true });

    // --- Other tenant (FINANCIAL_CONTROLLER, HOTEL) ---
    const other = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const o = await other.newPage();
    await o.goto('http://127.0.0.1:3202/', { waitUntil: 'networkidle' });
    await o.waitForSelector('table tbody tr');
    const otherRows = await o.locator('table tbody').innerText();
    check('other tenant: isolated to own payable only', otherRows.includes('INV-OTHER-001') && !otherRows.includes('INV-2026-001') && !otherRows.includes('INV-2026-002'), otherRows.slice(0, 160));
    await o.screenshot({ path: path.join(EVIDENCE, '05-other-tenant.png'), fullPage: true });
  } finally {
    if (browser) await browser.close().catch(() => {});
    cleanup();
  }

  const failed = results.filter((r) => !r.ok);
  const report = {
    generatedAt: new Date().toISOString(),
    database: DB_URL,
    transport: 'local-only Vite harness rendering real PayablesClient + real Next.js payables route handlers + local Postgres; Clerk-authenticated production path not exercised',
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

main().catch((e) => { console.error(e); process.exit(1); });
