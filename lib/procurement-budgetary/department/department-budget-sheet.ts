/**
 * Procurement + Budgetary — Department Establishment Sheets (M4).
 */
import { prisma } from "@/lib/prisma";
import type { DepartmentBudgetEstablishment, DepartmentBudget, DepartmentBudgetStatus } from "@prisma/client";

export function createEstablishment({
  tenantId, departmentId, periodStart, periodEnd,
}: { tenantId: string; departmentId: string; periodStart: Date; periodEnd: Date }): Promise<DepartmentBudgetEstablishment> {
  return prisma.departmentBudgetEstablishment.create({
    data: { tenantId, departmentId, periodStart, periodEnd, status: "DRAFT", version: 1 },
  });
}

export function approveEstablishment(id: string, editorName: string): Promise<DepartmentBudgetEstablishment> {
  return prisma.departmentBudgetEstablishment.update({
    where: { id },
    data: { status: "APPROVED", establishedById: null, version: 2 },
  });
}

/** On establishment approval: write editor assignments (F11). */
export async function assignEditor(
  establishmentId: string,
  editorId: string,
  editorName: string,
  departmentId: string,
  tenantId: string,
): Promise<void> {
  await prisma.departmentBudgetAssignment.create({
    data: {
      establishmentId,
      editorId,
      editorName,
      role: "Editor",
      status: "ASSIGNED",
      assignedAt: new Date(),
    },
  });
  void departmentId; void tenantId;
}

export function allocateBudget({
  establishmentId, departmentId, amount, currency = "EGP", periodStart, periodEnd,
}: {
  establishmentId: string; departmentId: string; amount: number; currency?: string; periodStart: Date; periodEnd: Date;
}): Promise<DepartmentBudget> {
  return prisma.departmentBudget.create({
    data: {
      tenantId: "TENANT_SCOPED_BY_ESTABLISHMENT",
      establishmentId,
      departmentId,
      periodStart,
      periodEnd,
      amount,
      currency,
      status: "ACTIVE",
      parentBudgetId: null,
    },
  });
}

export function setStatus(id: string, status: DepartmentBudgetStatus): Promise<DepartmentBudget> {
  return prisma.departmentBudget.update({ where: { id }, data: { status } });
}

export function inheritAssignments(establishmentId: string): Promise<{ editorId: string | null; editorName: string | null }[]> {
  return prisma.departmentBudgetAssignment.findMany({
    where: { establishmentId, status: "ASSIGNED", deletedAt: null },
    select: { editorId: true, editorName: true },
  });
}

export function getEffectiveBudget(departmentId: string): Promise<DepartmentBudget | null> {
  return prisma.departmentBudget.findFirst({
    where: { departmentId, status: "ACTIVE", deletedAt: null },
    orderBy: { createdAt: "desc" },
  });
}
