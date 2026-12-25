import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  departments: vi.fn(),
  budgets: vi.fn(),
  orders: vi.fn(),
  policies: vi.fn(),
  getActor: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    department: { findMany: m.departments },
    departmentBudget: { findMany: m.budgets },
    order: { findMany: m.orders },
    procurementApprovalPolicy: { findMany: m.policies },
  },
}));
vi.mock("@/lib/v2-auth", () => ({ getActor: m.getActor }));

import {
  buildSolverBudgetBriefs,
  classifyBudgetPosition,
  OPEN_COMMITMENT_STATUSES,
} from "@/lib/procurement/solver/budget-brief";
import { GET } from "@/app/api/v2/intelligence/solver/budget/route";

describe("Solver budget position classifier", () => {
  it("returns NO_BUDGET with null availability when no budget is established", () => {
    expect(classifyBudgetPosition({ budget: null, committed: 500 })).toEqual({
      available: null, utilisationPct: null, urgency: "NO_BUDGET",
    });
  });

  it("computes availability and flags NEAR_LIMIT at or above 80% utilisation", () => {
    expect(classifyBudgetPosition({ budget: 10000, committed: 8000 })).toEqual({
      available: 2000, utilisationPct: 80, urgency: "NEAR_LIMIT",
    });
    expect(classifyBudgetPosition({ budget: 10000, committed: 5000 }).urgency).toBe("WITHIN_BUDGET");
  });

  it("flags OVER_BUDGET when commitments exceed the budget", () => {
    expect(classifyBudgetPosition({ budget: 1000, committed: 1250 })).toEqual({
      available: -250, utilisationPct: 125, urgency: "OVER_BUDGET",
    });
  });

  it("handles zero budget without dividing by zero", () => {
    expect(classifyBudgetPosition({ budget: 0, committed: 0 }).urgency).toBe("WITHIN_BUDGET");
    expect(classifyBudgetPosition({ budget: 0, committed: 10 }).urgency).toBe("OVER_BUDGET");
    expect(classifyBudgetPosition({ budget: 0, committed: 10 }).utilisationPct).toBe(100);
  });
});

describe("Solver budget & commitment briefs", () => {
  const now = new Date("2026-12-24T12:00:00.000Z");
  beforeEach(() => {
    vi.resetAllMocks();
    m.departments.mockResolvedValue([
      { id: "dept-kitchen", name: "Kitchen", code: "KIT", isActive: true },
      { id: "dept-house", name: "Housekeeping", code: "HSK", isActive: true },
    ]);
    m.budgets.mockResolvedValue([
      { departmentId: "dept-kitchen", amount: 10000, currency: "EGP", periodStart: new Date("2026-12-01"), periodEnd: new Date("2026-12-31"), status: "ACTIVE" },
    ]);
    m.orders.mockResolvedValue([
      { id: "o1", departmentId: "dept-kitchen", subtotal: 8500, total: 9000 },
      { id: "o2", departmentId: "dept-house", subtotal: 1200, total: 1200 },
      { id: "o3", departmentId: null, subtotal: 500, total: 500 },
    ]);
    m.policies.mockResolvedValue([
      { departmentId: null, minAmount: 0, maxAmount: 5000, primaryApproverId: "u-primary", secondaryApproverId: "u-secondary" },
    ]);
  });

  it("summarises budget, open commitments and approval policy per department, tenant-scoped", async () => {
    const result = await buildSolverBudgetBriefs({ tenantId: "tenant-a", hotelId: "hotel-1", now });
    expect(result.budgetScope).toBe("DEPARTMENT_TENANT");
    expect(result.commitmentScope).toBe("HOTEL");
    expect(result.unallocatedCommitments).toBe(500);
    const kitchen = result.briefs.find((b) => b.departmentId === "dept-kitchen")!;
    expect(kitchen).toMatchObject({
      budget: 10000, committed: 8500, available: 1500, utilisationPct: 85,
      urgency: "NEAR_LIMIT", currency: "EGP", confidence: "HIGH",
    });
    expect(kitchen.approvalPolicy).toMatchObject({
      primaryApproverId: "u-primary", secondaryApproverId: "u-secondary", requiresDualApproval: true,
    });
    expect(kitchen.evidence.join(" ")).toMatch(/Open commitments 8500\.00/);
    expect(kitchen.suggestedNext).toMatch(/Confirm the remaining budget/);

    const house = result.briefs.find((b) => b.departmentId === "dept-house")!;
    expect(house).toMatchObject({ budget: null, committed: 1200, available: null, urgency: "NO_BUDGET", confidence: "MEDIUM" });
    expect(house.suggestedNext).toMatch(/Establish and approve a department budget/);

    // Every query is scoped to the actor tenant; commitment query is hotel-scoped.
    expect(m.departments.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", deletedAt: null });
    expect(m.budgets.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", status: "ACTIVE" });
    expect(m.orders.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", hotelId: "hotel-1" });
    expect(m.orders.mock.calls[0][0].where.status.in).toEqual([...OPEN_COMMITMENT_STATUSES]);
    expect(m.policies.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", isActive: true });
  });

  it("does not apply a hotel filter for tenant-wide ADMIN scope", async () => {
    await buildSolverBudgetBriefs({ tenantId: "tenant-a", now });
    expect(m.orders.mock.calls[0][0].where.hotelId).toBeUndefined();
  });

  it("reports missing approval policy as unavailable instead of inventing one", async () => {
    m.policies.mockResolvedValue([]);
    const result = await buildSolverBudgetBriefs({ tenantId: "tenant-a", now });
    expect(result.unavailableReasons.join(" ")).toMatch(/No active procurement approval policy/);
    expect(result.briefs[0].approvalPolicy).toBeNull();
  });
});

describe("GET /api/v2/intelligence/solver/budget", () => {
  beforeEach(() => vi.resetAllMocks());

  it("requires authentication and HOTEL/ADMIN role", async () => {
    m.getActor.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
    m.getActor.mockResolvedValue({ id: "u1", tenantId: "t1", platformRole: "SUPPLIER", hotelId: null });
    expect((await GET()).status).toBe(403);
  });

  it("scopes HOTEL actors to their own property and returns the briefs", async () => {
    m.getActor.mockResolvedValue({ id: "u1", tenantId: "tenant-a", platformRole: "HOTEL", hotelId: "hotel-1" });
    m.departments.mockResolvedValue([]);
    m.budgets.mockResolvedValue([]);
    m.orders.mockResolvedValue([]);
    m.policies.mockResolvedValue([]);
    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ hotelId: "hotel-1", commitmentScope: "HOTEL", budgetScope: "DEPARTMENT_TENANT" });
    expect(m.orders.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", hotelId: "hotel-1" });
    expect(response.headers.get("Cache-Control")).toContain("no-store");
  });
});
