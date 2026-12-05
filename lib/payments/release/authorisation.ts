/**
 * Who may release, and up to what amount.
 *
 * Two separate powers, held by two different people:
 *   - approval: someone with approval authority signs off on this invoice and amount
 *   - release: someone with release authority instructs the funder
 * The same user id can never hold both for one release, and no process identity
 * may approve. The platform never holds or moves the money; this governs who
 * may instruct the funder to pay the supplier.
 */

export type ReleaseActor = { userId: string; role: string; tenantId: string };

export type ReleaseApproval = {
  userId: string;
  role: string;
  amount: number;
  currency: string;
  at: Date;
  invoiceId: string;
};

/** null = no per-release cap for that role. 0 = may not release. */
export const RELEASE_ROLE_LIMITS: Record<string, number | null> = {
  FINANCE_ANALYST: 0,
  FINANCE_MANAGER: 250_000,
  FINANCE_DIRECTOR: 1_000_000,
  ADMIN: 1_000_000,
  OWNER: null,
};

export const APPROVAL_ROLES = ["FINANCE_MANAGER", "FINANCE_DIRECTOR", "ADMIN", "OWNER"];

/** An approval older than this no longer authorises a release. */
export const APPROVAL_MAX_AGE_MS = 72 * 60 * 60 * 1000;

export type AuthorisationInput = {
  actor: ReleaseActor;
  approval: ReleaseApproval | null;
  amount: number;
  currency: string;
  invoiceId: string;
  deliveryConfirmedAt: Date | null;
  now: Date;
};

export type AuthorisationResult =
  | { ok: true; releaseLimit: number | null }
  | { ok: false; code: string; message: string };

export function authoriseRelease(input: AuthorisationInput): AuthorisationResult {
  const { actor, approval, amount, currency, invoiceId, deliveryConfirmedAt, now } = input;

  if (!Object.prototype.hasOwnProperty.call(RELEASE_ROLE_LIMITS, actor.role)) {
    return { ok: false, code: "RELEASE_ROLE_REQUIRED", message: `role ${actor.role} may not release funds` };
  }
  const limit = RELEASE_ROLE_LIMITS[actor.role];
  if (limit === 0) {
    return { ok: false, code: "RELEASE_ROLE_REQUIRED", message: `role ${actor.role} may not release funds` };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, code: "AMOUNT_INVALID", message: "release amount must be positive" };
  }
  if (currency !== "EGP") {
    return { ok: false, code: "CURRENCY_UNSUPPORTED", message: `currency ${currency} is not enabled for release` };
  }
  if (limit !== null && amount > limit) {
    return {
      ok: false,
      code: "AMOUNT_ABOVE_ROLE_LIMIT",
      message: `amount ${amount} exceeds the ${actor.role} release limit ${limit}`,
    };
  }
  if (!deliveryConfirmedAt) {
    return { ok: false, code: "DELIVERY_NOT_CONFIRMED", message: "invoice has no confirmed delivery" };
  }
  if (!approval) {
    return { ok: false, code: "APPROVAL_REQUIRED", message: "no approval recorded for this release" };
  }
  if (!APPROVAL_ROLES.includes(approval.role)) {
    return { ok: false, code: "APPROVAL_ROLE_INVALID", message: `role ${approval.role} may not approve a release` };
  }
  if (approval.userId === actor.userId) {
    return { ok: false, code: "SEPARATION_OF_DUTIES", message: "the approver and the releaser must be different people" };
  }
  if (approval.invoiceId !== invoiceId) {
    return { ok: false, code: "APPROVAL_INVOICE_MISMATCH", message: "approval does not cover this invoice" };
  }
  if (approval.currency !== currency || Math.abs(approval.amount - amount) > 0.005) {
    return { ok: false, code: "APPROVAL_AMOUNT_MISMATCH", message: "approval does not cover this amount" };
  }
  if (now.getTime() - approval.at.getTime() > APPROVAL_MAX_AGE_MS) {
    return { ok: false, code: "APPROVAL_EXPIRED", message: "approval is older than the allowed window" };
  }
  if (approval.at.getTime() - now.getTime() > 5 * 60 * 1000) {
    return { ok: false, code: "APPROVAL_TIME_INVALID", message: "approval timestamp is in the future" };
  }
  return { ok: true, releaseLimit: limit };
}
