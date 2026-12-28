import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient, Prisma } from "@prisma/client";
import { releaseCredit, reserveCredit } from "@/lib/accounting/credit-line";

const databaseUrl = process.env.DATABASE_URL;
if (process.env.HV_RUN_DB_INTEGRATION !== "1") {
  throw new Error("Refusing to run database integration tests without HV_RUN_DB_INTEGRATION=1.");
}
const parsedDatabaseUrl = databaseUrl ? new URL(databaseUrl) : null;
if (!parsedDatabaseUrl || !["localhost", "127.0.0.1"].includes(parsedDatabaseUrl.hostname) || !/scratch|sandbox/.test(parsedDatabaseUrl.pathname)) {
  throw new Error("Credit-reservation integration test requires an isolated local scratch database.");
}

const pool = new Pool({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
const run = randomUUID().slice(0, 10);

afterAll(async () => {
  await prisma.$disconnect();
  await pool.end();
});

async function provisionHotel(limit: number) {
  const tenant = await prisma.tenant.create({
    data: { name: `Credit ledger ${run}`, slug: `credit-ledger-${run}-${randomUUID().slice(0, 6)}`, type: "HOTEL_GROUP", status: "ACTIVE", verificationStatus: "VERIFIED" },
  });
  const hotel = await prisma.hotel.create({
    data: { commercialReg: 'CR-INT', tenantId: tenant.id, name: `Credit hotel ${run}`, taxId: `CREDIT-${randomUUID().slice(0, 18)}`, city: "Cairo", governorate: "Cairo", status: "ACTIVE" },
  });
  await prisma.creditLine.create({
    data: { tenantId: tenant.id, hotelId: hotel.id, limit: new Prisma.Decimal(limit), used: 0, status: "ACTIVE", validFrom: new Date(Date.now() - 60_000), validTo: new Date(Date.now() + 86_400_000) },
  });
  return { tenantId: tenant.id, hotelId: hotel.id };
}

describe("credit reservation ledger on a real scratch database", () => {
  it("serializes different orders against one hotel facility and never exceeds the limit", async () => {
    const { tenantId, hotelId } = await provisionHotel(1_000);
    const [first, second] = await Promise.allSettled([
      prisma.$transaction((tx) => reserveCredit(tx, { tenantId, hotelId, amount: 800, orderId: `order-a-${run}`, actorId: "actor", actorRole: "HOTEL" })),
      prisma.$transaction((tx) => reserveCredit(tx, { tenantId, hotelId, amount: 800, orderId: `order-b-${run}`, actorId: "actor", actorRole: "HOTEL" })),
    ]);
    expect([first.status, second.status].sort()).toEqual(["fulfilled", "rejected"]);
    const aggregate = await prisma.creditReservation.aggregate({ where: { tenantId, hotelId, status: "ACTIVE" }, _sum: { amount: true } });
    expect(Number(aggregate._sum.amount ?? 0)).toBe(800);
  });

  it("is idempotent per order and releases only the unreleased commitment", async () => {
    const { tenantId, hotelId } = await provisionHotel(1_000);
    const first = await prisma.$transaction((tx) => reserveCredit(tx, { tenantId, hotelId, amount: 600, orderId: `order-c-${run}`, actorId: "actor", actorRole: "HOTEL" }));
    const replay = await prisma.$transaction((tx) => reserveCredit(tx, { tenantId, hotelId, amount: 600, orderId: `order-c-${run}`, actorId: "actor", actorRole: "HOTEL" }));
    expect(first.idempotent).toBe(false);
    expect(replay.idempotent).toBe(true);
    expect(await prisma.creditReservation.count({ where: { tenantId, hotelId, status: "ACTIVE" } })).toBe(1);

    const release = await prisma.$transaction((tx) => releaseCredit(tx, { tenantId, hotelId, orderId: `order-c-${run}`, actorId: "actor", actorRole: "HOTEL", reason: "REJECTED" }));
    const replayRelease = await prisma.$transaction((tx) => releaseCredit(tx, { tenantId, hotelId, orderId: `order-c-${run}`, actorId: "actor", actorRole: "HOTEL", reason: "REJECTED" }));
    expect(release).toMatchObject({ released: true, amount: 600 });
    expect(replayRelease).toMatchObject({ released: false, amount: 0 });
  });
});
