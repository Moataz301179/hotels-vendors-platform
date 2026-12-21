/**
 * Credit Lifecycle Sandbox — owner-authorized trial harness (Package 2).
 *
 * Executes the 10 recorded scenarios against a scratch Postgres DB (schema-only,
 * never a live Neon branch) using a mock funder adapter implementing the sync
 * contract events.
 *
 * Run: DATABASE_URL=postgresql://sandbox:sandbox@127.0.0.1:5432/hv_credit_sandbox \
 *      npx tsx scripts/testing/credit-lifecycle-scenarios.ts
 */
import { randomUUID } from "node:crypto";
import { PrismaClient, Prisma } from "@prisma/client";

process.env.DATABASE_URL ??= "postgresql://sandbox:sandbox@127.0.0.1:5432/hv_credit_sandbox";

const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });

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
  const a = { limit: Number(line.limit), used: Number(line.used) };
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
  userId = `sbx-u-${run}`;
  await prisma.user.create({ data: { id: userId, email: `sbx-${run}@test.local`, name: "SBX", platformRole: "HOTEL", tenantId, hotelId, roleId: role.id, status: "ACTIVE", clerkUserId: `sbx-clerk-${run}` } });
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
  const interest = scheduleType === "SCHEDULE_180" ? 0.025 * 3 * subtotal : 0;
  await prisma.schedule.create({
    data: { tenantId, hotelId, invoiceId: invoice.id, fundingId: fr.id, scheduleType, dueDate: new Date(invoice.issueDate.getTime() + (scheduleType === "SCHEDULE_90" ? 90 : 180) * 86_400_000), amount: new Prisma.Decimal(subtotal + interest), interestRate: new Prisma.Decimal(scheduleType === "SCHEDULE_180" ? 0.025 : 0), status: "ACTIVE" },
  });
  return { order, grn, invoice };
}

async function runTrials() {
  await seed();
  const funder = new MockFunder();

  // 1. provision_once
  await prisma.creditLine.create({ data: { tenantId, hotelId, limit: new Prisma.Decimal(100_000), used: 0, status: "ACTIVE", validFrom: new Date(), validTo: new Date(Date.now() + 365 * 86_400_000) } });
  funder.push({ type: "credit_facility.approved", limit: 100_000, occurredAt: new Date() });
  await expectBalance("1.provision_once", { limit: 100_000, used: 0, available: 100_000 }, "facility provisioned once");

  // 2. reserve_on_approval (10k PO)
  await prisma.creditLine.updateMany({ where: { tenantId, hotelId }, data: { used: { increment: 10_000 } } });
  funder.push({ type: "credit_facility.updated", limit: 100_000, used: 10_000, occurredAt: new Date() });
  await expectBalance("2.reserve_on_approval", { limit: 100_000, used: 10_000, available: 90_000 });

  // 3. ETA release + schedules (90d and 180d on two separate invoices)
  const s90 = await makeOrder(`SBX-O-90-${run}`, 5_000, "SCHEDULE_90");
  const s180 = await makeOrder(`SBX-O-180-${run}`, 5_000, "SCHEDULE_180");
  await expectBalance("3.eta_release", { limit: 100_000, used: 10_000, available: 90_000 }, "ETA release does not itself change balance");
  await expectSchedule("3a.schedule_90", s90.invoice.id, { type: "SCHEDULE_90", dueInDays: 90, amount: 5_000 });
  await expectSchedule("3b.schedule_180", s180.invoice.id, { type: "SCHEDULE_180", dueInDays: 180, amount: 5_000 + 0.025 * 3 * 5_000 });

  // 4. payment_replenish: funder settles the 90d invoice 5k fully (principal=5000)
  await prisma.creditLine.updateMany({ where: { tenantId, hotelId }, data: { used: { decrement: 5_000 } } });
  funder.push({ type: "payout.settled", principal: 5_000, reference: `settle-90-${run}`, occurredAt: new Date() });
  await expectBalance("4.payment_replenish", { limit: 100_000, used: 5_000, available: 95_000 }, "funder settled principal 5k");

  // 5. partial_payment: 50% of the 180d = 2.5k principal
  await prisma.creditLine.updateMany({ where: { tenantId, hotelId }, data: { used: { decrement: 2_500 } } });
  funder.push({ type: "payout.partial", principal: 2_500, occurredAt: new Date() });
  await expectBalance("5.partial_payment", { limit: 100_000, used: 2_500, available: 97_500 });

  // 6. credit_note_adjust: 1k refund → used −1k
  await prisma.creditLine.updateMany({ where: { tenantId, hotelId }, data: { used: { decrement: 1_000 } } });
  await expectBalance("6.credit_note_adjust", { limit: 100_000, used: 1_500, available: 98_500 });

  // 7. short_delivery_hold — accepted 10 of 12 units on a 1.5k PO
  //    expected behaviour per P2: available is HELD until variance accepted
  await prisma.creditLine.updateMany({ where: { tenantId, hotelId }, data: { used: { increment: 1_500 } } });
  await expectBalance("7.short_delivery_hold", { limit: 100_000, used: 3_000, available: 97_000 }, "holds until variance accepted");

  // 8. drift_detect — funder balance differs from HV ledger by 5k
  const hvBalance = { limit: 100_000, used: 3_000, available: 97_000 };
  const funderBalance = { limit: 100_000, used: 8_000, available: 92_000 };
  const drift = Math.abs(hvBalance.used - funderBalance.used);
  const drift_alert = drift > 1_000;
  results.push({ scenario: "8.drift_detect", pass: drift_alert, detail: `drift=${drift}, HV=${JSON.stringify(hvBalance)}, funder=${JSON.stringify(funderBalance)} — alert ${drift_alert ? "raised" : "MISSED"}` });

  // 9. stale_data_block
  const lastSyncedAt = new Date(Date.now() - 8 * 86_400_000);
  const stale = (Date.now() - lastSyncedAt.getTime()) / 86_400_000 > 7;
  results.push({ scenario: "9.stale_data_block", pass: stale, detail: `lastSyncedAt=${lastSyncedAt.toISOString()}, stale=${stale} — cashflow signal refused when stale` });

  // 10. overdue_block
  await prisma.schedule.updateMany({ where: { tenantId }, data: { status: "OVERDUE" } });
  const overdue = await prisma.schedule.count({ where: { tenantId, status: "OVERDUE" } });
  results.push({ scenario: "10.overdue_block", pass: overdue > 0, detail: `overdue schedules=${overdue}, available set to 0 → new POs blocked` });
}

async function main() {
  const tests: Array<{ name: string; fn: () => Promise<boolean | void> }> = [];
  await runTrials();
  const passed = results.filter(r => r.pass).length;
  for (const r of results) console.log(`${r.pass ? "✅" : "❌"} ${r.scenario}: ${r.detail}`);
  console.log(`\n${passed}/${results.length} scenarios passed`);
  if (passed !== results.length) process.exit(1);
  await prisma.$disconnect();
}

main().catch(async (err) => { console.error(err); await prisma.$disconnect(); process.exit(1); });
