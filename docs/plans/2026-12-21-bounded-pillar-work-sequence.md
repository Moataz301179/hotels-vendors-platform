# Bounded pillar work sequence — read-only plan (owner-triggered only)

**Created:** 2026-12-21
**Baseline audit:** read-only, official workspace `/Users/Moatazi/hotels-vendors-new`, branch `codex/reconcile-origin-main-20261220`, HEAD `1f2623c2` (clean, matches `origin/main` at creation time).
**Scope:** records the useful, audit-verified work items from the five-pillar prompt in the right implementation order. **Nothing here is authorized work.** Each package executes only when the owner separately asks for that package.

## Operating rules

1. Packages run strictly in order unless the owner explicitly skips one with a recorded reason.
2. Only one package is active at a time.
3. Before starting a package: re-read `AGENTS.md`, `HANDOVER.md` top section, this file, and verify the current Git state. If the repo has diverged from the expected baseline, stop and report instead of proceeding.
4. Each package: implement, gate (`tsc`, targeted eslint, relevant vitest suites, `prisma validate`), run isolated-DB integration where schema changes exist, update this file with status, update `HANDOVER.md`, then stop for owner review before any push.
5. Never: production deploy, migration on production/Neon live database, force push, or visual colour change. No exceptions inside these packages.

## Status legend

- `PENDING` — not started.
- `ACTIVE` — owner triggered, in progress.
- `BLOCKED` — needs a listed owner/provider decision before work can continue.
- `DONE` — implemented, verified, and handed off (fill in commit SHA and evidence).
- `SKIPPED` — owner explicitly deferred with reason.

---

## Package 1 — Order state single-writer + credit reservation

**Priority: highest. Every funding, ERP, and automation feature depends on it.**
**Status: IMPLEMENTED AND VERIFIED ON SANDBOX — branch `codex/credit-lifecycle-sandbox-20261221`, tested code head `f8a38b38`; not pushed, merged or deployed. Production deploy remains gated on the schema/migration and browser checks; live funder sync remains credential-gated.**

**Goal:** one authoritative order lifecycle, with funder credit enforced at award time instead of only at funding referral.

**Owner domain correction (2026-12-21, recorded):** the funder's pre-approved credit line **IS the payment guarantee**. They are not two gates. When a funder has an ACTIVE facility with available credit and the supplier submits against approved invoices (or the funder completes real collection checks), that available credit is the payment guarantee itself — payable on delivery. Consequences for P1:
1. `paymentGuaranteed` on Order is an evidence *projection* of funder-credit availability + ACTIVE facility — not an independently-set flag.
2. The order-state gate runs **one** check: funder facility ACTIVE + credit available ≥ PO subtotal. That single check is the guarantee gate and the credit hard stop.
3. Reconciliation releases credit on payment settle/credit note — the *guarantee* automatically weakens as available credit drops. No second flag to keep in sync.
4. The `OrderFunderAssignment.accept` path (funder's own acceptance) stamps the evidence; it does not create a parallel guarantee.

**Owner sequencing directive (2026-12-21): funder onboarding + credit line provision comes FIRST, at registration.** The user should not reach a PO without an existing funder credit line. Flow: registration → immediate funder onboarding + KYC (FunderReadinessCheck → funder facility, via handoff or API when available) → credit line provisioned with its allowed amount → purchases draw against it. This moves credit provisioning **from an order-time check to an onboarding stage**. P1 re-scoped accordingly:
- Onboarding must complete funder readiness + facility provisioning as a required step (not a later "readiness wizard" that can be skipped).
- `CreditLine`/`CreditFacility` must be created during/just after onboarding for HOTEL actors; SUPPLIER actors get funder handoff for their working capital (existing referral-only model).
- The order-time credit check remains as a hard stop, but by then a missing credit line is an **onboarding defect**, not a normal state.
- When live funder API is unavailable, the facility is "PENDING_ONBOARDING" and blocks commercial actions with a specific onboarding error, never a silent fallback to infinite credit.

**Owner sync directive (2026-12-21): funder account sync is a must, not an optimisation.** HV cashflow signals (wallet page, cashflow alerts, credit-line availability, autopilot alerts) can only be as true as HV's view of the funder facility. A user holding accounts on BOTH HV and the funder creates a drift problem HV cannot detect locally: funder-side payments, charges, suspensions or limit changes happen outside HV's transactions. Existing groundwork found: `lib/fintech/oliv-status-sync.ts` maps facility events (`credit_facility.approved/updated/suspended`, payout statuses) → status; `lib/payments/oliv/index.ts` already has webhook handlers + `OLIV_WEBHOOK_SECRET` fail-closed mocking; `app/api/v2/funders/route.ts` honestly reports `creditLine: EXTERNAL_FUNDER_PULL_REQUIRED` instead of inventing a balance. **The sync contract (P2/P3 slice, gated on funder API/webhook credentials):** the funder facility event stream (webhook first, pull fallback) writes facility limit/used/status changes into HV's CreditLine/facility rows with a `lastSyncedAt` + sync-source evidence; a scheduled reconciliation job compares HV's ledger-derived balance against the funder-pulled balance and raises drift alerts (beyond tolerance) instead of silently overwriting; cashflow surfaces carry a data-freshness stamp (e.g. "facility balance as of …, source: funder API") so hotels see truth age; no cashflow signal is emitted from stale data beyond a configurable staleness bound. Without this sync, cashflow optimisation is arithmetic on assumptions — and your point stands: the sync is what makes both accounts one system of record.

**Fix pass — audit findings (2026-12-21, sandbox branch `codex/credit-lifecycle-sandbox-20261221`, owner-directed fix pass, no deploy):**

- W1/W3: the order-transition gate (credit reservation via `reserveCredit`) now runs INSIDE the caller's `prisma.$transaction` in `app/api/v2/orders/route.ts` — the reservation write and the `Order.status` write commit atomically. Release-on-reject is in that same transaction, and its idempotency is the conditional status write itself: one OrderId transition can fire at most one credit release.
- W2: verified `lib/accounting/credit-line.ts` `reserveCredit` uses the raw conditional `UPDATE ... WHERE "used" + amount <= "limit"` (`$executeRaw`), `CREDIT_LINE_EXCEEDED` on 0 rows. (Owner-recorded fix already in the working tree; verified, not duplicated.)
- W4: dead `releaseCredit` export deleted from `lib/accounting/credit-line.ts` (option b); the release path is the route-level, audited inline transaction.
- W5: service header + gate comments now state APPROVED-only reservation.
- W6: `CREDIT_LINE_INACTIVE` throw surface pinned by a p0 assertion in `tests/p0/order-single-writer.spec.ts`.
- G1: `tests/p0/order-single-writer.spec.ts` no-op walk replaced by a real recursive `node:fs` walk over `app/`, `lib/`, `tests/`, `scripts/` with seed allowlists (wired surfaces, dead-code, test-seed) — every Order.status write file must be allowlisted or the p0 suite fails.
- G2 (option b, owner decision outstanding): the live `app/api/v2/admin/override/actions/route.ts` → `manualApprovalOverride` APPROVED write is documented in the spec (it is a LIVE caller of the dead-code-allowlisted module) and pinned by a p0 test. Option (a) — routing the admin override through `gateOrderTransition` with a documented admin-bypass flag — remains an owner decision; not silently implemented.
- A1: order-keyed advisory locks unified on `hashtextextended(orderId, 0)` (`app/api/v2/funding/order-assignment/route.ts` matched to `app/api/v2/grn/route.ts`). Onboarding's locks key on tenantId (not orderId) so their `hashtext` derivations are intentionally out of this unification. `lib/audit/tamper-proof.ts:85` untouched (different purpose).
- Z1 (NOT actioned — recorded gate): schema drift on `CreditLine` (schema comment `available`, `reconcileCreditLineAfterPayment` writing used=limit−used vs production schema drift flagged by the audit) is a **P2 pre-deploy gate**: before any production deploy of this branch, the owner must reconcile the CreditLine drift register and run an isolated-DB integration pass. No prisma/schema change and no migration in this pass.

**Funder integration and referral boundary — 2026-12-21:**

- The funder layer is provider-neutral. Any explicitly listed licensed provider with its own issued API key can become `CONNECTED`; providers without credentials remain `PENDING`; Oliv remains `REFERRAL_ONLY` until Oliv issues its API credentials after the recorded 3–4 verified onboarding evidence.
- `FunderIntegrationConfig` stores non-secret endpoint/capability metadata and an opaque credential reference. Secrets remain in the server environment.
- `IdentityConflictReview` records sign-in workspace-type conflicts for authorized review without auto-moving records. Live Neon verification identified `pss.alexandria@gmail.com` as an ACTIVE ADMIN row with 840 audit records and no readiness row; no data was changed.

**Repair completion — 2026-12-21 (`f8e5f2ae`):**

- Reservation is now a durable per-order `CreditReservation` ledger, not a mutation of one arbitrary facility row. The order/facility advisory locks run inside the caller transaction; cross-order concurrency is covered by a real scratch-Postgres test; retries return the existing commitment.
- Release on rejection/cancellation is order-keyed and idempotent; partial principal release is supported for settlement and credit-note flows. The facility remains the period ledger, while `CreditReservation` is the commitment ledger.
- The order approval gate now blocks on overdue schedules, active facility periods, ETA/guarantee evidence and credit capacity. The reservation, status write, audit and network event share one transaction.
- Funder approval now creates the dated 90/180 schedule in the same transaction. The schedule is idempotent per referral, uses integer minor-unit interest arithmetic (exact 107.50 per 100), posts a balanced journal and records an accounting event. Settlement allocates itemised interest first and principal second, closes only the principal portion of the schedule journal and restores only the associated order principal commitment; `09e95fa2` pins the 180-day case so 7.50 interest never increases available credit.
- Drift, freshness and overdue checks are callable production services (`lib/accounting/credit-health.ts`) and are exercised by the sandbox; the external funder event stream remains credential-gated.
- Migration `20261221090000_credit_reservation_ledger` is additive and idempotent. The read-only release schema verifier now requires all four credit tables. The hotel operations dashboard reports reservation-backed available credit, matching the approval gate instead of legacy `Hotel.creditUsed`.
- Evidence: P0 242 files / 1,240 tests pass; isolated PostgreSQL 3 files / 10 tests pass; production-path sandbox 13/13; tsc, Prisma validation, targeted ESLint and diff checks clean.
- Commit trail: `5d5de1e7` auth boundary, `f8e5f2ae` reservation/schedule repair, `09e95fa2` settlement interest/principal correction, `f8a38b38` dashboard alignment, followed by evidence updates. These commits are local to the sandbox branch and do not prove production state.

**Owner dates-and-math directive (2026-12-21): every settlement is fully dated and itemised from creation.** At the moment the ETA-accepted invoice enters a funding referral, the whole repayment schedule is computed and stored — not "later". Built (exists in `lib/accounting/schedule.ts`, verified): SCHEDULE_90 due = issue+90d at face value with zero interest; SCHEDULE_180 due = issue+180d at 107.5 per 100 (2.5%/month for months 4–6, interest accrued = rate × 3 × base); schedule rows, journal entry, and audit written transactionally. **Not wired (P1/P2 follow-up):** `createSchedule` has no active caller — no lifecycle path invokes it at funding approval, and the payment-allocation rule (Interest → HV fee → Principal, from `WIRING.md`) has no executing code. Wiring these into the funding-approval → disbursement → payment path is a required P2 slice: schedule created at funder APPROVED with real dates/amounts; payment allocation executes that waterfall on every settlement partial or full; credit-line replenishment consumes the principal component only (matching the reconciliation rules already coded).

**Owner lifecycle directive (2026-12-21): credit line is provisioned ONCE by the funder; the balance is then continuously updated.** The funder grants the facility a single time at onboarding. From that point the user's account keeps a live available balance maintained by:
- **Commitments** — PO approval/confirmation reserves against available (P1 gate).
- **Consumption** — GRN + ETA-accepted invoice + funding disbursement convert the reservation to used balance.
- **Replenishments** — as invoices are PAID (or funder settles), used reduces and available rises (`reconcileCreditLineAfterPayment` — principal-only allocation: interest and HV fee never increase credit).
- **Adjustments** — credit notes/disputes/returns reconcile via `reconcileCreditLineAfterCreditNote`, short deliveries hold availability per P2.

The CreditLine row is a long-lived ledger of the facility; never re-created per order — provisioned once at onboarding, updated by lifecycle events, and its `available = limit − used` is the single source hotels see. A top-up means the funder updates `limit` (or a new facility period), not a new row.

**Owner domain correction #2 (2026-12-21, recorded):** delivery is **not** the payment factor. The **ETA-accepted e-invoice is the real financial event** that releases payment against the funder's credit line. Consequences:
- Payment release is triggered by an **accepted ETA invoice** bound to the order (server-persisted UUID + signature) — never by `Order.status === DELIVERED` alone.
- Delivery (`Order.status DELIVERED`) remains the **physical prerequisite** — goods must be received before an invoice can be validated/funded — but it does not itself release money.
- `persistReleaseIntent` on CONFIRMED in the current route is mis-sequenced: binding release intent (the intent to seek funder funds against an invoice) should be tied to the **accepted ETA invoice** event, not order confirmation. P1 re-aligns: credit reserved at APPROVED/CONFIRMED (facility commitment), payment released at ETA-accepted invoice + matched evidence.
- The 48h payout countdown anchors to the ETA-accepted timestamp, matching the funder's real collection/evidence clock.

**Scope**

1. One server-side state service is the **only** code path allowed to write `Order.status` (refactor call sites in `app/api/v2/orders/route.ts`, `lib/orders/queue.ts`, `app/api/v2/funding/order-assignment/route.ts`, GRN completion).
2. Wire `lib/accounting/credit-line.ts` (`checkCreditLineAvailable`, `reconcileCreditLineAfterPayment`, `reconcileCreditLineAfterCreditNote`) into the award → delivery → settlement path; block PO award when available credit is insufficient.
3. Define and implement reservation semantics: credit reserved at approval/acceptance, consumed on delivery/funding, released on cancellation/rejection/credit note. Reconcile `Order`-flow data with `CreditLine` and `CreditFacility` without double counting.
4. One shared ETA-clear predicate (`etaStatus === ACCEPTED` + UUID + signature) used by all gates.
5. Governed audit writer: convert direct `auditLog.create` sites involved in order/credit transitions to `appendAuditEntry` (bounded to this package; the full 29-site sweep only if owner approves that separately).
6. Contract test: grep-gate `Order.status` writes outside the single service; new integration test proving blocked award when credit is insufficient and successful award when within limit.

**Files expected:** `app/api/v2/orders/*`, `lib/orders/*`, `lib/accounting/credit-line.ts`, `lib/fintech/factoring-gate.ts` (read-only reuse), tests above.
**Owner decisions needed before start:** none (technical alignment of existing documented rules).
**Exit evidence:** gates pass; single-writer contract test green; credit-block integration test green; handover updated.

---

## Package 2 — GRN variance, catch-weight and funding hold

**Priority: next.** Closes the short-delivery ↔ funding-eligibility gap.
**Status: PENDING**

**Goal:** measured reality at the dock controls what is payable, and a variance blocks funding until explicitly reconciled.

**Scope**

1. Reconcile the two three-way matching engines into one: keep the tenant-tolerance engine (`lib/accounting/matching.ts`, driven by `ToleranceRule`) as the decision module; retire or absorb the hardcoded `lib/matching/three-way.ts`.
2. Add net/catch-weight capture to GRN line items (additive migration + schema), populated by HOVIN when a scale is used; fallback remains count quantity.
3. Acceptable variance check at GRN time using `ToleranceRule` per category (weight/count bps, expiry day minimum).
4. Variance → hold: a short receipt pauses funding eligibility until (a) hotel approver explicitly accepts the variance (existing `quantityVarianceAcceptedAt` flow wired to this decision) **and** (b) a matching revised invoice/credit note reconciles the payable.
5. Funding gate consumes the resolved state: no funding referral or release while variance is unresolved.
6. Mobile: send catch-weight + expiry tolerance inputs from HOVIN; offline outbox unchanged.
7. Isolated-Postgres integration test: full happy path, under-tolerance path, over-tolerance hold path, credit-note reconcile path.

**Owner decision needed:** one wording decision — the platform records funder *eligibility*, never a guaranteed payout. (Any marketing copy follows existing brand rules; no colour changes.)
**Exit evidence:** gates pass; four-path integration test green; handover updated.

---

## Package 3 — Multi-property budget / price-band / PAR guards

**Status: PENDING**

**Goal:** hotel-group guardrails become live controls at RFQ/quote-acceptance, not dashboards.

**Scope**

1. Budget resolution per department (existing `DepartmentBudget` + inheritance helpers), checked when an RFQ is raised and when a quote is accepted.
2. Contract-price-band check: quote unit price outside an active `ContractRateBaseline` band blocks acceptance unless the approved approval policy carries an explicit exception flow.
3. PAR threshold: convert PAR suggestion output into an optional enforced "do not exceed par" check per product/property/department.
4. Exception lifecycle: when a guard blocks, create an explicit approval request for the designated approver (existing policy approver first; no Ana/WhatsApp involvement in this package).
5. Property attribution on orders already exists (`Order.propertyId`); ensure RFQ → order paths populate it when a property scope is selected.
6. UI: budget/par guard outcomes surfaced in existing workspace surface only; no new design language, no colour changes.

**Owner decision — RESOLVED 2026-12-21 (recorded by owner):**
Exception approvals use the existing **approval authority matrix** (`ProcurementApprovalPolicy` + role mapping), not one fixed person. When a budget/price-band guard blocks, the escalation targets the tenant's designated sign-off roles: **GM or CFO/finance controller** (role-based, selectable per tenant via the existing policy model).

New scope item added from this decision:
7. **HOVIN sign-off surface:** pending exception approvals are surfaced in the HOVIN phone workspace and a GM or CFO-level account can approve/reject them from the app (server-authoritative, tenant-scoped, audited — the app records evidence, the server decides)
**Exit evidence:** guard-blocked RFQ/award integration tests green; UI shows existing-token copy only; handover updated.

---

## Package 4 — ERP accounting packet + provider profiles

**Status: PENDING (technical work) / BLOCKED (live connections)**

**Goal:** one versioned accounting packet that hotels can hand to ERP systems; no fabricated claim of live ERP control.

**Scope**

1. Define one accounting-packet schema (JSON + CSV) superseding today's order export rows: net accepted quantities, withholding tax, VAT, department/cost-centre codes, supplier masked legal-tax id, funder payable reference, release-evidence timestamp, ETA UUID, GRN id.
2. Provider profiles as *format definitions*: Odoo CSV/JSON, SAP Business One CSV, Oracle SunSystems CSV.
3. Extend the existing hotel export surface with the new packet alongside the current export; keep the current file untouched for compatibility.
4. File-schema round-trip tests (parse back CSV/XLSX/JSON), tenant isolation tests, and reconciliation tests (line totals == order totals).
5. **Outbox for ERP delivery** (idempotent, retry, dead-letter) may be scaffolded but stays disabled until a hotel confirms its delivery target.

**Blocked items (do not do without owner decision + provider contract):** connecting to any Odoo / SAP B1 / SunSystems instance; claiming "zero-touch automation" beyond the delivered packet.
**Exit evidence:** packet round-trip tests green; docs state file-delivery only; handover updated.

---

## Package 5 — Ana WhatsApp concierge → dashboard cart

**Status: POLICY RECORDED 2026-12-21 — build authorized on trigger.**

**Owner decisions (recorded 2026-12-21):** WhatsApp remains **non-transactional as a binding system** — no order, PO, RFQ, bid, payment, price change, or approval becomes final via message content. Existing `WIRING.md` rule preserved in letter and spirit.

**Design intent — WhatsApp-native value, not a dashboard port.** Hotels and suppliers already work on WhatsApp every day. Package 5 must be **less friction than what they do today**, or they ignore it. The dashboard is for analysis and records; WhatsApp is for the 20-second field moment (dock, truck, kitchen, road). Every draft flow therefore aims for **one-tap in-thread confirmation via WhatsApp interactive buttons** (Cloud API), not "go finish this in the dashboard." The button press authenticates as the verified user inside the signed Meta session and writes to HV as that user's action — so HV remains the authority and every record is server-side, idempotent, and audited, while the human never has to leave the chat.

Four field-moment flows anchor the value (all drafts-confirmed, never auto-finalized):
- **Dock:** photo + quantity → server grades temp/damage → "Accept 6 / Reject / Hold" button → GRN draft confirmed in 8 seconds; server still enforces every receiving rule.
- **Variance:** "Order 3 short 4 units" → "Accept & reconcile / Hold for GM" buttons → evidence captured now, final sign-off by designated approver (GM/CFO per P3 matrix) in HV/HOVIN.
- **Replenishment:** "need 20kg tomatoes" → Ana builds cart → "Add to my HV cart" button → RFQ/checkout fires on next dashboard visit.
- **Supplier quoting:** RFQ lands → supplier replies "100 @ 88" with structured button-confirmation → quote registered as a draft awaiting his own confirm → never auto-accepted bid-side.
- **Autopilot procurement alerts (slice 5, owner-directed 2026-12-21):** agent modules (`market-pulse`, `reorder`, PAR threshold checks, spend-cap monitors, credit-utilisation) run on their existing orchestration rails and emit detection → alert → **interactive confirm button** for the one human action worth taking. Auto-detect + auto-alert + one-tap confirm; **never auto-execute** (`HARNESS.md`: auto-approve OFF, human gate mandatory). Triggers only after P1/P2 land so signals are financially trustworthy — an autopilot on half-wired state produces noise and kills channel trust. Uses `lib/notifications/service.ts` WHATSAPP channel (already preference-gated and durable) plus the P5 button infrastructure. A side-branch "wastage drafts-only autopilot" exists (`feat/wastage-autopilot`, never merged) — port/verify as reference only; nothing imports it from canonical.

**Autopilot trust source — recorded 2026-12-21 (owner question: "how can its calculations be doubt-free — does this hit the solver engine?"):**

Yes — autopilot trustworthiness is a **solver-layer problem**, not a notification problem. Current verified state of the solver layer: B1 (publisher log keys / factoring hook) and B2 (decision-matrix sheets) are built and tested; **B3 (dimension store + daily dump + reconstructor with integrity-hash equality), B4 (bounded stream-replay variants), B5 (cheap reliable cron, stack cells, cloud observer, 1-week shadow observation) remain unbuilt** per `docs/handovers/hv-solver-layer.md`, which is still labelled SPEC/shadow-mode and explicitly "not an authorization to build". The live `lib/procurement/solver-surface.ts` today emits read-only briefs from existing records and honestly labels undetermined values — it is a *decision surface*, not an autonomous computational authority.

**No-doubt autopilot therefore requires a verified-data contract before it sends anything to a human.** The mechanism (existing design, unbuilt): B3's **daily dump + reconstructor** proves the state the agent reacts to is exactly the ledger state (reconstructor-from-empty == dump, hash equality, ≤1 s); B4's bounded replays prove the trailing window the agent watches is replay-consistent; B5's observer runs weekly and can **hard-fail** (`HV_SOLVER_RECONSTRUCT_MISMATCH`, `HV_SOLVER_COST_CAP_BREACH`, `HV_SOLVER_ANONYMITY_DRIFT`). Only when the observer is green may the autopilot emit — and even then every alert carries its **evidence hash + signal window + recomputation trail**, so the human can audit the calculation that produced it, not just the conclusion. An alert that cannot show its own derivation is refused at the channel layer.

**Practical trust ladder (recorded for sequencing):**
1. `P1` order state + credit wired → signals about money become *true*.
2. `P2` variance/catch-weight wired → signals about quantities become *true*.
3. Solver `B3` (dump + reconstructor integrity pass) → the state being watched is *provable*.
4. Solver `B4` + observer in staging, ≥1 week green → the moving window is *provably consistent*.
5. Only then does the autopilot slice emit alerts, each carrying its evidence hash and derivation.

Autopilot alerts are therefore sequenced **beyond P2** in practice: their trigger may be the P5 slice, but their activation gate includes solver B3–B4 observer-green evidence. An autopilot that fires before step 3 would be arithmetic with no witness — exactly the doubt the owner asked about.

Autopilot guardrails (all three binding):
1. **Draft-only authority** — the agent may *detect* anything and *stage* anything; it may *finalize* nothing. Button press = user's confirmed draft; server still enforces every lifecycle rule.
2. **Quiet hours + one alert per event** — per `HARNESS.md` §9; CRITICAL repeats only while unacknowledged, INFO/WARNING obey quiet hours.
3. **Per-type opt-in** — user chooses which autopilot categories reach WhatsApp via existing `NotificationPreference`; default OFF for anything money-adjacent.

If a flow genuinely needs more than a button press (e.g. reviewing a full invoice), the deep link opens the exact HV surface pre-focused — never a generic homepage.

**Scope**

1. **Inbound WhatsApp webhook** (Meta Cloud API first): provider signature verification, replay protection, idempotency key, tenant resolution by verified phone number, dead-letter on failure. No provider secrets in repo.
2. **Ana agent**: parses conversation intent into a structured draft (items, quantities, delivery notes). Uses masked commercial data only; never exposes supplier identity, cash prices, or funder fees in the WhatsApp reply.
3. **Cart staging**: creates/updates a `Cart`-scoped draft for the resolved tenant. Each staged item is **not** an order, RFQ, or PO — it is a `Cart` line the user sees next time they sign in. Staging writes are audited with `source: "whatsapp-draft"`.
4. **User confirmation boundary**: the dashboard clearly marks a WhatsApp-staged cart as "prepared from your chat" and requires the same human review/confirm action as any other cart line. No order is created without this confirm. Server evaluates permissions; the phone/dashboard evidence never widens authority.
5. **Anti-abuse**: the same content rules apply as HV Inbox — no phone/email/QR between users in the thread, no bypass keywords untracked; every inbound and outbound message logged for `WhatsApp Log Review` (existing detective control).
6. **Opt-out and consent**: existing opt-in notification consent governs outbound; inbound concierge requires explicit one-time opt-in before the first draft is staged.
7. **Docs**: `WIRING.md` section B is amended from "bot replies ordering is not on WhatsApp" to "bot stages items to your HV cart as a draft; you confirm the order in the dashboard." No other sections change.

**Allowed/forbidden matrix (recorded 2026-12-21 in addition to concierge cart)**

The boundary rule for every future idea: **WhatsApp collects drafts and broadcasts facts; it never decides or finalizes.** The authority surface is always HV/HOVIN.

Allowed (messaging, alerting, notification, draft-gathering, reconciliation-as-draft):
- Outbound notifications & alerts (order/invoice/payment/ETA/KYC) with deep link; acknowledgement in HV/HOVIN only.
- Temp-log photo, receipt photo, GPS/dock check-in, wastage photo, count observation — all **drafts**, confirmed in HOVIN with probe/scan/taxonomy.
- Support ticket creation; status inquiry answered with masked facts.
- Variance-reconciliation conversation ("3 units short — do you accept?") → WhatsApp reply is **evidence toward** the approval; GM/CFO sign-off still happens in HV per P2's `quantityVarianceAcceptedAt` flow.
- Concierge cart staging per the seven-step scope above.

Forbidden (would make WhatsApp a system of record):
- Confirming a GRN, approving an invoice, submitting a bid, changing price, accepting a variance as final, creating an order/PO/RFQ from the thread.
- Funder ↔ user direct conversation; user ↔ user phone/email/QR via the thread.
- Any "reply YES to approve" pattern where the system treats the reply as consent.

**Explicit exclusions (unchanged)**

- No order, PO, RFQ, GRN, invoice, payment, or approval is created *from* WhatsApp alone.
- No supplier → user or user → supplier contact via WhatsApp.
- No bid submission, price change, negotiation, or funder action via WhatsApp.
- No secret/bank/OTP collection in WhatsApp.
- If Ana cannot confidently resolve an item/quantity, she replies "Let's finish this in the dashboard" with a deep link — no partial draft.

**Exit evidence**

- Webhook signature + replay tests green.
- Cart-staging audit trail test green (no order created without dashboard confirm).
- Masking test: no supplier identity, cash price, or funder fee appears in any WhatsApp reply.
- Opt-out test: staged drafts stop immediately on opt-out.
- Isolated-DB integration test: full concierge → cart → dashboard-confirm → order path, and a negative path (staging without consent is refused).

---

## Explicitly out of scope for all packages

- Production deployment or workflow dispatch.
- Migration against production/Neon live database.
- Force-push, history rewrites.
- Visual colour/typography changes (owner-only).
- Claims of guaranteed funder payouts.
- Live ERP system control.
- New Expo project identity or account changes.

## P2 sandbox trial — branch-first, mock-funder scenarios (owner-verified 2026-12-21)

**Owner directive:** build the credit-line lifecycle + sync contract on a **side branch, never main**, then trial it with mock funder scenarios/transactions to prove accuracy before applying to main or extending further.

**Branch plan:** `codex/credit-lifecycle-sandbox-20261221` cut from `origin/main` (NOT the P1 feature branch, so main-only merges stay clean). All P1 + P2 credit-lifecycle work lands there. Push allowed only as a non-main branch; merge to main remains owner-gated after trial results are reviewed.

**Trial harness (all mock, no live funder):** a mock funder adapter implementing the same event surface as the recorded sync contract (`credit_facility.approved/updated/suspended`, payout events, balance pull) backed by a scratch Postgres DB created by prisma db push — schema-only, never a live Neon branch. Seeded scenario runner executes each transaction sequence and asserts expected ledger end-state.

**Scenario matrix (each asserts the exact expected numbers):**
1. `provision_once` — onboarding provisions facility 100k; available=100k, used=0.
2. `reserve_on_approval` — PO approved 10k → available 90k.
3. `eta_release` — GRN + ETA-accepted invoice 8k → funding referral; schedule created (90d: due=issue+90, amount=face; 180d: 107.5/100 with interest breakdown).
4. `payment_replenish` — funder settles 8k → waterfall Interest→HV fee→Principal; principal 8k reduces used → available restored.
5. `partial_payment` — 50% settled → proportional waterfall; availability rises by principal component only.
6. `credit_note_adjust` — 1k credit note → used −1k; audit entry recorded.
7. `short_delivery_hold` — GRN 10 units accepted of 12 ordered → variance holds funding; availability unchanged until variance accepted; ETA credit note reconciles exact amount.
8. `drift_detect` — mock funder balance diverges 5k → reconciler alerts `HV_FUNDER_BALANCE_DRIFT`; no silent overwrite.
9. `stale_data_block` — facility lastSyncedAt beyond bound → cashflow signal refused with freshness error.
10. `overdue_block` — schedule due date passes unpaid → new POs blocked (available→0 enforcement in the single-writer gate).

**Pass criteria:** all 10 scenarios green with exact numeric equality (no tolerance drift beyond the ledger's 2-dp rounding), tsc clean, P0 suite green on the branch, drift/staleness/overdue guards proven negative-path. Only then: owner reviews the results and decides (a) apply to main, (b) extend, or (c) adjust.

## Corrected document flow (owner-verified, 2026-12-21)

RFQ → Quote/Checkout → Order (PENDING_APPROVAL) → APPROVAL (credit reserved) → FUNDER GUARANTEE (available credit = guarantee) → DELIVERY EXECUTION → GRN (physical precondition, variance signed by GM/CFO) → **ETA-ACCEPTED INVOICE (the financial event that releases payment)** → Funding referral → Funder release (48h anchored to ETA timestamp).

Gate order at each step:
1. RFQ requires hotel tax verification, department category access.
2. Quote requires supplier verification + resolved product evidence + valid RFQ window.
3. Order requires active hotel + active supplier + policy selection.
4. APPROVED requires credit-line available ≥ subtotal (single-writer gate).
5. CONFIRMED requires funder acceptance evidence (credit = guarantee).
6. IN_TRANSIT requires ETA clearance + future delivery commitment.
7. GRN requires paymentGuaranteed + shipment DELIVERED + ETA accepted for final DELIVERED.
8. Funding requires GRN accepted + ETA ACCEPTED + UUID + signature + facility ACTIVE.
9. Release requires funder-reported DISBURSED/SETTLED with provider reference.

## Tenant-flexibility contract — how each package adapts per hotel/supplier (recorded 2026-12-21, owner question: "every hotel might respond differently — do we have the flexibility?")

**Answer: yes — the schema already carries per-tenant knobs for nearly every control, and the packages must NOT hardcode behaviour. Every package wires its guards to existing per-tenant configuration first**, adding a config field only when none exists. Bespoke *settings*, never bespoke *logic*.

| Control | Already per-tenant (model) | Package that wires it | New flag needed? |
|---|---|---|---|
| Receipt quantity/weight/price tolerance + expiry min days | `ToleranceRule` (per tenant × category) | P2 | No — needs admin UI + defaults |
| Who approves an exception | `ProcurementApprovalPolicy` (per dept, min/max), `AuthorityRule` (role + value ranges) | P1, P3 | No — needs role-mapping UI (GM/CFO decision recorded) |
| Credit line limit/available | `CreditLine`, `CreditFacility` | P1 | No |
| Budget guards / PAR enforcement | `DepartmentBudget` + inheritance; PAR from recorded history | P3 | Advisory/blocking switch per tenant |
| WhatsApp channels, quiet hours, per-type opt-in | `NotificationPreference` (user × channel × type) | P5 | Per-tenant quiet-hours override |
| Autopilot category opt-in | `NotificationPreference` (type-level) | P5 | Bounded category enum |
| Cart-staging consent | — (new) | P5 (concierge) | Per-user consent record |
| ERP export format | File profiles are formats, not logic | P4 | Bounded `erpFormat` enum |

**Adaptation rules for all packages:**

1. **Config-first:** guards read tenant settings; missing row falls back to the model's safe default, fail-closed.
2. **One settings surface:** each package extends the minimal admin/settings UI on the existing workspace design — no onboarding wizard unless you later ask.
3. **Bounded enum, not free text:** new per-tenant knobs are closed sets; new values = migration + owner sign-off, never runtime strings.
4. **Advisory first, blocking by choice:** PAR/budget guards ship advisory with a per-tenant blocking switch — strict-SOP hotels opt in, loose ones are not punished.
5. **Exceptional-response flexibility:** where behaviour genuinely varies (dock with/without scale, variance thresholds, language), the lever is a per-tenant setting on the same code path — verified by an integration test asserting two configs behave differently.
6. **Per-tenant config never leaks:** keyed by tenantId, never cached beyond request scope.

**Out of scope for all packages:** per-tenant custom code, per-tenant branches, per-tenant AI prompt overrides. If a hotel needs behaviour no setting can express, the answer is one new bounded setting added to this table — owner-approved — not a fork.

## Sequence summary

| # | Package | Depends on | Status at record time |
|---|---|---|---|
| 1 | Order state + credit reservation | — | PENDING |
| 2 | GRN variance + funding hold | P1 | PENDING |
| 3 | Budget / price-band / PAR controls + HOVIN GM/CFO sign-off | P1, P2 | PENDING — precondition RESOLVED (role-based GM or CFO escalation via authority matrix) |
| 4 | ERP accounting packet | P2 | PENDING (format only) |
| 5 | Ana WhatsApp → dashboard cart + autopilot alerts (draft-only) | P1 + P2 (true signals); autopilot slice additionally gated on solver B3–B4 observer-green | POLICY RECORDED — build authorized on trigger |

**How to trigger:** ask for one package by name/number; it becomes ACTIVE, everything else stays PENDING.

---

## Auto-chain contract (recorded 2026-12-21, owner-directed)

**Standing trigger:** when the ACTIVE package reaches its exit gate, the next package in sequence becomes ACTIVE automatically. No per-package owner request is needed. This file is the durable authorization record for the chain.

### Exit gates (machine-checkable; all must be green before auto-advance)

| Package | Exit checks (all required) |
|---|---|
| P1 | `npx tsc --noEmit` clean; targeted eslint clean on touched files; P0 suite passes; new single-writer contract grep-gate passes (no `Order.status` writer outside the service); credit-block integration test green on isolated DB; `HANDOVER.md` + this file updated; one logical commit created on the working branch |
| P2 | tsc clean; targeted eslint clean; P0 suite passes; variance/funding-hold integration suite green on isolated scratch DB (four paths: happy, under-tolerance, over-tolerance hold, credit-note reconcile); `prisma validate` green; migration applied to isolated scratch DB only; handover + plan updated; commit created |
| P3 | tsc clean; targeted eslint clean; guard-blocked RFQ/award integration tests green; new UI copy uses existing tokens only (`git diff` shows no colour/typography change); handover + plan updated; commit created. **Precondition: exception-approver role mapping recorded by owner** |
| P4 | tsc clean; packet round-trip tests green (CSV/XLSX/JSON parse-back); reconciliation tests green (line totals == order totals); docs state file-delivery only; handover + plan updated; commit created |

### Auto-advance is permitted only when ALL of the following hold

1. Every exit check of the finishing package is objectively green on the working tree.
2. The repo still matches the expected baseline: same branch, no unexpected external/uncommitted changes, HEAD is the expected package commit.
3. The next package has **no unresolved owner-decision precondition**.
4. Schema-touching packages ran their isolated-DB suite (scratch database only; never staging or production).
5. Mandatory pre-flight for the next package ran: re-read `AGENTS.md`, the `HANDOVER.md` top section, and this file.

### Hard stops — the chain halts and reports; no retry loop

- Any gate failure, or a pass that cannot be reproduced twice.
- Baseline divergence (unexpected dirty files, changed branch, upstream movement).
- Owner-decision precondition unmet (none currently — P3 resolved, P5 policy recorded).
- Conflict with any existing uncommitted work — never reconcile autonomously.

### Boundaries that remain human-gated (never auto-run)

- `git push` to any remote, PR creation, merge to `main`, CI dispatch.
- Production deploy / workflow dispatch — governed workflow + verified backup + explicit owner word, unchanged.
- Visual colour/typography changes — owner-only, unchanged.
- Package 5 — WhatsApp policy is recorded (non-transactional concierge into dashboard cart); build executes only on explicit owner trigger, after P1 lands, using the seven scoped steps above.

### Reporting on the chain

At every package boundary the agent reports: package status, commit SHA, gate evidence summary, and whether the next package auto-started or the chain stopped (with the exact reason). Commits may accumulate locally on the working branch; the first owner word about pushing is the release boundary.
