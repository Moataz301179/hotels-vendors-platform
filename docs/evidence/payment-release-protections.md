# Payment release protections

Branch `feat/payment-release-protections-20261205`, based on `origin/main` (`d6ba8efb`).
Nothing here is deployed. The schema migration has not been applied anywhere.

## What the release path does now, in order

1. **Authorise.** Role allow-list with a per-release cap, an approval by a different
   person, a delivery-confirmed order and a verified tax invoice.
   `lib/payments/release/authorisation.ts`
2. **Freeze identity.** One idempotency key per release, derived from
   (tenant, funder, invoice) so a crashed process rebuilds the same key instead of
   minting a second instruction. The exact payload is hashed and snapshotted.
   `lib/payments/release/keys.ts`, `service.ts`
3. **Write ahead.** The INTENT row is committed before any outbound call, then
   claimed with a compare-and-set move to SUBMITTING. `service.ts`
4. **Send.** The funder receives the frozen key. `lib/payments/release/funder-oliv.ts`
5. **Record.** SUBMITTED / CONFIRMED / UNKNOWN_OUTCOME / FAILED, each with an
   attempt row and a hash-chained event. `service.ts`
6. **Resume.** A release in UNKNOWN_OUTCOME or SUBMITTING asks the funder first and
   adopts what it finds; only if the funder holds nothing does it re-send, with the
   same key. `lib/payments/release/resume.ts`
7. **Reconcile.** HV records against the funder statement.
   `lib/payments/release/reconcile.ts`

Endpoints: `POST /api/v2/payments/releases` (release), `POST /api/v2/payments/releases/{id}/resume`,
`POST /api/v2/payments/releases/reconcile`, `POST /api/webhooks/funders/oliv` (callback).

## Failure modes and their remedies

The canonical table is `lib/payments/release/failure-modes.ts` (code, not prose, so it
cannot drift from the path). Summary:

| Mode | Detection | Automatic action | What a human sees |
| --- | --- | --- | --- |
| Double release | Derived key is unique per (tenant, funder, invoice); second insert raises DuplicateKeyError; reconciliation flags two live records for one invoice | Second request returns the existing release and never calls the funder; both records flagged DOUBLE_RELEASE, which no automatic step clears | 409 DUPLICATE_RELEASE with the existing id; DOUBLE_RELEASE line in the reconciliation report |
| Lost release | Write-ahead INTENT exists for every request; a row stuck past nextAttemptAt | Resume queries the funder first, re-sends with the same key only when the funder holds nothing | Release in INTENT/SUBMITTING with attemptCount and lastError; resume returns RESENT or ADOPTED_FUNDER_STATE |
| Recorded but not executed | Release in SUBMITTED/UNKNOWN_OUTCOME with no statement row | anomaly=RECORDED_NOT_EXECUTED, nextAttemptAt +15 min, nothing marked paid | HV_ONLY line with release id and last known funder status |
| Executed but not recorded | Statement row with no HV release | Adopted record at the statement amount, anomaly=EXECUTED_NOT_RECORDED, status CONFIRMED | FUNDER_ONLY line naming instruction id, amount and adopted release id |
| Partial confirmation | Statement amount/currency differs by more than 0.005, or an unknown funder status | No state change beyond anomaly=AMOUNT_MISMATCH; no retry | AMOUNT_MISMATCH line with recorded versus statement amount |
| Replayed or forged callback | Signature, 5 minute clock-skew window, unique (funder, eventId) | Refused before release state changes; duplicates acknowledged once | Guard reason SIGNATURE_INVALID / TIMESTAMP_OUTSIDE_WINDOW / ALREADY_PROCESSED |
| Unauthorised or over-limit release | Role cap, approval by another person, delivery and tax-invoice checks | Rejected before the write-ahead row exists | 403 with the specific code |
| Tampered record | Record hash over immutable fields; event hash chained to the previous event | Verification reports the first broken sequence; never auto-repaired | brokenAtSeq with HASH_MISMATCH / PREV_HASH_MISMATCH / SEQUENCE_GAP |
| Endpoint abuse or retry storm | Per-user and per-tenant counters | 429 before any row is written | reason USER_LIMIT / TENANT_LIMIT with Retry-After |

## Protections beyond the five, and why each applies to a platform that never holds the money

- **Authorisation on who may release and for how much.** Roles map to caps
  (analyst 0, manager 250,000, director 1,000,000, owner uncapped). A release is
  refused before any record exists.
- **Separation between the person who approves and the process that releases.**
  The approver is read from the order approval record; the same user id can never
  approve and release the same invoice, and an approval older than 72 hours no
  longer authorises anything.
- **Delivery evidence that cannot be faked by the plan.** The release requires an
  ACCEPTED goods receipt note. A partially accepted note blocks the full invoice.
- **Tamper-evident records.** Each release carries a hash over its immutable
  fields; each state change appends an event hashed with the previous event's
  hash, so editing or removing a row is detectable at a known position.
- **Replay protection.** Callbacks are accepted only inside a 5 minute window and
  only once per (funder, eventId); the raw body hash is the fallback event id.
- **Rate limits.** Per-user and per-tenant, so one session cannot drain a release
  queue and a tenant cannot flood the funder with retries.
- **No money held, so no ledger of our own to trust.** HV records only what it
  instructed and what the funder reported; reconciliation treats the funder's
  statement as authoritative and escalates every disagreement instead of netting
  it away.

## The release path flag

`lib/payments/release/flag.ts` gates the whole outbound path. `releasePathEnabled()`
reads `HV_RELEASE_PATH_ENABLED` and is **off by default in every environment**; the
test environment is the one exception, so the machinery can be exercised.

What it gates, both returning 501 with `RELEASE_PATH_DISABLED` and a plain
explanation in the body rather than pretending to work:
- `POST /api/v2/payments/releases` - no release is instructed to the funder.
- `POST /api/webhooks/funders/oliv` - no callback is read, verified or applied.

It stays off until the instruction lookup path, the signature header name, the
event id field and the timestamp field are confirmed against Oliv's own
documentation. A wrong header name must not be able to look like a verified
callback, and the 501 makes that impossible rather than unlikely.

## What is not done, and what is assumed

- The migration `prisma/migrations/20261205050000_payment_release_protections` is
  additive and idempotent but **has not been applied to any database**. It needs a
  fresh backup and the reviewer before it runs.
- `findInstructionByInvoice` in `lib/payments/oliv/index.ts` assumes Oliv exposes
  instruction lookup by invoice id and echoes the idempotency key. Unconfirmed
  against Oliv's documentation, and therefore behind the release path flag below.
- The callback route assumes the signature header `x-oliv-signature`, an
  `event_id` field and a `timestamp` field. Unconfirmed, and therefore behind the
  flag. Nothing verifies a signature while the flag is off.
- The approval amount is taken from the invoice total: `OrderApproval` records who
  approved an order, not an amount, so amount coverage is derived rather than
  recorded. A dedicated release-approval record with its own amount would be
  stronger.
- No scheduler runs resume or reconciliation yet; both are on demand.
- The rate limiter is in-memory per instance until its backing is pointed at Redis.
- No UI. Finance actions are API-only for now.

## Evidence

`tests/p0/payment-release-protections.spec.ts` - 18 tests against an in-memory store
and a fake funder: write-ahead ordering, single key, duplicate handling, key reuse
refusal, unknown outcome then adopt, resume re-send with the same key, closed
rejection, separation of duties, role cap, missing approval, missing delivery, stale
approval, all five reconciliation classifications, double-release detection, chain
verification and tamper detection, replay and skew refusal, rate limits, and the
named failure modes being present in the remedy table.

Full `tests/p0` suite: 989 tests pass. `tsc --noEmit` reports one error, and it is
pre-existing on `origin/main` (`_simulateLatency` in `lib/payments/oliv/index.ts`).
