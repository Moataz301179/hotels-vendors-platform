import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// The route's HTTP wrapper, exercised against the scratch copy of production.
// The Clerk session is the one thing that cannot exist off the production
// domain, so the actor lookup is the only thing mocked here: every write the
// handler performs goes through the real Prisma client to the copy.
const ACTOR = {
  id: "it-admin-743b47180ca84306b40461e9f009acc4",
  platformRole: "ADMIN",
  tenantId: "it-platform-743b47180ca84306b40461e9f009acc4",
  email: "admin-743b47180ca84306b40461e9f009acc4@example.test",
};

vi.mock("@/lib/v2-auth", () => ({
  getActor: vi.fn(async () => ACTOR),
  getOnboardingActor: vi.fn(async () => ACTOR),
}));

const CHECK_ID = "cmxbqn4s0000acreo25bp5jh3";
const SUPPLIER_ID = "cmxbqur660001crfn1bvs51kr";

describe("admin supplier-credit route", () => {
  let prisma: import("@prisma/client").PrismaClient;
  let POST: (request: Request) => Promise<Response>;

  beforeAll(async () => {
    prisma = (await import("@/lib/prisma")).prisma as unknown as import("@prisma/client").PrismaClient;
    POST = (await import("@/app/api/v2/admin/supplier-credit/route")).POST as (request: Request) => Promise<Response>;
    await prisma.olivCreditFacility.deleteMany({ where: { supplierId: SUPPLIER_ID } });
    await prisma.funderReadinessCheck.update({
      where: { id: CHECK_ID },
      data: { status: "MEMBER_CONFIRMED_APP", resultStatus: null, resultNote: null, resultRecordedAt: null, resultRecordedBy: null },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("records the balance the operator read and closes the checklist", async () => {
    const response = await POST(
      new Request("http://localhost/api/v2/admin/supplier-credit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          readinessId: CHECK_ID,
          availableEgp: 180000,
          creditLimitEgp: 200000,
          settlementDays: 60,
          note: "Balance read from the attached approval screen during the scratch-copy verification.",
        }),
      }),
    );
    expect(response.status).toBe(200);

    const facility = await prisma.olivCreditFacility.findFirst({ where: { supplierId: SUPPLIER_ID, deletedAt: null } });
    expect(facility).not.toBeNull();
    expect(Number(facility!.availableEgp)).toBe(180000);
    expect(Number(facility!.creditLimitEgp)).toBe(200000);
    expect(Number(facility!.utilizedEgp)).toBe(20000);
    expect(facility!.settlementDays).toBe(60);

    const check = await prisma.funderReadinessCheck.findUnique({ where: { id: CHECK_ID } });
    expect(check!.status).toBe("RESULT_RECORDED");
    expect(check!.resultStatus).toBe("ACCEPTED");
    expect(check!.resultRecordedBy).toBe(ACTOR.id);
    expect(check!.resultRecordedAt).not.toBeNull();

    const audit = await prisma.auditLog.findFirst({
      where: { entityName: "FUNDER_READINESS", entityId: CHECK_ID, actionType: "STATUS_CHANGED" },
      orderBy: { createdAt: "desc" },
    });
    expect(audit).not.toBeNull();
    expect(audit!.actorId).toBe(ACTOR.id);
  });

  it("refuses a non-admin actor", async () => {
    const auth = await import("@/lib/v2-auth");
    (auth.getActor as unknown as { mockResolvedValueOnce: (v: unknown) => void }).mockResolvedValueOnce({
      ...ACTOR,
      platformRole: "SUPPLIER",
    });
    const response = await POST(
      new Request("http://localhost/api/v2/admin/supplier-credit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ readinessId: CHECK_ID, availableEgp: 1, note: "should never be written" }),
      }),
    );
    expect(response.status).toBe(403);
  });
});
