/**
 * The failure modes on the release path, and what happens for each.
 *
 * This table is code, not prose, so the documented remedies cannot drift from
 * what the path actually does. docs/evidence/payment-release-protections.md
 * renders it.
 */

export type FailureMode = {
  mode: string;
  detection: string;
  automaticAction: string;
  humanSees: string;
  implementedIn: string;
};

export const RELEASE_FAILURE_MODES: FailureMode[] = [
  {
    mode: "Double release (two instructions for one invoice)",
    detection:
      "Derived idempotency key is unique per (tenant, funder, invoice); a second insert raises DuplicateKeyError. Reconciliation also flags two live records for one invoice as DOUBLE_RELEASE.",
    automaticAction:
      "The second request returns the existing release as a duplicate and never calls the funder. Reconciliation marks both records anomaly=DOUBLE_RELEASE and stops treating either as settled.",
    humanSees:
      "409 with code DUPLICATE_RELEASE and the existing release id; a DOUBLE_RELEASE line in the reconciliation report for finance to resolve with the funder.",
    implementedIn: "lib/payments/release/service.ts, lib/payments/release/reconcile.ts",
  },
  {
    mode: "Lost release (HV believes it never asked, funder never paid)",
    detection:
      "The write-ahead INTENT row exists for every request, committed before the outbound call. A row stuck in INTENT or SUBMITTING past its nextAttemptAt is a lost release.",
    automaticAction:
      "Resume queries the funder by invoice and idempotency key first; when the funder holds nothing, the frozen payload is re-sent with the same key.",
    humanSees:
      "Release in INTENT or SUBMITTING with attemptCount and lastError shown; the resume action returns RESENT or ADOPTED_FUNDER_STATE.",
    implementedIn: "lib/payments/release/service.ts, lib/payments/release/resume.ts",
  },
  {
    mode: "Recorded but not executed",
    detection:
      "Reconciliation finds an HV release in SUBMITTED or UNKNOWN_OUTCOME with no matching row in the funder statement.",
    automaticAction:
      "Record is flagged anomaly=RECORDED_NOT_EXECUTED, nextAttemptAt is set 15 minutes out, and it is left for resume. Nothing is marked paid.",
    humanSees:
      "HV_ONLY line in the reconciliation report with the release id and its last known funder status.",
    implementedIn: "lib/payments/release/reconcile.ts",
  },
  {
    mode: "Executed but not recorded (funder paid, HV has no release)",
    detection: "Reconciliation finds a statement row with no matching HV release record.",
    automaticAction:
      "An adopted record is created at the statement amount with anomaly=EXECUTED_NOT_RECORDED, status CONFIRMED, and an event is appended.",
    humanSees:
      "FUNDER_ONLY line in the reconciliation report naming the instruction id, amount and the adopted release id.",
    implementedIn: "lib/payments/release/reconcile.ts",
  },
  {
    mode: "Partial confirmation (funder reports an amount or status HV did not ask for)",
    detection:
      "Statement amount or currency differs from the recorded release by more than 0.005, or the funder status is not one HV recognises.",
    automaticAction:
      "No automatic state change beyond anomaly=AMOUNT_MISMATCH; the record is not marked paid and no retry is issued.",
    humanSees:
      "AMOUNT_MISMATCH line showing recorded versus statement amount and currency, for finance to reconcile with the funder.",
    implementedIn: "lib/payments/release/reconcile.ts",
  },
  {
    mode: "Replayed or forged funder callback",
    detection:
      "Signature verification, a 5 minute clock-skew window, and a unique (funder, eventId) row in FunderEventLog.",
    automaticAction: "Refused before any release state changes; a duplicate is acknowledged without being applied twice.",
    humanSees: "Guard result with reason SIGNATURE_INVALID, TIMESTAMP_OUTSIDE_WINDOW or ALREADY_PROCESSED.",
    implementedIn: "lib/payments/release/webhook-guard.ts",
  },
  {
    mode: "Unauthorised or over-limit release",
    detection:
      "Role allow-list with a per-release amount cap, a recorded approval by a different person, and a delivery-confirmed invoice.",
    automaticAction: "Rejected before the write-ahead row exists; no funder contact.",
    humanSees:
      "403 with the specific code: RELEASE_ROLE_REQUIRED, AMOUNT_ABOVE_ROLE_LIMIT, APPROVAL_REQUIRED, SEPARATION_OF_DUTIES, APPROVAL_AMOUNT_MISMATCH, APPROVAL_EXPIRED, DELIVERY_NOT_CONFIRMED.",
    implementedIn: "lib/payments/release/authorisation.ts",
  },
  {
    mode: "Tampered release record",
    detection:
      "Every release carries a record hash over its immutable fields, and every state change appends an event hashed with the previous event's hash.",
    automaticAction:
      "Verification recomputes the chain and reports the first broken sequence number; a broken chain is not repaired automatically.",
    humanSees:
      "verifyEventChain/verifyReleaseRecordHash result with brokenAtSeq and reason HASH_MISMATCH, PREV_HASH_MISMATCH or SEQUENCE_GAP.",
    implementedIn: "lib/payments/release/canonical.ts, lib/payments/release/service.ts",
  },
  {
    mode: "Release endpoint abuse or retry storm",
    detection: "Per-user and per-tenant counters on the release endpoints.",
    automaticAction: "Refused with 429 and Retry-After before any write-ahead row is created.",
    humanSees: "429 with reason USER_LIMIT or TENANT_LIMIT and Retry-After seconds.",
    implementedIn: "lib/payments/release/rate-limit.ts",
  },
];

export const RELEASE_NAMED_MODES = [
  "double release",
  "lost release",
  "recorded but not executed",
  "executed but not recorded",
  "partial confirmation",
] as const;
