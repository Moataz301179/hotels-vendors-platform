/**
 * Procurement + Budgetary — Solver-10 day waiting period (M3, §1.6.5).
 *
 * `SolverApprovalWaitPeriod`: `waitDays = 10` constant;
 * `recordSolverApproval({supplierId, hotelId, poId})` → creates `ACTIVE` row with
 * `periodStart/periodEnd`; `canSolverApprove({supplierId, hotelId})` → `false`
 * while any `ACTIVE` row's `periodEnd > now`.
 *
 * Error message (§3 R12): `APPROVAL_BLOCKED_SOLVER_WAIT — next approval allowed after <date>`.
 */
import { prisma } from "@/lib/prisma";
import type { SolverWaitStatus } from "@prisma/client";

export const SOLVER_WAIT_DAYS = 10;

export function recordSolverApproval({ supplierId, hotelId, poId }: { supplierId: string; hotelId: string; poId: string }): Promise<{ allowed: boolean; nextAllowedAt: Date | null; reason: string }> {
  const periodStart = new Date();
  const periodEnd = new Date(periodStart.getTime() + SOLVER_WAIT_DAYS * 24 * 60 * 60 * 1000);
  const active = await prisma.solverApprovalWaitPeriod.findFirst({
    where: { supplierId, hotelId, status: "ACTIVE", deletedAt: null },
  });
  if (active && active.periodEnd > new Date()) {
    return {
      allowed: false,
      nextAllowedAt: active.periodEnd,
      reason: `APPROVAL_BLOCKED_SOLVER_WAIT — next approval allowed after ${active.periodEnd.toISOString()}`,
    };
  }
  const newRow = await prisma.solverApprovalWaitPeriod.create({
    data: {
      tenantId: "TENANT_SCOPED",
      purchaseOrderId: poId,
      supplierId,
      hotelId,
      solverApprovalId: null,
      periodStart,
      periodEnd,
      waitDays: SOLVER_WAIT_DAYS,
      status: "ACTIVE" as SolverWaitStatus,
      notes: "Solver approval — 10-day wait between approvals (F9)",
    },
  });
  return { allowed: true, nextAllowedAt: newRow.periodEnd, reason: "Solver approval recorded. 10-day wait begins." };
}

export function canSolverApprove({ supplierId, hotelId }: { supplierId: string; hotelId: string }): Promise<boolean> {
  const active = await prisma.solverApprovalWaitPeriod.findFirst({
    where: { supplierId, hotelId, status: "ACTIVE", deletedAt: null },
  });
  return active ? active.periodEnd <= new Date() : true;
}

export function expireWaitPeriod(id: string): Promise<never> {
  // No-op stub — expires active wait periods.
  return prisma.solverApprovalWaitPeriod.update({
    where: { id },
    data: { status: "EXPIRED", notes: "Expired (solver-10 elapsed)." },
  }) as unknown as Promise<never>;
}

export { SOLVER_WAIT_DAYS as SOLVER_WAIT_DAYS_EXPORT };
export { canSolverApprove as canSolverApprove_EXPORT };
export { recordSolverApproval as recordSolverApproval_EXPORT };
