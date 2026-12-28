import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient, Prisma } from "@prisma/client";
import { createSchedule, postPaymentAllocation } from "@/lib/accounting/schedule";

const databaseUrl = process.env.DATABASE_URL;
if (process.env.HV_RUN_DB_INTEGRATION !== "1") {
  throw new Error("Refusing to run database integration tests without HV_RUN_DB_INTEGRATION=1.");
}
const parsedDatabaseUrl = databaseUrl ? new URL(databaseUrl) : null;
if (!parsedDatabaseUrl || !["localhost", "127.0.0.1"].includes(parsedDatabaseUrl.hostname) || !/scratch|sandbox/.test(parsedDatabaseUrl.pathname)) {
  throw new Error("Credit schedule integration test requires an isolated local scratch database.");
}

const pool = new Pool({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
const run = randomUUID().slice(0, 10);

afterAll(async () => {
  await prisma.$disconnect();
  await pool.end();
});

async function provision() {
  const suffix = randomUUID().slice(0, 8);
  const tenant = await prisma.tenant.create({ data: { name: `Schedule ${run}`, slug: `schedule-${run}-${randomUUID().slice(0, 6)}`, type: "HOTEL_GROUP", status: "ACTIVE", verificationStatus: "VERIFIED" } });
  const hotel = await prisma.hotel.create({ data: { commercialReg: 'CR-INT', tenantId: tenant.id, name: `Schedule hotel ${run}`, taxId: `SCH-${randomUUID().slice(0, 18)}`, city: "Cairo", governorate: "Cairo", status: "ACTIVE" } });
  const role = await prisma.role.create({ data: { tenantId: tenant.id, name: `schedule-role-${run}` } });
  const user = await prisma.user.create({ data: { tenantId: tenant.id, hotelId: hotel.id, roleId: role.id, email: `schedule-${run}-${suffix}@example.test`, name: "Schedule user", platformRole: "HOTEL", status: "ACTIVE" } });
  const supplier = await prisma.supplier.create({ data: { commercialReg: 'CR-INT', tenantId: tenant.id, name: `Schedule supplier ${run}`, taxId: `SUP-${randomUUID().slice(0, 18)}`, email: `schedule-supplier-${run}-${suffix}@example.test`, city: "Cairo", governorate: "Cairo", status: "ACTIVE", isVerified: true } });
  const funder = await prisma.factoringCompany.create({ data: { tenantId: tenant.id, name: `Schedule funder ${run}`, taxId: `FND-${randomUUID().slice(0, 18)}`, status: "ACTIVE" } });
  const order = await prisma.order.create({ data: { tenantId: tenant.id, hotelId: hotel.id, supplierId: supplier.id, requesterId: user.id, orderNumber: `SCH-${run}-${suffix}`, status: "DELIVERED", paymentGuaranteed: true, subtotal: new Prisma.Decimal(1_000), vatAmount: 0, total: new Prisma.Decimal(1_000) } });
  const invoice = await prisma.invoice.create({ data: { tenantId: tenant.id, hotelId: hotel.id, supplierId: supplier.id, orderId: order.id, invoiceNumber: `SCH-INV-${run}-${suffix}`, issueDate: new Date("2026-12-01T00:00:00Z"), dueDate: new Date("2027-03-01T00:00:00Z"), status: "VALIDATED", etaStatus: "ACCEPTED", etaUuid: `eta-${run}-${suffix}`, digitalSignature: `sig-${run}-${suffix}`, subtotal: new Prisma.Decimal(1_000), total: new Prisma.Decimal(1_000) } });
  const referral = await prisma.factoringRequest.create({ data: { tenantId: tenant.id, invoiceId: invoice.id, factoringCompanyId: funder.id, requestedAmount: new Prisma.Decimal(1_000), status: "APPROVED" } });
  return { tenantId: tenant.id, hotelId: hotel.id, invoice, referral };
}

describe("dated schedule creation on a real scratch database", () => {
  it("creates a 90-day schedule once with a balanced journal and exact face value", async () => {
    const { tenantId, hotelId, invoice, referral } = await provision();
    const first = await prisma.$transaction((tx) => createSchedule(tx, { tenantId, hotelId, invoiceId: invoice.id, fundingRequestId: referral.id, scheduleType: "SCHEDULE_90", amount: 1_000 }));
    const replay = await prisma.$transaction((tx) => createSchedule(tx, { tenantId, hotelId, invoiceId: invoice.id, fundingRequestId: referral.id, scheduleType: "SCHEDULE_90", amount: 1_000 }));
    expect(first).toMatchObject({ scheduleType: "SCHEDULE_90", amount: 1_000, interestAccrued: 0, idempotent: false });
    expect(replay).toMatchObject({ scheduleId: first.scheduleId, idempotent: true });
    expect(new Date(first.dueDate).toISOString()).toBe("2027-03-01T00:00:00.000Z");
    expect(await prisma.schedule.count({ where: { tenantId, hotelId, invoiceId: invoice.id } })).toBe(1);
    const journal = await prisma.journalEntry.findFirstOrThrow({ where: { tenantId, sourceType: "SCHEDULE_CREATED", sourceId: first.scheduleId }, select: { totalDebit: true, totalCredit: true } });
    expect(Number(journal.totalDebit)).toBe(1_000);
    expect(Number(journal.totalCredit)).toBe(1_000);
  });

  it("capitalises 180-day interest and allocates principal idempotently", async () => {
    const { tenantId, hotelId, invoice, referral } = await provision();
    const created = await prisma.$transaction((tx) => createSchedule(tx, { tenantId, hotelId, invoiceId: invoice.id, fundingRequestId: referral.id, scheduleType: "SCHEDULE_180", amount: 1_000, interestRate: 0.025 }));
    expect(created).toMatchObject({ scheduleType: "SCHEDULE_180", amount: 1_075, interestAccrued: 75 });
    const allocation = await prisma.$transaction((tx) => postPaymentAllocation(tx, { tenantId, hotelId, paymentId: `payment-${run}`, scheduleId: created.scheduleId, allocationType: "PRINCIPAL", amount: 400 }));
    const replay = await prisma.$transaction((tx) => postPaymentAllocation(tx, { tenantId, hotelId, paymentId: `payment-${run}`, scheduleId: created.scheduleId, allocationType: "PRINCIPAL", amount: 400 }));
    expect(allocation).toMatchObject({ remaining: 675, idempotent: false });
    expect(replay).toMatchObject({ remaining: 675, idempotent: true });
    expect(await prisma.paymentAllocation.count({ where: { scheduleId: created.scheduleId, paymentId: `payment-${run}`, allocationType: "PRINCIPAL" } })).toBe(1);
  });
});
