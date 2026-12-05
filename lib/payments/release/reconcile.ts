/**
 * Reconciliation: HV's release records against the funder's own statement.
 *
 * Five things can be true after a run, and each has one outcome:
 *   MATCHED                  nothing to do
 *   HV_ONLY                  recorded, funder never executed -> RECORDED_NOT_EXECUTED, escalate
 *   FUNDER_ONLY              funder executed, HV has no record -> adopt + EXECUTED_NOT_RECORDED, escalate
 *   AMOUNT_MISMATCH          amounts disagree -> no auto-fix, escalate
 *   DOUBLE_RELEASE           two live releases for one invoice -> escalate, block further releases
 * A duplicate statement row is reported, never netted away.
 */

import { deriveIdempotencyKey, payloadHash } from "./keys";
import { canonicalJson } from "./canonical";
import { releaseRecordHash } from "./service";
import type { ReleaseDeps } from "./service";
import type { ReleaseRecord } from "./types";

export type StatementRow = {
  instructionId?: string | null;
  invoiceId: string;
  idempotencyKey?: string | null;
  amount: number;
  currency: string;
  status: string;
  valueDate?: string;
};

export type ReconcileKind =
  | "MATCHED"
  | "HV_ONLY"
  | "FUNDER_ONLY"
  | "AMOUNT_MISMATCH"
  | "DOUBLE_RELEASE"
  | "DUPLICATE_STATEMENT_ROW";

export type ReconcileItem = {
  kind: ReconcileKind;
  invoiceId: string;
  releaseId?: string;
  detail: string;
};

export type ReconcileReport = {
  funder: string;
  at: Date;
  statementRows: number;
  releaseRecords: number;
  items: ReconcileItem[];
  counts: Record<ReconcileKind, number>;
};

const EXECUTED = new Set(["DISBURSED", "SETTLED", "PAID", "COMPLETED"]);

/**
 * Flag an anomaly on a release, re-reading the row first so a flag set earlier
 * in the same run cannot make this update stale. Safe to call more than once.
 */
async function flagAnomaly(
  deps: ReleaseDeps,
  input: {
    releaseId: string;
    anomaly: string;
    type: string;
    actorId: string;
    at: Date;
    body: Record<string, unknown>;
    nextAttemptAt?: Date | null;
  }
): Promise<boolean> {
  const current = await deps.store.getById(input.releaseId);
  if (!current) return false;
  if (current.anomaly === input.anomaly && input.nextAttemptAt === undefined) return false;
  // A double release outranks every other flag: nothing clears or overwrites it
  // automatically, a human resolves it with the funder.
  if (current.anomaly === "DOUBLE_RELEASE" && input.anomaly !== "DOUBLE_RELEASE") return false;
  try {
    await deps.store.update(current.id, current.version, {
      anomaly: input.anomaly,
      ...(input.nextAttemptAt !== undefined ? { nextAttemptAt: input.nextAttemptAt } : {}),
    });
  } catch {
    return false;
  }
  await deps.store.appendEvent({
    releaseId: current.id,
    type: input.type,
    actor: input.actorId,
    at: input.at,
    body: input.body,
  });
  return true;
}

export async function reconcileStatement(
  deps: ReleaseDeps,
  input: { funder: string; rows: StatementRow[]; actorId: string }
): Promise<ReconcileReport> {
  const now = deps.now ?? (() => new Date());
  const at = now();
  const items: ReconcileItem[] = [];
  const releases = await deps.store.listForFunder(input.funder);

  const byInstruction = new Map<string, ReleaseRecord>();
  const byKey = new Map<string, ReleaseRecord>();
  const byInvoice = new Map<string, ReleaseRecord[]>();
  for (const release of releases) {
    if (release.status === "VOID") continue;
    if (release.funderInstructionId) byInstruction.set(release.funderInstructionId, release);
    byKey.set(release.idempotencyKey, release);
    const list = byInvoice.get(release.invoiceId) ?? [];
    list.push(release);
    byInvoice.set(release.invoiceId, list);
  }

  for (const [invoiceId, list] of byInvoice) {
    if (list.length > 1) {
      items.push({
        kind: "DOUBLE_RELEASE",
        invoiceId,
        releaseId: list[0].id,
        detail: `${list.length} live release records for one invoice`,
      });
      for (const release of list) {
        await flagAnomaly(deps, {
          releaseId: release.id,
          anomaly: "DOUBLE_RELEASE",
          type: "RECONCILE_DOUBLE_RELEASE",
          actorId: input.actorId,
          at,
          body: { siblingReleaseIds: list.filter(r => r.id !== release.id).map(r => r.id) },
        });
      }
    }
  }

  const seenInstruction = new Set<string>();
  const matchedReleases = new Set<string>();

  for (const row of input.rows) {
    const release =
      (row.instructionId ? byInstruction.get(row.instructionId) : undefined) ??
      (row.idempotencyKey ? byKey.get(row.idempotencyKey) : undefined) ??
      (byInvoice.get(row.invoiceId)?.length === 1 ? byInvoice.get(row.invoiceId)?.[0] : undefined);

    if (row.instructionId) {
      if (seenInstruction.has(row.instructionId)) {
        items.push({
          kind: "DUPLICATE_STATEMENT_ROW",
          invoiceId: row.invoiceId,
          detail: `statement lists instruction ${row.instructionId} more than once`,
        });
      }
      seenInstruction.add(row.instructionId);
    }

    if (!release) {
      const key = row.idempotencyKey || deriveIdempotencyKey({ tenantId: "unknown", funder: input.funder, invoiceId: row.invoiceId });
      const payload = { invoiceId: row.invoiceId, grossAmount: row.amount, currency: row.currency, source: "funder-statement" };
      const created = await deps.store.insertIntent({
        id: `rel_reconciled_${row.invoiceId}_${Math.random().toString(36).slice(2, 8)}`,
        tenantId: "unknown",
        funder: input.funder,
        invoiceId: row.invoiceId,
        orderId: null,
        supplierId: null,
        amount: row.amount,
        currency: row.currency,
        status: EXECUTED.has(row.status.toUpperCase()) ? "CONFIRMED" : "SUBMITTED",
        idempotencyKey: key,
        payloadHash: payloadHash(payload),
        payloadSnapshot: canonicalJson(payload),
        recordHash: releaseRecordHash({
          tenantId: "unknown",
          funder: input.funder,
          invoiceId: row.invoiceId,
          amount: row.amount,
          currency: row.currency,
          idempotencyKey: key,
          payloadHash: payloadHash(payload),
        }),
        attemptCount: 0,
        version: 0,
        nextAttemptAt: null,
        lastError: null,
        funderInstructionId: row.instructionId ?? null,
        funderFundingId: null,
        submittedAt: at,
        confirmedAt: EXECUTED.has(row.status.toUpperCase()) ? at : null,
        releasedByUserId: null,
        releasedByRole: null,
        approvedByUserId: null,
        approvedByRole: null,
        approvedAt: null,
        anomaly: "EXECUTED_NOT_RECORDED",
        createdAt: at,
        updatedAt: at,
      });
      await deps.store.appendEvent({
        releaseId: created.id,
        type: "RECONCILE_ADOPTED_EXECUTED",
        actor: input.actorId,
        at,
        body: { instructionId: row.instructionId ?? null, amount: row.amount, status: row.status },
      });
      items.push({
        kind: "FUNDER_ONLY",
        invoiceId: row.invoiceId,
        releaseId: created.id,
        detail: `funder reports ${row.status} for ${row.amount} ${row.currency} with no HV release record`,
      });
      continue;
    }

    matchedReleases.add(release.id);

    if (Math.abs(release.amount - row.amount) > 0.005 || release.currency !== row.currency) {
      await flagAnomaly(deps, {
        releaseId: release.id,
        anomaly: "AMOUNT_MISMATCH",
        type: "RECONCILE_AMOUNT_MISMATCH",
        actorId: input.actorId,
        at,
        body: { recordedAmount: release.amount, statementAmount: row.amount, statementCurrency: row.currency },
      });
      items.push({
        kind: "AMOUNT_MISMATCH",
        invoiceId: row.invoiceId,
        releaseId: release.id,
        detail: `recorded ${release.amount} ${release.currency}, statement ${row.amount} ${row.currency}`,
      });
      continue;
    }

    if (EXECUTED.has(row.status.toUpperCase()) && release.status !== "CONFIRMED") {
      try {
        await deps.store.transition(release.id, release.version, ["SUBMITTED", "UNKNOWN_OUTCOME", "SUBMITTING"], "CONFIRMED", {
          confirmedAt: at,
          funderInstructionId: release.funderInstructionId ?? row.instructionId ?? null,
          // A matching statement clears a stale "not executed" flag, but never a
          // double-release flag: that one needs a human.
          anomaly: release.anomaly === "DOUBLE_RELEASE" ? "DOUBLE_RELEASE" : null,
        });
        await deps.store.appendEvent({
          releaseId: release.id,
          type: "RECONCILE_CONFIRMED",
          actor: input.actorId,
          at,
          body: { statementStatus: row.status },
        });
      } catch {
        // Another worker moved it; the statement still matches.
      }
    }

    items.push({
      kind: "MATCHED",
      invoiceId: row.invoiceId,
      releaseId: release.id,
      detail: `statement ${row.status} matches record ${release.status}`,
    });
  }

  for (const release of releases) {
    if (matchedReleases.has(release.id)) continue;
    if (release.status === "VOID" || release.status === "FAILED") continue;
    if (release.status === "INTENT") continue;
    if (release.anomaly === "RECORDED_NOT_EXECUTED") {
      items.push({
        kind: "HV_ONLY",
        invoiceId: release.invoiceId,
        releaseId: release.id,
        detail: "recorded but not executed (already flagged)",
      });
      continue;
    }
    await flagAnomaly(deps, {
      releaseId: release.id,
      anomaly: "RECORDED_NOT_EXECUTED",
      type: "RECONCILE_NOT_EXECUTED",
      actorId: input.actorId,
      at,
      body: { status: release.status, funderInstructionId: release.funderInstructionId },
      nextAttemptAt: new Date(at.getTime() + 15 * 60 * 1000),
    });
    items.push({
      kind: "HV_ONLY",
      invoiceId: release.invoiceId,
      releaseId: release.id,
      detail: `HV record is ${release.status}; the funder statement has no matching execution`,
    });
  }

  const counts: Record<ReconcileKind, number> = {
    MATCHED: 0,
    HV_ONLY: 0,
    FUNDER_ONLY: 0,
    AMOUNT_MISMATCH: 0,
    DOUBLE_RELEASE: 0,
    DUPLICATE_STATEMENT_ROW: 0,
  };
  for (const item of items) counts[item.kind] += 1;

  return {
    funder: input.funder,
    at,
    statementRows: input.rows.length,
    releaseRecords: releases.length,
    items,
    counts,
  };
}
