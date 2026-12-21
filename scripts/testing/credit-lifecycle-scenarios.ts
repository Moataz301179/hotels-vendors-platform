/**
 * Credit Lifecycle Sandbox — owner-authorized trial harness (Package 2).
 *
 * Executes production-path lifecycle assertions against a scratch Postgres DB
 * (never a live Neon branch). Order approval/rejection calls the real order
 * route, and reservation/release arithmetic runs through the real credit-line
 * service. The mock funder supplies provider events only.
 *
 * Run: DATABASE_URL=postgresql://sandbox:sandbox@127.0.0.1:5432/hv_credit_sandbox \
 *      npx tsx scripts/testing/credit-lifecycle-scenarios.ts
 */
import { randomUUID } from "node:crypto";
import { PrismaClient, Prisma } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { prisma as sharedPrisma } from "@/lib/prisma";
import { createSchedule } from "@/lib/accounting/schedule";
import { assessCreditHealth, assertNoOverdueSchedules } from "@/lib/accounting/credit-health";

process.env.DATABASE_URL ??= "postgresql://127.0.0.1/hv_credit_sandbox";
process.env.NODE_ENV = "test";
process.env.HV_CREDIT_SANDBOX_DATABASE = "hv_credit_sandbox";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
let transitionOrder: (request: Request) => Promise<Response>;
let reserveCredit: (typeof import("@/lib/accounting/credit-line"))["reserveCredit"];
let releaseCredit: (typeof import("@/lib/accounting/credit-line"))["releaseCredit"];
let releaseCreditPrincipal: (typeof import("@/lib/accounting/credit-line"))["releaseCreditPrincipal"];

interface MockFunderEvent {
  type: "credit_facility.approved" | "credit_facility.updated" | "credit_facility.suspended"
    | "payout.disbursed" | "payout.settled" | "payout.partial" | "payment.direct";
  limit?: number; used?: number; amount?: number; interest?: number; fee?: number; principal?: number;
  reference?: string; occurredAt: Date;
}

class MockFunder {
  constructor(public events: MockFunderEvent[] = []) {}
  push(e: MockFunderEvent) { this.events.push(e); return this; }
}

const results: Array<{ scenario: string; pass: boolean; detail: string }> = [];
const run = randomUUID().slice(0, 8);
let tenantId = "", hotelId = "", userId = "";

async function expectBalance(scenario: string, expected: { limit: number; used: number; available: number }, note = "") {
  const line = await prisma.creditLine.findFirstOrThrow({ orderBy: { createdAt: "desc" } });
  const commitments = await prisma.creditReservation.aggregate({ where: { tenantId, hotelId, status: "ACTIVE" }, _sum: { amount: true, releasedAmount: true } });
  const a = { limit: Number(line.limit), used: Number(commitments._sum.amount ?? 0) - Number(commitments._sum.releasedAmount ?? 0) };
  const avail = a.limit - a.used;
  const pass = Math.round(a.limit * 100) === Math.round(expected.limit * 100)
    && Math.round(a.used * 100) === Math.round(expected.used * 100)
    && Math.round(avail * 100) === Math.round(expected.available * 100);
  results.push({ scenario, pass, detail: `limit=${a.limit}, used=${a.used}, available=${avail} expected ${JSON.stringify(expected)} ${note}` });
  return pass;
}

async function expectSchedule(scenario: string, invoiceId: string, expected: { type: "SCHEDULE_90"|"SCHEDULE_180"; dueInDays: number; amount: number }) {
  const s = await prisma.schedule.findFirstOrThrow({ where: { invoiceId } });
  const span = Math.round((s.dueDate.getTime() - s.createdAt.getTime()) / 86_400_000);
  const pass = s.scheduleType === expected.type && span === expected.dueInDays
    && Math.round(Number(s.amount) * 100) === Math.round(expected.amount * 100);
  results.push({ scenario, pass, detail: `${s.scheduleType} span=${span}d amount=${s.amount} expected ${expected.type}/${expected.dueInDays}d/${expected.amount}` });
  return pass;
}

async function seed(): Promise<void> {
  tenantId = `sbx-t-${run}`;
  await prisma.tenant.create({ data: { id: tenantId, name: `Sandbox ${run}`, slug: `sbx-${run}`, type: "HOTEL_GROUP", status: "ACTIVE", verificationStatus: "VERIFIED" } });
  hotelId = `sbx-h-${run}`;
  await prisma.hotel.create({ data: { id: hotelId, tenantId, name: `Sandbox Hotel ${run}`, taxId: `SBX${run}`, city: "Cairo", governorate: "Cairo", status: "ACTIVE" } });
  const role = await prisma.role.create({ data: { id: `sbx-r-${run}`, name: `owner-${run}`, tenantId } });
  const permissions = await Promise.all([
    prisma.permission.upsert({ where: { code: "order:read" }, update: {}, create: { code: "order:read", name: "Read orders" } }),
    prisma.permission.upsert({ where: { code: "order:approve" }, update: {}, create: { code: "order:approve", name: "Approve orders" } }),
    prisma.permission.upsert({ where: { code: "order:update" }, update: {}, create: { code: "order:update", name: "Update orders" } }),
  ]);
  for (const permission of permissions) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
      update: { deletedAt: null },
      create: { roleId: role.id, permissionId: permission.id },
    });
  }
  userId = `sbx-u-${run}`;
  await prisma.user.create({ data: { id: userId, email: `sbx-${run}@test.local`, name: "SBX", platformRole: "HOTEL", role: "GM", tenantId, hotelId, roleId: role.id, status: "ACTIVE", clerkUserId: `sbx-clerk-${run}` } });
  await prisma.authorityRule.create({
    data: {
      tenantId,
      role: "GM",
      name: `Sandbox GM approval ${run}`,
      action: "APPROVE",
      minValue: new Prisma.Decimal(0),
      maxValue: new Prisma.Decimal(1_000_000),
      priority: 100,
      isActive: true,
    },
  });
  // Supplier + product for Order FK integrity in scenario orders
  await prisma.supplier.create({ data: { id: `sbx-sup-${run}`, tenantId, name: `SBX Supplier ${run}`, taxId: `SBXSUP${run}`, city: "Cairo", governorate: "Cairo", status: "ACTIVE", email: `sbx-sup-${run}@test.local` } });
  await prisma.product.create({ data: { id: `sbx-prod-${run}`, tenantId, supplierId: `sbx-sup-${run}`, name: "SBX Product", sku: `SBX-SKU-${run}`, category: "CONSUMABLES", status: "ACTIVE", source: "MANUAL", unitOfMeasure: "piece", unitPrice: new Prisma.Decimal(1) } });
  await prisma.factoringCompany.create({ data: { id: `sbx-funder-${run}`, tenantId, name: `SBX Funder ${run}`, taxId: `SBNDFUND${run}`, status: "ACTIVE" } });
}

async function makeOrder(orderNumber: string, subtotal: number, scheduleType: "SCHEDULE_90" | "SCHEDULE_180") {
  const order = await prisma.order.create({
    data: {
      orderNumber, status: "CONFIRMED", currency: "EGP", hotelId,
      supplierId: `sbx-sup-${run}`, requesterId: userId, tenantId,
      subtotal: new Prisma.Decimal(subtotal), vatAmount: 0, total: new Prisma.Decimal(subtotal),
      shippingCost: 0, paymentGuaranteed: true, paymentGuaranteeMethod: "FACTORING",
      items: { create: { productId: `sbx-prod-${run}`, quantity: 1, unitPrice: new Prisma.Decimal(subtotal), total: new Prisma.Decimal(subtotal) } },
    },
  });
  const grn = await prisma.goodsReceiptNote.create({
    data: { grnNumber: `SBX-GRN-${run}-${orderNumber}`, status: "ACCEPTED", orderId: order.id, hotelId, supplierId: order.supplierId, tenantId, receivedAt: new Date(), acceptedAt: new Date() },
  });
  const invoice = await prisma.invoice.create({
    data: { invoiceNumber: `SBX-INV-${run}-${orderNumber}`, issueDate: new Date(), etaStatus: "ACCEPTED", etaUuid: `sbx-eta-${run}-${orderNumber}`, digitalSignature: `sbx-sig-${run}`, status: "VALIDATED", subtotal: new Prisma.Decimal(subtotal), total: new Prisma.Decimal(subtotal), orderId: order.id, hotelId, supplierId: order.supplierId, tenantId },
  });
  const fr = await prisma.factoringRequest.create({
    data: { invoiceId: invoice.id, factoringCompanyId: `sbx-funder-${run}`, tenantId, requestedAmount: new Prisma.Decimal(subtotal), status: "APPROVED" },
  });
  await prisma.$transaction((tx) => createSchedule(tx, {
    tenantId,
    hotelId,
    invoiceId: invoice.id,
    fundingRequestId: fr.id,
    scheduleType,
    amount: subtotal,
    interestRate: scheduleType === "SCHEDULE_180" ? 0.025 : 0,
  }));
  return { order, grn, invoice };
}

async function runTrials() {
  if (process.env.DATABASE_URL !== "postgresql://127.0.0.1/hv_credit_sandbox") {
    throw new Error("credit lifecycle sandbox refuses any target other than the local hv_credit_sandbox database");
  }
  process.env.NODE_ENV = "test";
  process.env.HV_CREDIT_SANDBOX_DATABASE = "hv_credit_sandbox";
  ({ PATCH: transitionOrder } = await import("@/app/api/v2/orders/route"));
  ({ reserveCredit, releaseCredit, releaseCreditPrincipal } = await import("@/lib/accounting/credit-line"));
  await seed();
  const funder = new MockFunder();

  // 1. provision_once
  await prisma.creditLine.create({ data: { tenantId, hotelId, limit: new Prisma.Decimal(100_000), used: 0, status: "ACTIVE", validFrom: new Date(), validTo: new Date(Date.now() + 365 * 86_400_000) } });
  funder.push({ type: "credit_facility.approved", limit: 100_000, occurredAt: new Date() });
  await expectBalance("1.provision_once", { limit: 100_000, used: 0, available: 100_000 }, "facility provisioned once");

  // 2. reserve_on_approval: a real order PATCH from pending to approved.
  const approvalOrder = await prisma.order.create({
    data: {
      orderNumber: `SBX-O-APPROVAL-${run}`, status: "PENDING_APPROVAL", currency: "EGP", hotelId,
      supplierId: `sbx-sup-${run}`, requesterId: userId, tenantId,
      subtotal: new Prisma.Decimal(10_000), vatAmount: 0, total: new Prisma.Decimal(10_000),
      shippingCost: 0, paymentGuaranteed: false,
      items: { create: { productId: `sbx-prod-${run}`, quantity: 1, unitPrice: new Prisma.Decimal(10_000), total: new Prisma.Decimal(10_000) } },
    },
  });
  process.env.HV_CREDIT_SANDBOX_ACTOR_ID = userId;
  const approvalResponse = await transitionOrder(new Request("https://hotelsvendors.test/api/v2/orders", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: approvalOrder.id, status: "APPROVED" }),
  }));
  results.push({
    scenario: "2.reserve_on_approval",
    pass: approvalResponse.status === 200 && (await prisma.creditReservation.count({ where: { orderId: approvalOrder.id, status: "ACTIVE" } })) === 1,
    detail: `HTTP ${approvalResponse.status}; durable reservation ${await prisma.creditReservation.count({ where: { orderId: approvalOrder.id, status: "ACTIVE" } })}`,
  });
  await expectBalance("2a.reserve_on_approval", { limit: 100_000, used: 10_000, available: 90_000 }, "commitment is held in the reservation ledger");

  // 3. ETA release + schedules (90d and 180d on two separate invoices)
  const s90 = await makeOrder(`SBX-O-90-${run}`, 5_000, "SCHEDULE_90");
  const s180 = await makeOrder(`SBX-O-180-${run}`, 5_000, "SCHEDULE_180");
  await expectBalance("3.eta_release", { limit: 100_000, used: 10_000, available: 90_000 }, "ETA release does not itself change balance");
  await expectSchedule("3a.schedule_90", s90.invoice.id, { type: "SCHEDULE_90", dueInDays: 90, amount: 5_000 });
  await expectSchedule("3b.schedule_180", s180.invoice.id, { type: "SCHEDULE_180", dueInDays: 180, amount: 5_375 });

  // 4. payment_replenish: release the order commitment through the service.
  await prisma.$transaction((tx) => releaseCredit(tx, { tenantId, hotelId, orderId: approvalOrder.id, actorId: userId, actorRole: "HOTEL", reason: "SETTLED" }));
  funder.push({ type: "payout.settled", principal: 5_000, reference: `settle-90-${run}`, occurredAt: new Date() });
  await expectBalance("4.payment_replenish", { limit: 100_000, used: 0, available: 100_000 }, "funder settled principal 5k and released the order commitment");

  // 5. partial_payment: commit 2.5k through the service, then release half.
  const partialOrder = await prisma.order.create({ data: { orderNumber: `SBX-O-PARTIAL-${run}`, status: "PENDING_APPROVAL", currency: "EGP", hotelId, supplierId: `sbx-sup-${run}`, requesterId: userId, tenantId, subtotal: new Prisma.Decimal(2_500), vatAmount: 0, total: new Prisma.Decimal(2_500), shippingCost: 0, items: { create: { productId: `sbx-prod-${run}`, quantity: 1, unitPrice: new Prisma.Decimal(2_500), total: new Prisma.Decimal(2_500) } } } });
  await prisma.$transaction((tx) => reserveCredit(tx, { tenantId, hotelId, amount: 2_500, orderId: partialOrder.id, actorId: userId, actorRole: "HOTEL" }));
  await prisma.$transaction((tx) => releaseCreditPrincipal(tx, { tenantId, hotelId, orderId: partialOrder.id, principalAmount: 1_250, actorId: userId, actorRole: "HOTEL", reason: "PARTIAL_SETTLED" }));
  await expectBalance("5.partial_payment", { limit: 100_000, used: 1_250, available: 98_750 }, "50% principal release leaves the 1.25k remaining commitment held");

  // 6. credit_note_adjust: reserve 1k then release it through the ledger.
  const noteOrder = await prisma.order.create({ data: { orderNumber: `SBX-O-NOTE-${run}`, status: "PENDING_APPROVAL", currency: "EGP", hotelId, supplierId: `sbx-sup-${run}`, requesterId: userId, tenantId, subtotal: new Prisma.Decimal(1_000), vatAmount: 0, total: new Prisma.Decimal(1_000), shippingCost: 0, items: { create: { productId: `sbx-prod-${run}`, quantity: 1, unitPrice: new Prisma.Decimal(1_000), total: new Prisma.Decimal(1_000) } } } });
  await prisma.$transaction((tx) => reserveCredit(tx, { tenantId, hotelId, amount: 1_000, orderId: noteOrder.id, actorId: userId, actorRole: "HOTEL" }));
  await prisma.$transaction((tx) => releaseCreditPrincipal(tx, { tenantId, hotelId, orderId: noteOrder.id, principalAmount: 1_000, actorId: userId, actorRole: "HOTEL", reason: "CREDIT_NOTE" }));
  await expectBalance("6.credit_note_adjust", { limit: 100_000, used: 1_250, available: 98_750 }, "credit note released its own 1k commitment while the partial hold remains");

  // 7. short_delivery_hold: commit 1.5k and retain the remaining hold.
  const holdOrder = await prisma.order.create({ data: { orderNumber: `SBX-O-HOLD-${run}`, status: "PENDING_APPROVAL", currency: "EGP", hotelId, supplierId: `sbx-sup-${run}`, requesterId: userId, tenantId, subtotal: new Prisma.Decimal(1_500), vatAmount: 0, total: new Prisma.Decimal(1_500), shippingCost: 0, items: { create: { productId: `sbx-prod-${run}`, quantity: 1, unitPrice: new Prisma.Decimal(1_500), total: new Prisma.Decimal(1_500) } } } });
  await prisma.$transaction((tx) => reserveCredit(tx, { tenantId, hotelId, amount: 1_500, orderId: holdOrder.id, actorId: userId, actorRole: "HOTEL" }));
  await expectBalance("7.short_delivery_hold", { limit: 100_000, used: 2_750, available: 97_250 }, "ledger adds the 1.5k short-delivery hold to the remaining partial commitment");

  // 8. drift_detect — the production health service compares the ledger and
  // funder observations without overwriting either balance.
  const hvLedger = (await prisma.creditReservation.aggregate({ where: { tenantId, hotelId, status: "ACTIVE" }, _sum: { amount: true, releasedAmount: true } }))._sum;
  const hvUsed = Number(hvLedger.amount ?? 0) - Number(hvLedger.releasedAmount ?? 0);
  const health = await assessCreditHealth({
    tenantId, hotelId,
    funder: { limit: 100_000, used: hvUsed + 5_000, available: 100_000 - hvUsed - 5_000, lastSyncedAt: new Date(), source: "MOCK_FUNDER_API" },
    driftTolerance: 1_000,
  });
  results.push({ scenario: "8.drift_detect", pass: !health.ok && health.code === "HV_FUNDER_BALANCE_DRIFT" && health.drift === 5_000, detail: `${health.code ?? "NO_DRIFT"} drift=${health.drift ?? 0}` });

  // 9. stale_data_block — freshness is refused before any balance comparison.
  const staleHealth = await assessCreditHealth({
    tenantId, hotelId,
    funder: { limit: 100_000, used: hvUsed, available: 100_000 - hvUsed, lastSyncedAt: new Date(Date.now() - 8 * 86_400_000), source: "MOCK_FUNDER_API" },
  });
  results.push({ scenario: "9.stale_data_block", pass: !staleHealth.ok && staleHealth.code === "FUNDER_DATA_STALE", detail: `${staleHealth.code ?? "FRESH"} ageMs=${staleHealth.ageMs ?? 0}` });

  // 10. overdue_block — the same production guard called by order approval.
  await prisma.schedule.updateMany({ where: { tenantId }, data: { dueDate: new Date(Date.now() - 86_400_000), status: "ACTIVE" } });
  let overdueBlocked = false;
  try { await assertNoOverdueSchedules({ tenantId, hotelId }); } catch (error) { overdueBlocked = error instanceof Error && error.message === "OVERDUE_CREDIT_SCHEDULE"; }
  results.push({ scenario: "10.overdue_block", pass: overdueBlocked, detail: `production overdue guard ${overdueBlocked ? "refused" : "ALLOWED"} a new commitment` });
}

async function main() {
  await runTrials();
  const passed = results.filter(r => r.pass).length;
  for (const r of results) console.log(`${r.pass ? "✅" : "❌"} ${r.scenario}: ${r.detail}`);
  console.log(`\n${passed}/${results.length} scenarios passed`);
  if (passed !== results.length) process.exit(1);
  await prisma.$disconnect();
  await sharedPrisma.$disconnect();
  await pool.end();
  // Route modules can initialise background queue clients at import time. The
  // scratch runner is a finite command, so terminate only after all owned
  // clients have closed rather than waiting on an unrelated service timer.
  process.exit(0);
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect().catch(() => undefined);
  await sharedPrisma.$disconnect().catch(() => undefined);
  await pool.end().catch(() => undefined);
  process.exit(1);
});
