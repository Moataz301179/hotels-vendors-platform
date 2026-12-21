import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  auth: vi.fn(),
  currentUser: vi.fn(),
  findUser: vi.fn(),
  findConflict: vi.fn(),
  createConflict: vi.fn(),
  audit: vi.fn(),
  existingActor: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({ auth: m.auth, currentUser: m.currentUser }));
vi.mock("@/lib/v2-auth", () => ({ getExistingOnboardingActor: m.existingActor }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: m.findUser },
    identityConflictReview: { findFirst: m.findConflict, create: m.createConflict },
  },
}));

import { POST } from "@/app/api/v2/auth/identity-review/route";

const request = (role: unknown) => new Request("https://hotelsvendors.test/api/v2/auth/identity-review", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ role }),
});

beforeEach(() => {
  vi.clearAllMocks();
  m.auth.mockResolvedValue({ userId: "clerk-a" });
  m.currentUser.mockResolvedValue({
    primaryEmailAddressId: "primary",
    emailAddresses: [{ id: "primary", emailAddress: "pss.alexandria@gmail.com", verification: { status: "verified" } }],
  });
  m.findUser.mockResolvedValue({ id: "user-a", platformRole: "ADMIN", tenantId: "tenant-a", clerkUserId: "clerk-a" });
  m.findConflict.mockResolvedValue(null);
  m.createConflict.mockResolvedValue({ id: "review-a" });
  m.audit.mockResolvedValue("audit-a");
  m.existingActor.mockResolvedValue(null);
});

afterEach(() => vi.resetAllMocks());

describe("identity conflict review boundary", () => {
  it("queues the live ADMIN identity conflict without changing its role or records", async () => {
    const response = await POST(request("HOTEL"));
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({ error: "IDENTITY_REVIEW_REQUIRED", reviewId: "review-a", replay: false });
    expect(m.createConflict).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        userId: "user-a",
        clerkUserId: "clerk-a",
        email: "pss.alexandria@gmail.com",
        requestedRole: "HOTEL",
        existingRole: "ADMIN",
        status: "PENDING_REVIEW",
      }),
    }));
    expect(m.audit).toHaveBeenCalledWith(expect.objectContaining({
      actionType: "IDENTITY_CONFLICT_REVIEW",
      changes: expect.objectContaining({ outcome: "PENDING_REVIEW", dataMoved: false }),
    }));
  });

  it("is idempotent for an already queued conflict", async () => {
    m.findConflict.mockResolvedValue({ id: "review-existing" });
    const response = await POST(request("SUPPLIER"));
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({ reviewId: "review-existing", replay: true });
    expect(m.createConflict).not.toHaveBeenCalled();
  });

  it("opens a matching existing public workspace rather than creating a second one", async () => {
    m.findUser.mockResolvedValue({ id: "user-a", platformRole: "HOTEL", tenantId: "tenant-a", clerkUserId: "clerk-a" });
    m.existingActor.mockResolvedValue({ status: "ACTIVE" });
    const response = await POST(request("HOTEL"));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ roleMatches: true, href: "/dashboard" });
    expect(m.createConflict).not.toHaveBeenCalled();
  });

  it("rejects an unverified email and non-public role", async () => {
    expect((await POST(request("ADMIN"))).status).toBe(400);
    m.currentUser.mockResolvedValue({ primaryEmailAddressId: "primary", emailAddresses: [{ id: "primary", emailAddress: "x@example.com", verification: { status: "unverified" } }] });
    expect((await POST(request("HOTEL"))).status).toBe(403);
  });
});
