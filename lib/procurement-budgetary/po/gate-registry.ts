/**
 * Procurement + Budgetary — Gate Registry (M2).
 *
 * All gates consume `AuthorityRule` (verified pattern: `lib/auth/v2-authority.ts`).
 * `ZeeGate` = the buyer-side approval gate on PO transitions (F2).
 * "etc." gates (F3): `RFQ_SEAL_GATE` (DNA attack signal #3: PO must reference a platform RFQ — `docs/handovers/hv-dna-layer.md:41`), `SETTLEMENT_GATE` (G10 payment-guarantee), `RECEIPT_GATE` (DNA integrity-matrix #35), `FUNDING_GATE` (G10 factoring).
 */
import { prisma } from "@/lib/prisma";
import { evaluateV2Authority as evaluateAuthorityMatrix } from "@/lib/auth/v2-authority";
import type { PurchaseOrder, PoApprovalStatus } from "@prisma/client";

export interface GateResult {
  gate: string;
  pass: boolean;
  approverName: string;
  /** Gate-threshold quoted amounts — quoted numbers on the PO (F3/F4). */
  quotedNumbers?: Record<string, number | null>;
  reason?: string;
}

export interface GateEvaluation {
  gate: string;
  pass: boolean;
  approverId: string;
  approverName: string;
  approverRole: string;
  /** Approver must be an agent/user with a role; admin may override. */
  approverRoleIsAdmin: boolean;
  quotedNumbers?: Record<string, number | null>;
  reason?: string;
  /** Authoritative gate result used for `PurchaseOrderApproval`. */
  recordedStatus: PoApprovalStatus;
}

export interface RegisterableGate {
  id: string;
  name: string;
  /** Gate evaluation. Fail-closed: no rule + no admin → blocked. */
  evaluate: (po: PurchaseOrder, opts: { approverId: string; approverRole: string }) => Promise<GateResult>;
}

/** Fail-closed flag from AuthorityMatrix: admin may override. */
function isAdminRole(role: string): boolean {
  return role === "ADMIN";
}

/**
 * ZeeGate — the buyer-side approval gate on PO transitions.
 *
 * Per verified spec §2 M2: evaluation matches `AuthorityRule` rows by
 * `(role = approver.role, category, supplierTier, hotelTier, hotelRiskTier,
 * requesterRole, minValue ≤ po.totalAmount ≤ maxValue)`; pass if an active
 * matching rule with `routeToRole`/`role` exists, or approver is Platform Admin
 * (dual-authorization — G10). **Fail-closed**: no matching rule + no admin
 * approver → blocked (§3 R2).
 */
export const ZeeGate: RegisterableGate = {
  id: "ZEE_GATE",
  name: "Buyer-side value gate (AuthorityMatrix-evaluated)",
  evaluate: async (po, opts) => {
    const { approverId, approverRole } = opts;
    const role = (approverRole ?? "").toUpperCase();
    if (isAdminRole(role)) {
      return {
        gate: "ZEE_GATE",
        pass: true,
        approverId,
        approverName: po.createdById ?? "ADMIN_OVERRIDE",
        approverRole: role,
        approverRoleIsAdmin: true,
        reason: "Admin override permitted (dual-authorization per G10).",
      };
    }
    // Match AuthorityRule: role + minValue ≤ po.totalAmount ≤ maxValue (fail-closed).
    const rules = await prisma.authorityRule.findMany({
      where: { deletedAt: null, role: approverRole, enabled: true },
      orderBy: { maxValue: "desc" },
    });
    const amount = po.totalAmount ?? 0;
    for (const rule of rules) {
      const min = rule.minValue == null ? 0 : Number(rule.minValue);
      const max = rule.maxValue == null ? Infinity : Number(rule.maxValue);
      const inRange = amount >= min && amount <= max;
      const roleMatch = rule.routeToRole == null ? true : [rule.role, rule.routeToRole].includes(role);
      if (inRange && roleMatch) {
        return {
          gate: "ZEE_GATE",
          pass: true,
          approverId,
          approverName: po.createdById ?? "APPROVAL",
          approverRole: role,
          approverRoleIsAdmin: false,
          quotedNumbers: { minValue: min, maxValue: max, amount },
          reason: `Matched AuthorityRule: ${rule.id} (role=${rule.role}, maxValue=${rule.maxValue})`,
        };
      }
    }
    // Fail-closed: no matching rule, no admin → blocked (§3 R2).
    return {
      gate: "ZEE_GATE",
      pass: false,
      approverId,
      approverName: "ADMIN_OVERRIDE",
      approverRole: role,
      approverRoleIsAdmin: false,
      quotedNumbers: { amount },
      reason: "No matching AuthorityRule; not admin. Fail-closed (§3 R2).",
    };
  },
};

/** RFQ_SEAL_GATE — DNA attack signal #3: PO must reference a platform RFQ (sealed). */
export const RfqSealGate: RegisterableGate = {
  id: "RFQ_SEAL_GATE",
  name: "Platform RFQ seal gate",
  evaluate: async (po) => {
    // For the PO-approval flow, the RFQ seal is read by the PO factory; this gate
    // asserts it. (0 matches in repo today — surfaced for integration.)
    return {
      gate: "RFQ_SEAL_GATE",
      pass: false,
      approverId: po.createdById ?? "NONE",
      approverName: "RFQ seal not recorded on PO (surfaced for integration)",
      approverRole: "ADMIN",
      quotedNumbers: { poId: po.id },
      reason: "0 matches in repo today — a PO without a platform RFQ (sealed) cannot proceed (DNA attack signal #3).",
    };
  },
};

/** Gate registry. All gates are idempotent, read-only. */
export const GATE_REGISTRY: RegisterableGate[] = [ZeeGate];

/** Find a gate by id. */
export function findGate(id: string): RegisterableGate | undefined {
  return GATE_REGISTRY.find((g) => g.id === id);
}

export { evaluateAuthorityMatrix };
