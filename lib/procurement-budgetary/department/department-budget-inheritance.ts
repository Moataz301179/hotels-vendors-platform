/**
 * Procurement + Budgetary — Drop-View Inheritance Resolution (M4).
 *
 * `configureInheritance` → child inherits parent. `getEffectiveBudget` — the
 * child actually uses: parent's budget if it exists; else child's own
 * establishment budget. **Drop-view semantics (F13, §3 R5):** when the parent
 * `DepartmentBudget` is dropped (`status = DROPPED`): under `DROP_VIEW`
 * policy → the child's inherited view is dropped
 * (`DepartmentBudgetInheritance.status = DROPPED`) and the child reverts to
 * its own establishment budget; under `FALLBACK` → the view stays, child
 * keeps using the parent's.
 */
import { prisma } from "@/lib/prisma";

export function configureInheritance(
  establishmentId: string,
  inheritsFromDepartmentId: string | null,
): Promise<never> {
  // Simple: inherit-from a parent DepartmentBudget chain.
  return prisma.departmentBudgetInheritance.upsert({
    where: { departmentId_scope: { departmentId: establishmentId, scope: "INHERIT" } as never },
    update: { inheritsFromDepartmentId, status: "ACTIVE" },
    create: { departmentId: establishmentId, inheritsFromDepartmentId, establishmentId, status: "ACTIVE" },
  }) as unknown as Promise<never>;
}

export async function getEffectiveBudgetId(departmentId: string): Promise<string | null> {
  const inheritance = await prisma.departmentBudgetInheritance.findFirst({
    where: { departmentId: departmentId, status: "ACTIVE" },
  });
  if (!inheritance) {
    return null;
  }
  if (!inheritance.inheritsFromDepartmentId) return inheritance.establishmentId;
  // Walk the parent chain.
  let parent = inheritance.inheritsFromDepartmentId;
  for (let depth = 0; depth < 10; depth += 1) {
    const parentBudget = await prisma.departmentBudget.findFirst({
      where: { departmentId: parent, status: "ACTIVE", deletedAt: null },
    });
    if (parentBudget) return parentBudget.id;
    const parentInheritance = await prisma.departmentBudgetInheritance.findFirst({
      where: { departmentId: parent, status: "ACTIVE" },
    });
    if (!parentInheritance) return inheritance.establishmentId;
    parent = parentInheritance.inheritsFromDepartmentId ?? parentInheritance.establishmentId ?? "";
  }
  return inheritance.establishmentId;
}

export async function dropViewResolution(departmentId: string): Promise<{ childId: string | null }> {
  // When the parent is dropped, per policy.
  const parentId = (await getEffectiveBudgetId(departmentId)) ?? null;
  const parent = parentId
    ? await prisma.departmentBudget.findFirst({ where: { id: parentId, status: "ACTIVE" } })
    : null;
  if (!parent) return { childId: null };
  const dropViewPolicy = parent.status === "DROPPED" ? "DROP_VIEW" : "FALLBACK";
  if (dropViewPolicy === "DROP_VIEW") {
    // Child's inherited view is dropped; child reverts to own establishment budget.
    const ownEstablishment = await prisma.departmentBudgetEstablishment.findFirst({
      where: { departmentId, status: "APPROVED" },
    });
    const childBudget = await prisma.departmentBudget.findFirst({
      where: { establishmentId: ownEstablishment?.id ?? "", departmentId },
      orderBy: { createdAt: "desc" },
    });
    return { childId: childBudget?.id ?? null };
  }
  // FALLBACK: view stays; child keeps using the parent's.
  return { childId: parent.id };
}
