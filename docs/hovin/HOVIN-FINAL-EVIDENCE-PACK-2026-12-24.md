# HOVIN — Final Evidence Pack — 2026-12-24

**Repository:** `/Users/Moatazi/hotels-vendors-new`
**Branch:** `hovin/recovery-audit-20261222`
**HEAD:** `2dff75eec87c3446d90403d55ef0735327c9fe61` (no commit, no push)
**Working tree:** preserved; 47 modified tracked files + 25 untracked paths at the time of writing.
**Authorities honoured:** no production deploy, no EAS identity change, no Clerk dashboard change, no production credential/data/migration application, no mobile quote-acceptance enablement.

---

## 1. Executive completion assessment

HOVIN is **conditionally implemented, not release-ready**. The mobile application, its server contracts, and the local verification harness now cover the procurement lifecycle up to the boundaries that the repository itself defines. Two new backend safeguards were added this phase (notification deep-link targets and quote-acceptance retry/idempotency reconciliation), plus a session-expiry correction and accessibility fixes.

The decisive gap is **environmental, not code**: there is still no non-production Clerk instance, staging backend, tenant/role fixture set, or evidence-storage configuration, so **no authenticated end-to-end journey could be executed**. Those journeys are classified BLOCKED below, never PASS.

**Release recommendation: NOT READY** — see §13.

---

## 2. Original requirements vs final implementation

| # | Lifecycle stage | Implemented (mobile + server) | Verified locally | Authenticated/staging |
|---|---|---|---|---|
| 1 | Registration / auth / onboarding | Clerk `AuthView`, launch gate, 8 s auth-stall recovery, 401 → sign-out | Signed-out Clerk surface on simulator | **BLOCKED** (no test instance) |
| 2 | Membership / roles / permissions | Server plan + `home.plan.capabilities`, role tabs, server capability gates | Source + journey-contract tests | **BLOCKED** |
| 3 | Product discovery / verified catalog | `/catalog`, anonymous cards, buyer-safe images, evidence-gated server list | Simulator fixtures | **BLOCKED** |
| 4 | RFQs | `/cart`, `/catalog`, `/rfqs`, idempotent `POST /api/v2/rfq` with stable keys | Unit tests for key stability | **BLOCKED** |
| 5 | Quotations / comparison | `/requests`, `/respond/[rfqId]`, `/quotes` with full facts and honest totals | Simulator + unit tests | **BLOCKED** |
| 6 | Quote acceptance | Server endpoint hardened (idempotency key validation, retry reconciliation, typed guards); **mobile intentionally disabled** | 7 new p0 tests | **BLOCKED / DISABLED** |
| 7 | Purchase orders / approvals | Server order + approval-policy snapshot; phone order views read-only | Root suite (existing) | **BLOCKED** |
| 8 | Order status / delivery | `/orders`, `/order/[id]`, checkpoints, delivery code | Simulator fixtures | **BLOCKED** |
| 9 | Receiving / GRN / variance | `/receive/[orderId]` GPS+photo gate, idempotent outbox, offline retry | Unit tests (outbox dedupe/tenant isolation) | **BLOCKED** (no staging storage/API) |
| 10 | Invoice validation / reconciliation | Server read-only `invoice-status` exists; **no mobile screen** — phone intentionally withholds invoice amounts for receiver roles | Source only | **BLOCKED (product boundary + no finance role on phone)** |
| 11 | External funding decisions | `/funding-task` onboarding handoff only; order-level decision has no mobile API | Source only | **BLOCKED (external provider)** |
| 12 | Settlement / audit visibility | No settlement screen; invoice-status exposes bounded audit trail but no mobile consumer | Source only | **BLOCKED (no endpoint for phone scope)** |
| 13 | Notifications / exceptions | **New:** persisted `targetType`/`targetId`, API selection, workspace-aware deep links, read-state | 10 new tests + helper tests | **BLOCKED (migration not applied to any DB)** |

---

## 3. Files and modules changed in this phase

### Backend / database
| File | Change |
|---|---|
| `prisma/schema.prisma` | `Notification.targetType`, `Notification.targetId` (nullable) |
| `prisma/migrations/20261224120000_notification_targets/migration.sql` | Additive `ALTER TABLE … ADD COLUMN IF NOT EXISTS`; **not applied** |
| `lib/notifications/service.ts` | Persist entity target; select target columns in the alert list |
| `app/api/v2/quotes/accept/route.ts` | Optional validated idempotency key; retry reconciliation for already-accepted quotes; guarded cost/window/exception rules; typed response with `idempotent`; 409 fallback |
| `lib/procurement/quote-acceptance.ts` (new) | Pure guards, order marker, outcome helper |

### Mobile
| File | Change |
|---|---|
| `mobile/src/api/hovin.ts` | `PhoneNotification.targetType/targetId` |
| `mobile/src/navigation/notificationLinks.ts` (new) + spec | Order/RFQ deep-link mapping by workspace; no guessing |
| `mobile/app/(phone)/alerts.tsx` | Opens target and marks read |
| `mobile/src/screens/surfaces.tsx` | Alerts `onOpen`; accessibility roles/labels on action, task, assistant and catalog cards |
| `mobile/src/session/usePhone.tsx` | 401 session expiry → sign out and return to sign-in |
| `mobile/src/api/quote-acceptance-disabled.spec.ts` (new) | Fails if a binding acceptance call ever appears on the phone |

### Tests added
| File | Coverage |
|---|---|
| `tests/p0/quote-acceptance-guards.spec.ts` | Cost completeness, sealed window, early exception, idempotency key, retry returns existing order without creating another, malformed key 400, incomplete costs 409 |
| `tests/p0/notification-targets.spec.ts` | Target persistence, legacy rows null-safe, list selects target columns |
| `mobile/src/navigation/notificationLinks.spec.ts` | Workspace-aware mapping; missing/unknown targets return null |
| `mobile/src/api/quote-acceptance-disabled.spec.ts` | Commercial guard on the client |

### Documentation
`HOVIN-EAS-IDENTITY-INVESTIGATION.md`, `HOVIN-STAGING-E2E-PLAN.md`, `HOVIN-QUOTE-ACCEPTANCE-ANALYSIS.md`, `HOVIN-JOURNEY-EVIDENCE-2026-12-24.md`, `HOVIN-HANDOFF-2026-12-24.md`, this pack; audit/navigation/journey docs updated.

---

## 4. Backend, database and integration completion

- **Notifications**: target is now durable. `notify()` writes the entity target; the mobile API returns it. Migration is additive and nullable, so old rows are valid. **Operational order matters:** the migration must be applied before this code is deployed, otherwise the notification query fails.
- **Quote acceptance safeguards** (server, mobile still disabled):
  - Optional `idempotencyKey` validated against `^[A-Za-z0-9][A-Za-z0-9._:-]{15,191}$`.
  - Already-accepted quotes return the **same order** (`idempotent: true`) instead of `ALREADY_CONVERTED`/500, including a lost-response retry.
  - Concurrent claim still uses `updateMany` on RFQ status; a losing request reconciles to the existing order or 409.
  - Cost guard requires product, delivery, tax and a bounded total; sealed-window and single-supplier exception rules are pure-tested.
  - Response remains the buyer-safe DTO (supplier identity and fee fields stripped).
- **Funding**: untouched; remains external orchestration + onboarding handoff. No internal credit engine, lender decision, payout or settlement was invented.
- **Concurrency**: quote submission and acceptance rely on conditional `updateMany`; mobile RFQ/count retries reuse stable keys. DB-level concurrency tests require the integration database and were not run.

---

## 5. Role-by-role and journey acceptance

| Role | Implemented surface | Result |
|---|---|---|
| Hotel buyer (receiving roles) | Receipts, draft cart, inspection, variances, AP handoff, RFQs, quotes, orders, receiving, delivery code, alerts, funding onboarding | Implemented; **staging blocked** |
| Supplier | RFQs inbox, quote draft/submit, order tracking, stock update, alerts | Implemented; **staging blocked** |
| Carrier | Shipments, checkpoint rail, delivery code only (accept/decline stays on portal) | Implemented; **staging blocked** |
| Funder | No phone workspace by design | **Not exposed** (correct boundary) |
| Admin / finance | Phone redirects to desk | **Not exposed** by design |
| Funder/settlement journeys | No governed mobile API | **Not implemented / blocked** |

Journey A (launch + signed-out Clerk) and journey C (quotes rendering and honesty) are the only journeys with live simulator evidence. B, D, E, F, G, H remain blocked at authentication/staging.

---

## 6. Security and internal-control results

| Control | Result |
|---|---|
| Tenant isolation (code + tests) | Mobile queries are tenant-scoped server-side; outbox tests prove tenant isolation and cross-tenant GRN refusal. **Runtime cross-tenant test blocked.** |
| Server RBAC | Mobile endpoints gate on plan capabilities; order/quote/GRN routes use `requirePermission`. P0 tests cover supplier visibility, permission denial, catalog gating. |
| Financial access | `requireFinancialAccess` enforced before quote acceptance; denial test passes. |
| Approval bypass | Order acceptance still produces `PENDING_APPROVAL` with policy snapshot; no phone approval path exists. |
| Duplicate RFQ / quote / count | Stable keys added for RFQ and counts; quote duplicates blocked by conditional `respondedAt` claim (409). |
| Concurrent acceptance | `ALREADY_CONVERTED` reconciliation tested (no second order). |
| Invalid/stale transitions | Expiry, sealed window, converted RFQ, non-submitted quote guards tested. |
| Evidence access | GRN requires GPS + photo; upload and GRN routes are tenant-scoped (source). Storage ACL not runtime-tested. |
| Sensitive exposure | Buyer DTOs strip supplier identity/fee fields; p0 tests assert no supplier identity pre-invoice. |
| Credential leakage | No secrets in code or tests; tokens read from Clerk/`expo-secure-store`. |
| Rate limiting | **Implemented after this pack (see `HOVIN-RELEASE-CANDIDATE-2026-12-24.md`):** every `/api/v2/mobile/*` handler calls `mobileRateLimit` before auth/DB work (read tier `api`, delivery-code POST tier `financial`), covered by `tests/p0/mobile-rate-limit.spec.ts`. |
| Notification ownership | Recipient resolved inside tenant; mark-read scoped by tenant+user; target deep link tested. |
| Audit completeness | Acceptance writes audit + ledger events; quote submission writes audit + ledger; audit projection read-only. |

**Residual security gaps:** storage ACL runtime proof, Redis-backed webhook replay runtime proof, and authenticated staging verification remain unverified. (Mobile rate limiting is now implemented and tested; the DB integration/concurrency suite passed on a disposable local PostgreSQL — see `HOVIN-RELEASE-CANDIDATE-2026-12-24.md`.)

---

## 7. Automated test inventory and actual results

| Suite | Command | Result |
|---|---|---|
| Root platform + P0 + new guards | `npm test` | **PASS — 250 files / 1284 tests** (after rate-limiting guard + tests) |
| Mobile unit + journey + guards | `cd mobile && npx vitest run` | **PASS — 13 files / 57 tests** |
| Root TypeScript | `npx tsc --noEmit -p tsconfig.json` | **PASS** |
| Mobile TypeScript | `cd mobile && npx tsc --noEmit` | **PASS** |
| Mobile release readiness | `node scripts/release-readiness.mjs` | **PASS** with 5 environment warnings (`EXPO_TOKEN`, Clerk key, API origin, iOS/Android URLs unset in this shell) |
| Mobile source validator | `npm run test:mobile-source` | **PASS (exit 0)** — source-of-truth record reconciled to `hotelsvendorsmobileapp` / `9a64cbe1…`; validator now checks slug, owner and projectId |
| Production web build | `SESSION_SECRET=<ephemeral> npm run build` | **PASS** — Next build completed; palette guard PASS (1980 rules, 22 CSS files); no secret written to disk |
| iOS Release simulator build | `npx expo run:ios --configuration Release` | **PASS** — installed and launched |
| DB integration / concurrency | `HV_RUN_DB_INTEGRATION=1 npm run test:integration` | **NOT RUN** — requires an approved non-production database |

Skipped/blocked suites are not counted as passes.

---

## 8. Build and staging verification

- Local iOS Release build produced and launched on `iPhone 17 Pro` (`4CBD0195-D1A9-4975-8AA0-68522E086168`); screenshots in `docs/hovin/evidence-2026-12-24/`.
- Next.js production build succeeds with an ephemeral `SESSION_SECRET` supplied only to the process.
- **No staging deployment exists**: no non-production Clerk keys, no staging API origin, no staging DB branch, no evidence bucket. `HOVIN-STAGING-E2E-PLAN.md` lists the exact prerequisites and the 10 test areas.

---

## 9. Screenshots / evidence

| File | Evidence |
|---|---|
| `journey-A-02-splash-empty-statement.png` | Launch mark with no authored statement |
| `journey-A-03-clerk-signed-out.png` | Clerk signed-out gate |
| `journey-C-02-quotes.png` | Quote facts + honest `Total not available` |
| `before-A-*` / `after-A-chrome-button.png` | Contrast correction |
| `before-B-*` / `after-B-hotel-tab-label.png` | Tab label correction |
| `review-hotel-home.png`, `review-work.png`, `review-catalog.png`, `review-alerts-after.png`, `review-receive.png`, `review-tracking.png`, `review-carrier-code.png`, `review-tabs.png`, `review-offline/error/empty.png`, role homes | State and role surfaces |
| `review-arabic-home-deferred.png` | Earlier RTL seam screenshot (showed `PO-1042` clip). **Fixed later 2026-12-24:** `review-arabic-home-fixed.png` shows full `PO-1042`; Arabic language remains deferred, the clipping defect is resolved |

No authenticated journey screenshot exists, because no authenticated session was available. That absence is the honest evidence gap.

---

## 10. External dependencies and owner decisions (single register)

| # | Decision / dependency | Consequence |
|---|---|---|
| D1 | Approve canonical EAS identity `9a64cbe1…` and authorize correction of `docs/recovery/mobile-source-of-truth.json` + validator | Unblocks `test:mobile-source`; any store submission |
| D2 | Verify ASC app `6835421009` ↔ current EAS project | TestFlight/store submission |
| D3 | Provide non-production Clerk instance + test users | All authenticated E2E |
| D4 | Provide staging deployment + database branch + evidence storage | Journeys B–G, RBAC, GRN |
| D5 | Apply the notification-target migration to the target database before deploying this code | Alerts would otherwise fail |
| D6 | Approve mobile rate limiting on `/api/v2/mobile/*` | Abuse resistance |
| D7 | Invoice validation: govern a workflow (approver, thresholds, audit) or keep read-only desk-only | Stage 10 |
| D8 | Funder decision / settlement APIs and provider sandbox credentials | Stages 11–12 |
| D9 | Decide whether mobile quote acceptance is ever enabled; if yes, authorize the confirmation UX and server idempotency rollout | Stage 6 commercial boundary |
| D10 | Decide status of predecessor project `ec9544d2…` and historical ASC lineage | Governance clean-up |

---

## 11. Known limitations and residual risks

1. No authenticated execution: signed-in skip-to-home, RBAC denial, tenant isolation, GRN upload/flush, and notification tap-through are unproven.
2. Notification migration is written but unapplied; deploying code before migration regresses alerts.
3. Quote acceptance idempotency is **quote-level reconciliation**, not a generic key store; a second acceptance of the same quote returns the existing order, but cross-quote replay is not deduped beyond the RFQ claim.
4. Mobile has no rate limiting.
5. Invoice, funder-decision and settlement stages remain outside the phone by product design; they are not finished workflows.
6. Arabic/RTL is deferred by decision; the seam renders but the RTL card clips a long order number.
7. Integration/concurrency/DB tests were not run.
8. Reviewer artifacts (headerless `/review` status-bar overlap) are not production defects; re-check on authenticated builds.

---

## 12. Exact repository status

- Path: `/Users/Moatazi/hotels-vendors-new`
- Branch: `hovin/recovery-audit-20261222`
- HEAD: `2dff75eec87c3446d90403d55ef0735327c9fe61`
- No commit, no push, no branch switch, no worktree change, no EAS build, no store submission.
- Uncommitted work preserved (recovery snapshots from earlier phases remain in the session temp directory).

---

## 13. Release recommendation

**NOT READY for production or store submission.**

Conditions to move to **conditionally ready**:
1. D1/D2 resolved and the source-of-truth validator green.
2. D3/D4 available and the staging E2E plan executed with evidence.
3. D5 migration applied in the correct order and alerts verified.
4. Journeys B, D, E, F, G pass authenticated acceptance.
5. D7–D9 decided for stages 10–12 and quote acceptance.

The local engineering scope authorized for this phase is implemented and locally verified; the remaining gap is access, governance and commercial authorization, not missing mobile screens.
