/**
 * Procurement + Budgetary — Solver-10 day waiting period (M3, §1.6.5).
 *
 * `SolverApprovalWaitPeriod`: `waitDays = 10` constant;
 * `recordSolverApproval({tenantId, supplierId, hotelId, poId})` → creates an
 * `ACTIVE` row with `periodStart/periodEnd`; `canSolverApprove` → `false` while
 * any ACTIVE row's `periodEnd > now`. Every query is tenant-scoped (G1).
 *
 * Error message (§3 R12): `APPROVAL_BLOCKED_SOLVER_WAIT — next approval allowed after <date>`.
 */
import { prisma } from "@/lib/prisma";
import type { SolverApprovalWaitPeriod, SolverWaitStatus } from "@prisma/client";

export const SOLVER_WAIT_DAYS = 10;

export type RecordSolverApprovalInput = {
  tenantId: string;
  supplierId: string;
  hotelId: string;
  poId: string;
};

export type SolverWaitDecision = {
  allowed: boolean;
  nextAllowedAt: Date | null;
  reason: string;
};

export async function recordSolverApproval({
  tenantId,
  supplierId,
  hotelId,
  poId,
}: RecordSolverApprovalInput): Promise<SolverWaitDecision> {
  if (!tenantId) throw new Error("TENANT_ID_REQUIRED");
  const periodStart = new Date();
  const periodEnd = new Date(periodStart.getTime() + SOLVER_WAIT_DAYS * 24 * 60 * 60 * 1000);
  const active = await prisma.solverApprovalWaitPeriod.findFirst({
    where: { tenantId, supplierId, hotelId, status: "ACTIVE", deletedAt: null },
  });
  if (active && active.periodEnd > periodStart) {
    return {
      allowed: false,
      nextAllowedAt: active.periodEnd,
      reason: `APPROVAL_BLOCKED_SOLVER_WAIT — next approval allowed after ${active.periodEnd.toISOString()}`,
    };
  }
  const newRow = await prisma.solverApprovalWaitPeriod.create({
    data: {
      tenantId,
      purchaseOrderId: poId,
      supplierId,
      hotelId,
      solverApprovalId: null,
      periodStart,
      periodEnd,
      waitDays: SOLVER_WAIT_DAYS,
      status: "ACTIVE" satisfies SolverWaitStatus,
      notes: "Solver approval — 10-day wait between approvals (F9)",
    },
  });
  return { allowed: true, nextAllowedAt: newRow.periodEnd, reason: "Solver approval recorded. 10-day wait begins." };
}

export async function canSolverApprove({
  tenantId,
  supplierId,
  hotelId,
}: {
  tenantId: string;
  supplierId: string;
  hotelId: string;
}): Promise<boolean> {
  if (!tenantId) throw new Error("TENANT_ID_REQUIRED");
  const active = await prisma.solverApprovalWaitPeriod.findFirst({
    where: { tenantId, supplierId, hotelId, status: "ACTIVE", deletedAt: null },
  });
  return active ? active.periodEnd <= new Date() : true;
}

export async function expireWaitPeriod({
  tenantId,
  id,
}: {
  tenantId: string;
  id: string;
}): Promise<SolverApprovalWaitPeriod> {
  if (!tenantId) throw new Error("TENANT_ID_REQUIRED");
  const existing = await prisma.solverApprovalWaitPeriod.findFirst({
    where: { id, tenantId, deletedAt: null },
    select: { id: true, status: true },
  });
  if (!existing) throw new Error("SOLVER_WAIT_PERIOD_NOT_FOUND");
  if (existing.status === "EXPIRED") {
    return prisma.solverApprovalWaitPeriod.findFirstOrThrow({ where: { id: existing.id, tenantId } });
  }
  return prisma.solverApprovalWaitPeriod.update({
    where: { id: existing.id },
    data: { status: "EXPIRED", notes: "Expired (solver-10 elapsed)." },
  });
}

export { SOLVER_WAIT_DAYS as SOLVER_WAIT_DAYS_EXPORT };
export { canSolverApprove as canSolverApprove_EXPORT };
export { recordSolverApproval as recordSolverApproval_EXPORT };
