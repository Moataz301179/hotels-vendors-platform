import { beforeEach, describe, expect, it, vi } from "vitest";

// Real getActorInternal path with Clerk and prisma mocked (harness evidence, no database).
const m = vi.hoisted(() => ({ auth: vi.fn(), current: vi.fn(), user: vi.fn(), bind: vi.fn(), transaction: vi.fn() }));
vi.mock("@clerk/nextjs/server", () => ({ auth: m.auth, currentUser: m.current }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: m.user, updateMany: m.bind }, $transaction: m.transaction } }));
import { getActor, getSupplierStockActor } from "@/lib/v2-auth";

const clerk = (email: string, status = "verified", meta: Record<string, unknown> = {}) => ({
  firstName: "A", lastName: "B", unsafeMetadata: meta,
  primaryEmailAddressId: "p",
  emailAddresses: [{ id: "p", emailAddress: email, verification: { status } }],
});
const row = (o: Record<string, unknown> = {}) => ({ id: "u1", platformRole: "SUPPLIER", tenantId: "t1", status: "PENDING_VERIFICATION", deletedAt: null, clerkUserId: "clerk-user", ...o });

describe("getSupplierStockActor (real auth path, mocked Clerk and prisma)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.auth.mockResolvedValue({ userId: "clerk-user" });
    m.current.mockResolvedValue(clerk("s@example.com"));
    m.bind.mockResolvedValue({ count: 1 });
  });

  it("returns a PENDING_VERIFICATION supplier, while getActor still returns null for the same user", async () => {
    m.user.mockResolvedValue(row());
    expect(await getSupplierStockActor()).toMatchObject({ id: "u1", platformRole: "SUPPLIER" });
    expect(await getActor()).toBeNull();
  });

  it("returns an ACTIVE supplier", async () => {
    m.user.mockResolvedValue(row({ status: "ACTIVE" }));
    expect(await getSupplierStockActor()).toMatchObject({ id: "u1" });
  });

  it("rejects non-supplier roles even when pending", async () => {
    for (const platformRole of ["HOTEL", "ADMIN", "FACTORING", "SHIPPING"]) {
      m.user.mockResolvedValue(row({ platformRole }));
      expect(await getSupplierStockActor()).toBeNull();
    }
  });

  it("rejects SUSPENDED and deleted users", async () => {
    m.user.mockResolvedValue(row({ status: "SUSPENDED" }));
    expect(await getSupplierStockActor()).toBeNull();
    m.user.mockResolvedValue(row({ deletedAt: new Date() }));
    expect(await getSupplierStockActor()).toBeNull();
  });

  it("rejects a row bound to a different Clerk subject", async () => {
    m.user.mockResolvedValue(row({ clerkUserId: "someone-else" }));
    expect(await getSupplierStockActor()).toBeNull();
  });

  it("rejects an ACTIVE supplier whose primary email is unverified", async () => {
    m.current.mockResolvedValue(clerk("s@example.com", "unverified"));
    m.user.mockResolvedValue(row({ status: "ACTIVE" }));
    expect(await getSupplierStockActor()).toBeNull();
  });

  it("never provisions: an unknown identity gets null and no transaction or write", async () => {
    m.user.mockResolvedValue(null);
    m.current.mockResolvedValue(clerk("new@example.com", "verified", { platformRole: "SUPPLIER" }));
    expect(await getSupplierStockActor()).toBeNull();
    expect(m.transaction).not.toHaveBeenCalled();
    expect(m.bind).not.toHaveBeenCalled();
  });
});
