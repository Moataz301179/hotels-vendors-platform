/**
 * Procurement + Budgetary — Drop-View Inheritance Resolution (M4).
 *
 * `configureInheritance` → child department inherits from a parent department.
 * `getEffectiveBudgetId` — the child actually uses: the parent's ACTIVE budget
 * if it exists; else the child's own establishment budget.
 *
 * **Drop-view semantics:** when the parent budget is DROPPED:
 *  - `DROP_VIEW`: the child's inherited view is dropped
 *    (`DepartmentBudgetInheritance.status = DROPPED`) and the child reverts to
 *    its own establishment budget.
 *  - `FALLBACK`: the view stays; the child keeps using the parent's budget id
 *    (the caller must treat the parent budget as unavailable).
 *
 * Type-safe Prisma queries only: `DepartmentBudgetInheritance` has no composite
 * unique key, so configuration is an explicit find-active + update/create
 * inside a transaction rather than an invalid `upsert` with a cast.
 */
import { prisma } from "@/lib/prisma";
import type {
  DepartmentBudgetDropViewPolicy,
  DepartmentBudgetInheritance,
  DepartmentBudgetInheritanceStatus,
} from "@prisma/client";

const MAX_CHAIN_DEPTH = 10;

export type ConfigureInheritanceInput = {
  departmentId: string;
  inheritsFromDepartmentId: string | null;
  establishmentId?: string | null;
  dropViewPolicy?: DepartmentBudgetDropViewPolicy;
};

export async function configureInheritance(
  departmentIdOrInput: string | ConfigureInheritanceInput,
  inheritsFromDepartmentId?: string | null,
): Promise<DepartmentBudgetInheritance> {
  const input: ConfigureInheritanceInput = typeof departmentIdOrInput === "string"
    ? { departmentId: departmentIdOrInput, inheritsFromDepartmentId: inheritsFromDepartmentId ?? null }
    : departmentIdOrInput;
  if (!input.departmentId) throw new Error("DEPARTMENT_ID_REQUIRED");

  return prisma.$transaction(async (tx) => {
    const existing = await tx.departmentBudgetInheritance.findFirst({
      where: { departmentId: input.departmentId, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    if (existing) {
      return tx.departmentBudgetInheritance.update({
        where: { id: existing.id },
        data: {
          inheritsFromDepartmentId: input.inheritsFromDepartmentId,
          ...(input.establishmentId !== undefined ? { establishmentId: input.establishmentId } : {}),
          ...(input.dropViewPolicy ? { dropViewPolicy: input.dropViewPolicy } : {}),
          status: "ACTIVE" satisfies DepartmentBudgetInheritanceStatus,
          resolvedAt: null,
        },
      });
    }
    return tx.departmentBudgetInheritance.create({
      data: {
        departmentId: input.departmentId,
        inheritsFromDepartmentId: input.inheritsFromDepartmentId,
        establishmentId: input.establishmentId ?? null,
        dropViewPolicy: input.dropViewPolicy ?? "DROP_VIEW",
        status: "ACTIVE",
      },
    });
  });
}

async function ownEstablishmentBudgetId(departmentId: string): Promise<string | null> {
  const ownEstablishment = await prisma.departmentBudgetEstablishment.findFirst({
    where: { departmentId, status: "APPROVED", deletedAt: null },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (!ownEstablishment) return null;
  const ownBudget = await prisma.departmentBudget.findFirst({
    where: { establishmentId: ownEstablishment.id, departmentId, status: "ACTIVE", deletedAt: null },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  return ownBudget?.id ?? null;
}

/**
 * Resolve the budget record the department should use. Walks the parent chain
 * up to MAX_CHAIN_DEPTH, cycle-safe. Returns the parent's ACTIVE
 * `DepartmentBudget.id`, else the child's own establishment budget id, else
 * null. It never returns an establishment id in place of a budget id.
 */
export async function getEffectiveBudgetId(departmentId: string): Promise<string | null> {
  const visited = new Set<string>([departmentId]);
  let current = departmentId;
  let firstInheritance: DepartmentBudgetInheritance | null = null;

  for (let depth = 0; depth < MAX_CHAIN_DEPTH; depth += 1) {
    const inheritance = await prisma.departmentBudgetInheritance.findFirst({
      where: { departmentId: current, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
    });
    if (depth === 0) firstInheritance = inheritance;
    if (!inheritance) break;

    const parentDepartmentId = inheritance.inheritsFromDepartmentId;
    if (!parentDepartmentId || visited.has(parentDepartmentId)) break;
    visited.add(parentDepartmentId);

    const parentBudget = await prisma.departmentBudget.findFirst({
      where: { departmentId: parentDepartmentId, status: "ACTIVE", deletedAt: null },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    if (parentBudget) return parentBudget.id;
    current = parentDepartmentId;
  }

  const fallbackDepartmentId = firstInheritance?.departmentId ?? departmentId;
  return ownEstablishmentBudgetId(fallbackDepartmentId);
}

export type DropViewResolution = {
  childId: string | null;
  resolution: "NO_INHERITANCE" | "PARENT_NOT_DROPPED" | "DROPPED_TO_OWN_BUDGET" | "KEPT_PARENT_BUDGET" | "DROPPED_NO_OWN_BUDGET";
};

/**
 * Resolve drop-view semantics for a child department whose inherited parent
 * budget may have been DROPPED. Mutates the inheritance row to DROPPED under
 * DROP_VIEW policy, clears effectiveBudgetId/resolvedAt, and returns the
 * budget the child should now use (own establishment budget, or parent's for
 * FALLBACK / non-dropped parents).
 */
export async function dropViewResolution(departmentId: string): Promise<DropViewResolution> {
  const inheritance = await prisma.departmentBudgetInheritance.findFirst({
    where: { departmentId, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
  });
  if (!inheritance) return { childId: null, resolution: "NO_INHERITANCE" };

  const parentDepartmentId = inheritance.inheritsFromDepartmentId;
  if (!parentDepartmentId) {
    const own = await ownEstablishmentBudgetId(departmentId);
    return own
      ? { childId: own, resolution: "DROPPED_TO_OWN_BUDGET" }
      : { childId: null, resolution: "DROPPED_NO_OWN_BUDGET" };
  }

  const parentBudgets = await prisma.departmentBudget.findMany({
    where: { departmentId: parentDepartmentId, deletedAt: null },
    orderBy: { createdAt: "desc" },
    select: { id: true, status: true },
  });
  const droppedBudget = parentBudgets.find((budget) => budget.status === "DROPPED") ?? null;
  const activeParentBudget = parentBudgets.find((budget) => budget.status === "ACTIVE") ?? null;

  if (!droppedBudget || activeParentBudget) {
    return { childId: activeParentBudget?.id ?? null, resolution: "PARENT_NOT_DROPPED" };
  }

  if (inheritance.dropViewPolicy === "FALLBACK") {
    return { childId: droppedBudget.id, resolution: "KEPT_PARENT_BUDGET" };
  }

  const own = await ownEstablishmentBudgetId(departmentId);
  await prisma.departmentBudgetInheritance.update({
    where: { id: inheritance.id },
    data: {
      status: "DROPPED",
      resolvedAt: new Date(),
      effectiveBudgetId: own,
    },
  });
  return own
    ? { childId: own, resolution: "DROPPED_TO_OWN_BUDGET" }
    : { childId: null, resolution: "DROPPED_NO_OWN_BUDGET" };
}
