import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  findFirst: vi.fn(),
  findMany: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  budgetFindFirst: vi.fn(),
  budgetFindMany: vi.fn(),
  establishmentFindFirst: vi.fn(),
  tx: {} as Record<string, unknown>,
}));

vi.mock("@/lib/prisma", () => {
  const transaction = async (fn: (tx: unknown) => Promise<unknown>) => fn({
    departmentBudgetInheritance: { findFirst: m.findFirst, create: m.create, update: m.update },
  });
  return {
    prisma: {
      departmentBudgetInheritance: { findFirst: m.findFirst, findMany: m.findMany, create: m.create, update: m.update },
      departmentBudget: { findFirst: m.budgetFindFirst, findMany: m.budgetFindMany },
      departmentBudgetEstablishment: { findFirst: m.establishmentFindFirst },
      $transaction: transaction,
    },
  };
});

import {
  configureInheritance,
  dropViewResolution,
  getEffectiveBudgetId,
} from "@/lib/procurement-budgetary/department/department-budget-inheritance";

beforeEach(() => vi.resetAllMocks());

describe("configureInheritance (type-safe, no composite-key cast)", () => {
  it("creates an inheritance row when none is active", async () => {
    m.findFirst.mockResolvedValue(null);
    m.create.mockResolvedValue({ id: "inh-1", departmentId: "dept-child", status: "ACTIVE" });
    const row = await configureInheritance("dept-child", "dept-parent");
    expect(row.id).toBe("inh-1");
    expect(m.create.mock.calls[0][0].data).toMatchObject({
      departmentId: "dept-child", inheritsFromDepartmentId: "dept-parent", status: "ACTIVE", dropViewPolicy: "DROP_VIEW",
    });
  });

  it("updates the existing active row instead of creating a duplicate", async () => {
    m.findFirst.mockResolvedValue({ id: "inh-existing" });
    m.update.mockResolvedValue({ id: "inh-existing", departmentId: "dept-child", status: "ACTIVE", resolvedAt: null });
    const row = await configureInheritance({ departmentId: "dept-child", inheritsFromDepartmentId: "dept-parent2", establishmentId: "est-1" });
    expect(row.id).toBe("inh-existing");
    expect(m.update.mock.calls[0][0]).toMatchObject({
      where: { id: "inh-existing" },
      data: { inheritsFromDepartmentId: "dept-parent2", establishmentId: "est-1", status: "ACTIVE" },
    });
    expect(m.create).not.toHaveBeenCalled();
  });
});

describe("getEffectiveBudgetId", () => {
  it("returns the parent's ACTIVE budget when the child inherits", async () => {
    m.findFirst.mockResolvedValue({ id: "inh-1", departmentId: "dept-child", inheritsFromDepartmentId: "dept-parent", status: "ACTIVE" });
    m.budgetFindFirst.mockResolvedValue({ id: "budget-parent" });
    expect(await getEffectiveBudgetId("dept-child")).toBe("budget-parent");
    expect(m.budgetFindFirst.mock.calls[0][0].where).toMatchObject({ departmentId: "dept-parent", status: "ACTIVE", deletedAt: null });
  });

  it("falls back to the child's own establishment budget (never an establishment id) when the parent has no budget", async () => {
    m.findFirst
      .mockResolvedValueOnce({ id: "inh-1", departmentId: "dept-child", inheritsFromDepartmentId: "dept-parent", status: "ACTIVE" })
      .mockResolvedValueOnce(null);
    m.budgetFindFirst.mockResolvedValue(null);
    m.establishmentFindFirst.mockResolvedValue({ id: "est-child" });
    m.budgetFindFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: "budget-own" });
    expect(await getEffectiveBudgetId("dept-child")).toBe("budget-own");
  });

  it("stops safely on a cyclic inheritance chain", async () => {
    m.findFirst.mockImplementation(async ({ where }: { where: { departmentId: string } }) => ({
      id: `inh-${where.departmentId}`, departmentId: where.departmentId,
      inheritsFromDepartmentId: where.departmentId === "dept-a" ? "dept-b" : "dept-a", status: "ACTIVE",
    }));
    m.budgetFindFirst.mockResolvedValue(null);
    m.establishmentFindFirst.mockResolvedValue(null);
    expect(await getEffectiveBudgetId("dept-a")).toBeNull();
  });
});

describe("dropViewResolution", () => {
  it("reverts a DROP_VIEW child to its own budget and marks the inheritance DROPPED", async () => {
    m.findFirst.mockResolvedValue({ id: "inh-1", departmentId: "dept-child", inheritsFromDepartmentId: "dept-parent", dropViewPolicy: "DROP_VIEW", status: "ACTIVE" });
    m.budgetFindMany.mockResolvedValue([{ id: "budget-parent", status: "DROPPED" }]);
    m.establishmentFindFirst.mockResolvedValue({ id: "est-child" });
    m.budgetFindFirst.mockResolvedValue({ id: "budget-own" });
    const result = await dropViewResolution("dept-child");
    expect(result).toEqual({ childId: "budget-own", resolution: "DROPPED_TO_OWN_BUDGET" });
    expect(m.update.mock.calls[0][0]).toMatchObject({
      where: { id: "inh-1" },
      data: { status: "DROPPED", effectiveBudgetId: "budget-own" },
    });
  });

  it("keeps the parent budget view for FALLBACK policy", async () => {
    m.findFirst.mockResolvedValue({ id: "inh-1", departmentId: "dept-child", inheritsFromDepartmentId: "dept-parent", dropViewPolicy: "FALLBACK", status: "ACTIVE" });
    m.budgetFindMany.mockResolvedValue([{ id: "budget-parent", status: "DROPPED" }]);
    const result = await dropViewResolution("dept-child");
    expect(result).toEqual({ childId: "budget-parent", resolution: "KEPT_PARENT_BUDGET" });
    expect(m.update).not.toHaveBeenCalled();
  });

  it("does nothing when the parent budget is still ACTIVE", async () => {
    m.findFirst.mockResolvedValue({ id: "inh-1", departmentId: "dept-child", inheritsFromDepartmentId: "dept-parent", dropViewPolicy: "DROP_VIEW", status: "ACTIVE" });
    m.budgetFindMany.mockResolvedValue([{ id: "budget-parent", status: "ACTIVE" }]);
    expect(await dropViewResolution("dept-child")).toEqual({ childId: "budget-parent", resolution: "PARENT_NOT_DROPPED" });
    expect(m.update).not.toHaveBeenCalled();
  });
});
