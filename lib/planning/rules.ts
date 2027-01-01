import type { PlanningArtefactType, PlanningLineStatus, PlanningVerdict } from "@prisma/client";

/**
 * Pure ADR-0002 rules — no Prisma, so unit tests can exercise every invariant:
 * hierarchy limits, immutable executed lines, verdict-gated approvals with
 * four-eyes separation and the mapping from authority to permission code.
 */

export const PLANNING_PERMISSIONS = {
  propose: "planning:propose",
  verify: "planning:verify",
  approveDirective: "planning:approve_directive",
  approveSchedule: "planning:approve_schedule",
  supervise: "planning:supervise",
} as const;

export const ALL_PLANNING_PERMISSIONS = Object.values(PLANNING_PERMISSIONS);

export const AUTHORITY_PERMISSION = {
  HOTEL_SUPERVISION: PLANNING_PERMISSIONS.supervise,
  FINANCE_DIRECTIVE: PLANNING_PERMISSIONS.approveDirective,
  FINANCE_SCHEDULE: PLANNING_PERMISSIONS.approveSchedule,
} as const;

export type PlanningAuthorityName = keyof typeof AUTHORITY_PERMISSION;

/** Which authorities may act on which artefact. */
export const AUTHORITIES_FOR_ARTEFACT: Record<string, PlanningAuthorityName[]> = {
  DIRECTIVE: ["HOTEL_SUPERVISION", "FINANCE_DIRECTIVE"],
  SCHEDULE: ["FINANCE_SCHEDULE"],
};

/** Lines that have reached execution are immutable — changes become change requests. */
export const IMMUTABLE_LINE_STATUSES: readonly PlanningLineStatus[] = [
  "CONFIRMED",
  "IN_TRANSIT",
  "DELIVERED",
];

export function isLineImmutable(line: {
  status: PlanningLineStatus | string;
  immutableAt?: Date | string | null;
}): boolean {
  if (line.immutableAt) return true;
  return (IMMUTABLE_LINE_STATUSES as readonly string[]).includes(String(line.status));
}

export type CategoryAllocationInput = {
  category: string;
  budget: number;
  tolerancePct?: number | null;
};

export type DirectiveLimits = {
  budgetEnvelope: number;
  tolerancePct?: number | null;
};

export type RuleResult = { ok: true } | { ok: false; error: string; detail: string };

export function validateDirectiveAllocations(
  directive: DirectiveLimits,
  allocations: ReadonlyArray<CategoryAllocationInput>,
): RuleResult {
  if (!(directive.budgetEnvelope > 0)) {
    return { ok: false, error: "INVALID_BUDGET_ENVELOPE", detail: "The directive budget envelope must be a positive amount." };
  }
  if (!allocations.length) {
    return { ok: false, error: "ALLOCATIONS_REQUIRED", detail: "A directive needs at least one category allocation." };
  }
  const seen = new Set<string>();
  let total = 0;
  for (const allocation of allocations) {
    if (!allocation.category.trim()) {
      return { ok: false, error: "INVALID_CATEGORY", detail: "Every allocation needs a category." };
    }
    if (seen.has(allocation.category)) {
      return { ok: false, error: "DUPLICATE_CATEGORY", detail: `Category ${allocation.category} is allocated twice.` };
    }
    seen.add(allocation.category);
    if (!(allocation.budget >= 0)) {
      return { ok: false, error: "INVALID_ALLOCATION_BUDGET", detail: `Allocation ${allocation.category} has a negative budget.` };
    }
    total += allocation.budget;
  }
  const tolerance = Math.max(0, directive.tolerancePct ?? 0);
  const ceiling = directive.budgetEnvelope * (1 + tolerance / 100);
  if (total > ceiling + 0.0001) {
    return {
      ok: false,
      error: "ALLOCATIONS_EXCEED_DIRECTIVE",
      detail: `Allocated ${total.toFixed(2)} exceeds the directive envelope ${directive.budgetEnvelope.toFixed(2)} (tolerance ${tolerance}%).`,
    };
  }
  return { ok: true };
}

export type ScheduleLineInput = {
  quantity: number;
  unitPrice: number;
};

export function validateScheduleAgainstAllocation(
  allocation: { category: string; budget: number; tolerancePct?: number | null },
  lines: ReadonlyArray<ScheduleLineInput>,
): RuleResult {
  if (!lines.length) {
    return { ok: false, error: "LINES_REQUIRED", detail: "A schedule needs at least one line." };
  }
  let total = 0;
  for (const line of lines) {
    if (!(line.quantity > 0)) {
      return { ok: false, error: "INVALID_QUANTITY", detail: "Every schedule line needs a positive quantity." };
    }
    if (!(line.unitPrice >= 0)) {
      return { ok: false, error: "INVALID_UNIT_PRICE", detail: "Every schedule line needs a non-negative unit price." };
    }
    total += line.quantity * line.unitPrice;
  }
  const tolerance = Math.max(0, allocation.tolerancePct ?? 0);
  const ceiling = allocation.budget * (1 + tolerance / 100);
  if (total > ceiling + 0.0001) {
    return {
      ok: false,
      error: "SCHEDULE_EXCEEDS_ALLOCATION",
      detail: `Schedule total ${total.toFixed(2)} exceeds the ${allocation.category} allocation ${allocation.budget.toFixed(2)} (tolerance ${tolerance}%).`,
    };
  }
  return { ok: true };
}

export type ApprovalGateInput = {
  artefactType: PlanningArtefactType | string;
  authority: PlanningAuthorityName;
  latestVerdict: PlanningVerdict | string | null;
  actorId: string;
  createdById: string;
};

/** Four-eyes + verified-verdict rule. The creator can never approve their own artefact. */
export function checkApprovalGate(input: ApprovalGateInput): RuleResult {
  const allowed = AUTHORITIES_FOR_ARTEFACT[String(input.artefactType)] ?? [];
  if (!allowed.includes(input.authority)) {
    return {
      ok: false,
      error: "AUTHORITY_NOT_VALID_FOR_ARTEFACT",
      detail: `${input.authority} may not decide a ${input.artefactType}.`,
    };
  }
  if (input.latestVerdict !== "VERIFIED") {
    return {
      ok: false,
      error: "VERDICT_REQUIRED",
      detail: "Finance or hotel approval requires the latest independent verdict to be VERIFIED.",
    };
  }
  if (input.actorId === input.createdById) {
    return {
      ok: false,
      error: "FOUR_EYES_REQUIRED",
      detail: "The actor who created the artefact cannot also approve it.",
    };
  }
  return { ok: true };
}
