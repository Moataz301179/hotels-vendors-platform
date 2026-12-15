# Enterprise Readiness Audit — 2026-12-15

**Scope:** read-only audit of `/Users/Moatazi/hotels-vendors-new` @ HEAD `a1cac9ca3b5a846e0aeb177f1b10144e1dd139f3`, branch `main`.
**Discipline:** `.agents/skills/hv-system-auditor/SKILL.md` (defects, quality deficiencies, contradictions, privacy risks) + fintech architecture lens (web, mobile/HOVIN, API, database, integrations, money, segregation).
**Mandated source files read:** `AGENTS.md`, `.agents/skills/hv-system-auditor/SKILL.md`, `docs/ARCHITECTURE_OVERHAUL_PLAN.md`, `docs/authority-matrix-spec.md`, `docs/design/homepage-design-audit-2026-12-15.md`.
**Auditor source-of-truth gate:** all five files required by the skill (`prisma/schema.prisma`, `DESIGN.md`, `WIRING.md`, `HARNESS.md`, `HARNESS_PROMPT_AUTONOMOUS_SYSTEM_v2.md`) exist — audit proceeded.
**Pre-existing working-tree state (left untouched):** modified `lib/marketplace/product-images.ts`; untracked `check_covers.mjs`, `check_specific.mjs`, `run_resolver.mjs`, `sweep_all.mjs`, `sweep_catalog.mjs`, `verify_final.mjs`.

---

## 1. Executive Verdict

**NOT ENTERPRISE-READY.**

Readiness score: **54 / 100**. The platform has real, non-trivial engineering: server-side actor resolution with Clerk subject binding, role-derived permissions, tenant-scoped Prisma queries on most routes, advisory locks plus conditional writes on the critical funder-acceptance and GRN paths, integer/bigint fee math, HMAC-verified payment adapters with fail-closed mock gating, and a hash-chained audit helper. Those are genuine controls, not decoration. But the governance layer that documentation and tests describe is not the layer that executes, and the evidence layer that would prove compliance is bypassed by most writers.

**Single highest-risk blocker:** **G3/G10 governance is asserted by specs and unit tests but is not enforceable as one live control point, and its audit evidence is not reliably tamper-evident.** The canonical state machine (`lib/auth/state-machine.ts:74-89,108-180`), the order-scoped evaluator (`lib/auth/authority-matrix.ts:222`), `setPaymentGuarantee` (`lib/auth/authority-matrix.ts:643`) and both dual-admin override implementations (`lib/auth/authority-matrix.ts:489`, `lib/admin/override-tools.ts:408`) have **zero call sites** in `app/` or `lib/` (verified by repository-wide search). Live order mutation instead reimplements partial checks in `app/api/v2/orders/route.ts:56-106`, whose evaluator `lib/auth/v2-authority.ts:4-13` does not read `paymentGuaranteed` at all. Separately, **29 `AuditLog` writes across 16 files** use `prisma.auditLog.create` / `tx.auditLog.create` directly, bypassing the governed writer (`appendAuditEntry`) and leaving `hash`/`previousHash` null (`prisma/schema.prisma:1216-1217`); 7 of those rows are then passed to `linkProcurementAudit` as audit provenance (not a financial-ledger hash chain). The result: an enterprise auditor cannot prove that the documented approval, guarantee and override controls ran, or that audit provenance is complete/tamper-evident.

**Three biggest risks**
1. Governance/audit enforceability gap (above) — compliance and financial-control evidence cannot be trusted.
2. External money-movement integrations are adapters without HTTP receivers: Oliv/Paymob/Fawry/Instapay webhook handlers have no route that calls them; inventory webhooks required by G5 do not exist, although `proxy.ts:27` whitelists `/api/webhooks`.
3. Documented-vs-code commercial contradictions (2% of cash price and "hub fee first" in `WIRING.md` / G10 vs 1% of subtotal and explicitly no platform cut from factoring in `lib/fintech/fee-math.ts:61-66` and `lib/fintech/hub-revenue.ts:5-16`) leave pricing and revenue recognition undecided.

**Module walkthrough summary (auditor skill format)**
- `RFQ → quote → order`: starts at `app/api/v2/rfq/route.ts`, supplier grant at `app/api/v2/quotes/route.ts:53-68`, conversion at `app/api/v2/quotes/accept/route.ts:46-56` (writes `PENDING_APPROVAL`), approval at `app/api/v2/orders/route.ts:69-84`. Ends correctly; authority evaluation at the approval step uses the thinner `evaluateV2Authority`.
- `Funding → guarantee → CONFIRMED`: hotel selects funder `app/api/v2/funding/order-assignment/route.ts:62-116`; funder accepts at `:118-174` with advisory lock, conditional `updateMany` and atomic `status: CONFIRMED, paymentGuaranteed: true`. This is the strongest path in the repo.
- `GRN → delivery`: `app/api/v2/grn/route.ts:74-140` locks, checks idempotency, requires `paymentGuaranteed` and ETA-accepted signed invoice before `DELIVERED`.
- `Invoice → ETA → factoring`: draft invoice `app/api/v2/invoices/route.ts:61-89`; ETA callback `app/notifications/documents/route.ts:50-88`; factoring gate `app/api/v2/funding/route.ts:120-149`. ETA submission is hard-gated off unless explicitly enabled and signed (`lib/eta/client.ts:160-165,187-198`) — correctly not presented as live.

---

## 2. Ranked Findings

Severity: **BLOCKER** (breaks compliance/financial trust), **MAJOR** (breaks a core flow, leaks data, or blocks integration), **MINOR** (quality, drift, defence-in-depth).

### BLOCKER

**B-01 — Canonical governance gates and dual-admin override are dead code; live approval uses a weaker evaluator.**
- Evidence: `lib/auth/state-machine.ts:74-89,108-180`; `lib/auth/authority-matrix.ts:222,489,643`; `lib/admin/override-tools.ts:408-505`; `lib/auth/v2-authority.ts:4-13`; live call `app/api/v2/orders/route.ts:82`.
- Verified: repository-wide search finds **no importer/caller** of `evaluateAuthority`, `adminOverride`, `setPaymentGuarantee`, `manualApprovalOverride`, `atomicStatusUpdate`, `validateStatusTransition`, `evaluatePaymentGuaranteeGate`. `docs/authority-matrix-spec.md:7-10,43-56` nonetheless names `evaluateAuthority` as "the only evaluation entry point" and describes dual override writing two approval rows. `lib/auth/v2-authority.ts:4-13` reads no `paymentGuaranteed` field and accepts `etaStatus: "ACCEPTED"` only. Live protection comes from duplicated checks: `lib/v2-order-actions.ts:5-10` and `app/api/v2/orders/route.ts:88-90`.
- Assumed: that no external scheduler or out-of-repo service calls the dead functions. This cannot be proven from the repository.
- Concrete fix: make exactly one server-side `evaluateAndMutateOrder` function the only writer of `Order.status`; call it from `app/api/v2/orders/route.ts`, `lib/orders/queue.ts:66-235`, `app/api/v2/funding/order-assignment/route.ts:150-155` and GRN completion; delete or re-export-dead-code the duplicate evaluators; add a contract test asserting every `Order.status` write goes through it.

**B-02 — Direct `AuditLog` writes bypass the governed writer (29 sites / 16 files); audit provenance and tamper-evidence are incomplete.** *(corrected 2026-12-15)*
- Evidence: `lib/audit/tamper-proof.ts:83-131` (the only writer that sets `hash`/`previousHash`, with `pg_advisory_xact_lock(4815162342)`); `prisma/schema.prisma:1216-1217` (both nullable). Bypass examples: `lib/auth/state-machine.ts:170`, `lib/auth/authority-matrix.ts:565`, `lib/orders/queue.ts:88,141,185,212`, `lib/notify.ts`-adjacent `lib/orders/notify.ts:110`, `lib/ai/workflows/smart-settlement-worker.ts:103,201,236,316,419,523,592`, `lib/payments/paymob/index.ts:776`, `lib/fintech/anti-bypass/layer2-webhook-listener.ts:102,130,169,246`.
- Verified (2026-12-15): repository-wide count is 29 direct `auditLog.create` call sites across 16 files (`grep -rn "auditLog\.create" app lib --include="*.ts" | grep -v tamper-proof` => 29; distinct files 16). 7 of those sites (`lib/payments/paymob/index.ts:776`, `lib/shipping/dock-scheduler.ts:75`, `lib/shipping/eta-waybill.ts:100`, `lib/orders/queue.ts:88,141,185,212`) pass the created row id into `linkProcurementAudit` (`lib/audit/procurement-audit-link.ts:38`), which records audit provenance / reads `previousHash`; none feed a financial-ledger hash chain (no `appendNetworkTransactionEvent` in these 29 files). Because they bypass `appendAuditEntry`, their own `hash`/`previousHash` are null.
- *Withdrawn (2026-12-15, evidence above):* the earlier "hash into the financial ledger" framing and the claim that a ledger-hash chain is at risk. The real risk is governed-audit/provenance bypass and missing tamper-evidence fields.
- Assumed: that the production database has the append-only trigger `prisma/manual/001_audit_immutability.sql:5-13` applied; the repository says it must be applied manually and there is a migration `prisma/migrations/20261121000000_add_audit_log_immutability/migration.sql`. Trigger existence at runtime is unverified.
- Concrete fix: replace direct creates with `appendAuditEntry` (or a DB-side hash trigger + not-null constraint), add a CI grep gate forbidding `auditLog.create` outside `lib/audit/tamper-proof.ts`, and handle the 7 provenance-link sites with per-site transaction/result-id adaptation and tests.

### MAJOR

**M-01 — `getOnboardingActor` (allows `PENDING_VERIFICATION`) is used for an operational read API.**
- Evidence: `app/api/v2/alerts/route.ts:15` calls `getOnboardingActor()`; `lib/v2-auth.ts:22-24,82` explicitly permits pending users; the same file's comment at `:17-20` states it is "never called from protected operational APIs". The route then reads products, orders, invoices and opportunities at `app/api/v2/alerts/route.ts:20-40`.
- Verified: the call and the permissive resolver. It is tenant-scoped, so this is a role/status boundary issue, not confirmed cross-tenant leakage.
- Assumed: that a pending account cannot be created with an elevated platform role — `lib/v2-auth.ts:93-97` limits public provisioning to HOTEL/SUPPLIER, which supports that assumption.
- Concrete fix: use `getActor()` in `app/api/v2/alerts/route.ts:15` and keep `getOnboardingActor` confined to the four onboarding/auth call sites listed in the repository.

**M-02 — ETA "VALIDATED" status is rejected by live gates although the spec and validator accept it.**
- Evidence: accepted statuses in `lib/eta/validator.ts:21` are `["ACCEPTED","VALIDATED"]`; `docs/ARCHITECTURE_OVERHAUL_PLAN.md:56` and G10 state "ACCEPTED or VALIDATED". Live checks are `etaStatus: "ACCEPTED"` only: `app/api/v2/funding/route.ts:130`, `app/api/v2/orders/route.ts:89`, `lib/auth/v2-authority.ts:12`, `app/api/v2/grn/route.ts:135-136`, `lib/auth/authority-matrix.ts:657`.
- Verified: a legally valid `VALIDATED` invoice cannot pass factoring or dispatch in the live path.
- Assumed: production ETA callbacks ever produce `VALIDATED` rather than `ACCEPTED`; the callback status vocabulary is `Valid/Invalid/Rejected/Cancelled/Submitted` (`app/notifications/documents/route.ts:34`) and the mapping is not traced here.
- Concrete fix: introduce one `isEtaClear(invoice)` helper using the validator's status set and signature/UUID checks; use it in all five sites.

**M-03 — Oliv/Paymob/Fawry/Instapay and inventory webhooks are implemented in libraries but have no HTTP receiver.**
- Evidence: handlers exist at `lib/payments/oliv/index.ts:272-286,377-383`, `lib/payments/paymob/index.ts:220-249,833-863`, `lib/payments/fawry.ts:119-143`, `lib/payments/instapay.ts:91-111`, `lib/fintech/anti-bypass/layer2-webhook-listener.ts:49-117`; repository-wide search of `app/` finds **no route calling them**. `proxy.ts:27` whitelists `/api/webhooks`, but `find app/api -type d -name webhooks` returns nothing; G5 requires `app/api/webhooks/inventory/[provider]/`. Only the ETA callback has a real route (`app/notifications/documents/route.ts:50-88`).
- Verified: no receiver routes; adapters cannot receive callbacks.
- Assumed: callbacks are intentionally out of scope for the current slice, or handled by infrastructure outside the repository.
- Concrete fix: add versioned receivers (`app/api/v2/webhooks/[provider]/route.ts`) that verify HMAC, call `checkWebhookReplay`, dispatch to the adapter, and `markWebhookProcessed`; add the G5 inventory receiver path; add replay/dead-letter tests.

**M-04 — Money crosses financial boundaries as binary floats; one ledger silently absorbs rounding drift.**
- Evidence: `app/api/v2/mobile/invoice-status/route.ts:113` `Number(invoice.total ?? 0)`; `app/api/v2/funding/route.ts:133-136,152`; `lib/auth/authority-matrix.ts:258-259,279,290`; `lib/auth/v2-authority.ts:7`; `lib/fintech/hub-revenue.ts:71-90` (floating multiplication). Correct counter-example: `lib/fintech/fee-math.ts:84-108` (bigint cents, integer bps). `lib/fintech/accounting-ledger.ts:120-137,218-233` uses `parseFloat(...toFixed(2))` and permits `imbalance <= 0.05` to be silently posted to the platform bank line.
- Verified: inconsistent representations; no shared decimal boundary helper on the read/write paths above.
- Assumed: Prisma `Decimal(12,2)` columns make the stored values exact; the risk is conversion/rounding at the application boundary, not storage.
- Concrete fix: expose `Decimal`/string minor-unit DTOs at API boundaries, reuse `toCents`/`fromCents` for all money math, and make any imbalance > 0 a hard ledger exception (remove the 0.05 fudge).

**M-05 — Documented commercial rules contradict code; pricing and fee priority are undecided.**
- Evidence: `WIRING.md:22` "HV fee: 2% x cash price, e.g. 3080 cash = 61.60 fee"; `lib/fintech/fee-math.ts:61-66` fixes 100 bps (1%) on merchandise subtotal; `lib/fintech/fee-calculator.ts:62-65,117-127` refuses to post any fee without owner authorization evidence; `lib/fintech/hub-revenue.ts:5-16,31-47` states the platform takes no cut of factoring disbursement and calls fees display-only — contradicting G10 "platform fee deducted before factoring partner fee" and `docs/ARCHITECTURE_OVERHAUL_PLAN.md:56`. `WIRING.md:27` requires allocation "Interest → HV fee → Principal"; no matching allocation is traceable in `lib/fintech/accounting-ledger.ts:74-140`.
- Verified: contradictions between named source files. Which rule governs is an owner decision, not an implementation detail.
- Assumed: none.
- Concrete fix: owner signs one fee-and-allocation decision; encode it in a single versioned spec and one service; make `hub-revenue.ts` either the real calculator or delete it; add a test that the coded rate equals the signed rate.

**M-06 — API versioning policy contradicts practice.**
- Evidence: G9 (task guardrail) and `docs/ARCHITECTURE_OVERHAUL_PLAN.md:8-15` say all new routes go in `app/api/v1/`; the same document's lines 14-15 say current practice is `app/api/v2/`. Repository has ~113 `route.ts` files under `app/api/v2/` and 3 under `app/api/v1/`. `next.config.ts:52-78` applies CORS only to `/api/v1/:path*`, so the entire v2 surface has no configured CORS contract. The target root `AGENTS.md` (2929 bytes) contains none of G1–G11.
- Verified (2026-12-15): policy/practice/URL-contract drift. *Corrected (2026-12-15):* the earlier note claiming the archived backup at `/Users/Moatazi/.backups/hotels-vendors-new-preserved-archive-20261103/AGENTS.md` contains G1–G11 was wrong; that archived file is also 2929 bytes and contains no G1–G11 headings/text (`rg "^### G[0-9]+\.|^## System Guardrails" ...` => no matches). No verified in-repo/backup source for the full G1–G11 text was found.
- Assumed: that G9 still governs despite the plan's "v2 in current practice" statement.
- Concrete fix: owner chooses v1 or v2 as canonical, updates G9 and `ARCHITECTURE_OVERHAUL_PLAN.md`, and applies the CORS/error envelope to the canonical prefix.

**M-07 — Supplier identity is disclosed to hotel buyers before invoicing on one surface.**
- Evidence: `app/(app)/eta-compliance/page.tsx:20-30` selects `supplier: { name: true }` for all non-supplier roles and renders it at `:73`, with no `invoiceIssued` condition. `app/api/v2/orders/route.ts:42` deliberately omits `supplier` for HOTEL while `invoiceIssued` is false, and `AGENTS.md:21-24` forbids vendor identity disclosure before authorized execution/invoicing.
- Verified: divergent projections of the same boundary.
- Assumed: that the ETA compliance page is reachable by a hotel buyer (it calls `requireActorRole(["HOTEL","SUPPLIER","ADMIN"])` at `:16`, so yes).
- Concrete fix: use `toAnonymousCatalogProduct`-style projection — remove `supplier.name` for HOTEL until an issued invoice exists, matching `app/api/v2/orders/route.ts:42`.

**M-08 — `audit:read` is granted to Owner only, while delegated audit is described as a surface for every role.**
- Evidence: `prisma/seed.ts:136-140` grants `audit:read` only to `Owner` (`:137`); `Hotel Manager`, `Department Head`, `Clerk`, `Platform Admin` role defs omit it. `app/api/v2/audit/delegated/route.ts:7-25` documents that a hotel GM and supplier team use it and gates on `audit:read`. `AUDIT_READ_GRANT_PREPARED.md:1-23` records an unexecuted, uncommitted dev-seed patch intended to fix this.
- Verified: seeded roles cannot reach the endpoint (ADMIN bypasses via `lib/auth/rbac.ts:27`, but managers cannot).
- Assumed: production permissions were seeded from this file or applied via the admin endpoint; live DB state is unknown.
- Concrete fix: owner approves the role-permission matrix; apply via `app/api/v2/admin/user-permissions/route.ts`, not the dev seed; add a test that each dashboard-linking role can read its own delegated audit and no other tenant's.

**M-09 — Broken import in a dead registry module.**
- Evidence: `lib/procurement-budgetary/po/gate-registry.ts:9,139` imports/re-exports `evaluateAuthorityMatrix` from `@/lib/auth/v2-authority`; that file exports only `evaluateV2Authority` (`lib/auth/v2-authority.ts:4`). `tsconfig.json` `include` does not cover `lib/procurement-budgetary/**`, so this is not currently typechecked.
- Verified: import target does not exist; module has no importers.
- Assumed: the module is dead rather than dynamically loaded.
- Concrete fix: delete the module or rename the import; add `lib/**/*.ts` to the typecheck scope once the rename is done.

**M-10 — Two idempotency helpers are unused; one is process-local.**
- Evidence: `lib/fintech/idempotency.ts:5-17` is an in-process `Map` with a 24h TTL and no tenant/scope dimension; `lib/api-utils.ts:131-149` defines Redis-backed `requireIdempotencyKey`/`completeIdempotency`. Repository search finds **no callers** of either. Real idempotency is achieved elsewhere by DB constraints/locks: `app/api/v2/grn/route.ts:66-91,284-293`, `prisma/schema.prisma:1420` (`@@unique([tenantId, referralIdempotencyKey])`), `app/api/v2/funding/order-assignment/route.ts:100-102,137`.
- Verified: dead helpers; no single monetary-mutation idempotency contract.
- Assumed: no untraced caller outside the repo.
- Concrete fix: delete `lib/fintech/idempotency.ts`; either wire `requireIdempotencyKey` into every money-mutating route or document DB uniqueness as the canonical idempotency mechanism and test it.

**M-11 — No push-notification integration in the mobile client.**
- Evidence: search of `mobile/` (excluding `node_modules`, native build dirs) finds no `expo-notifications`, token registration, or push handler. Mobile notifications are poll-based via `mobile/src/api/hovin.ts:359-364`; web has `app/api/v2/notifications/route.ts`.
- Verified: no push path in repository source.
- Assumed: push is intentionally deferred; `docs/hovin/*` may define it as later scope.
- Concrete fix: decide whether push is in pilot scope; if yes, add device-token registration, server-side tenant-scoped dispatch, and deep-link handling with evidence.

**M-12 — Deployment topology is contradictory.**
- Evidence: `ecosystem.config.js:1-15` (PM2, `cwd: /var/www/hotels-vendors`, standalone server, port 3000) vs `vercel.json:1-20` (Vercel build, `regions: ["fra1"]`, 30s functions) vs archived `AGENTS.md` "Deployment | Vercel" and `next.config.ts:1-3,45-47` (`output: "standalone"`, nginx-level cache comment).
- Verified: two incompatible runtime contracts in one repo.
- Assumed: PM2 is the current deployment (per the `deploy` skill description in the environment), but this audit did not verify a live deployment.
- Concrete fix: owner declares one production target; delete or clearly mark the other config as legacy; add a deployment smoke test that checks runtime, DB provider, and required env vars.

### MINOR

- **m-01** — `app/api/v2/orders/route.ts:96-106` performs the status write without a local `paymentGuaranteed` assertion; correctness currently depends on `lib/v2-order-actions.ts:5-10`. Verified; fix: assert the invariant inside the transaction as defence in depth.
- **m-02** — `mobile/src/api/hovin.ts:382-384` treats every non-`HovinApiError` as retryable, so a client bug can be silently queued offline. Verified; fix: allow-list network/status classes only.
- **m-03** — `next.config.ts:56-60` sets `Access-Control-Allow-Origin` to `process.env.NEXT_PUBLIC_APP_URL || ""`; empty origin when unset. Verified; fix: fail closed when the env var is absent.
- **m-04** — `lib/orders/queue.ts:57-60` loads the order by `id` without the job's `tenantId`, then mutates by `id` at `:117,175`; job payload carries `tenantId` (`lib/orders/queue.ts:28-33`) but does not constrain the write. Verified; fix: add `tenantId` to every worker lookup and `updateMany` predicate.
- **m-05** — `lib/orders/queue.ts:74-79` auto-approves from `evaluateAuthority` when `result.action === "AUTO_APPROVE"`, but `evaluateAuthority` returns `"APPROVE"` for built-in auto rules at `lib/auth/authority-matrix.ts:332-346` in some paths; consequence is unverified. Fix: align action enums and add a worker test.
- **m-06** — Working tree at audit HEAD contains a modified source file and six untracked `.mjs` scripts. Verified via `git status`; fix: commit or remove them before a release, never silently reconcile.

---

## 3. Remediation Batches

### Batch A — one grouped pass, no owner decision required (same ownership, same files)
1. **Governance single-writer pass:** B-01 + m-01 + m-05. Introduce one `evaluateAndMutateOrder` service, route `orders/route.ts`, `orders/queue.ts`, `order-assignment/route.ts` and GRN completion through it, align action enums, and add an invariant: no `Order.status` write outside that service.
2. **Audit-integrity pass:** B-02 + M-08. Replace all 29 direct `AuditLog` writes with `appendAuditEntry` (governed audit provenance), add the CI grep gate, run `verifyAuditChain()` as a preflight, and apply the approved `audit:read` grants through the admin endpoint. *(corrected 2026-12-15: B-02 is audit-provenance bypass, not a financial-ledger hash chain; 7 sites feed `linkProcurementAudit`.)*
3. **Status-vocabulary pass:** M-02. One `isEtaClear()` helper; update funding, orders, GRN, authority evaluators; one test matrix over `ACCEPTED`, `VALIDATED`, `PENDING`, `REJECTED`.
4. **Boundary/identity pass:** M-01 + M-07 + m-02 + m-04. Use `getActor()` in alerts, anonymize supplier on the ETA page, narrow retry classification, add `tenantId` to worker predicates.
5. **Money-boundary pass:** M-04 + M-10 + m-03. Delete the in-memory idempotency stub, adopt one decimal DTO helper, remove the 0.05 ledger fudge, fail closed on CORS origin.
6. **Static hygiene pass:** M-09 + m-06. Fix/delete the dead import, resolve untracked scripts.

### Batch B — require an explicit owner decision before implementation
| Decision | Owner | Findings gated |
|---|---|---|
| **D1: Which authority/guarantee implementation is canonical** (order-scoped `evaluateAuthority` vs `evaluateV2Authority` vs state machine) | Product + Security owner | B-01 |
| **D2: Fee rate, fee base and allocation order** — 2% × cash vs 1% × subtotal; whether the hub takes a cut before the funder; whether "Interest → HV fee → Principal" is live | Owner / CFO + Fintech architect | M-05 |
| **D3: API version of record** — v1 vs v2, and what happens to the 3 v1 routes | Platform owner | M-06 |
| **D4: Webhook scope for pilot** — Oliv/Paymob/Fawry/Instapay and G5 inventory receivers | Integration Lead + partner ops | M-03 |
| **D5: Push notifications in pilot scope?** | Product owner | M-11 |
| **D6: Production runtime** — PM2/VPS vs Vercel | Infrastructure owner | M-12 |
| **D7: Delegated-audit permission matrix by role** | Security owner | M-08 |
| **D8: ETA `VALIDATED` as a real production status from the provider** | Integration Lead (ETA sandbox evidence) | M-02 |

---

## 3b. Correction and implementation status (2026-12-15, post-audit)

**M-02 is a FALSE POSITIVE as stated.** `EtaStatus` is `PENDING | SUBMITTING |
ACCEPTED | REJECTED | RETRYING | MANUAL_RESOLUTION` — it has **no `VALIDATED`
member**. `VALIDATED` belongs to `Invoice.status`. The real defect was in
`lib/eta/validator.ts:21`, which required a status the database cannot store;
that rule was corrected to `["ACCEPTED"]` and its message updated. The live
gates requiring `etaStatus: "ACCEPTED"` were correct and were left unchanged.
A proposed change that added `VALIDATED` to `etaStatus` filters was reverted.

**G1–G11 / invoice-approval specification (verified 2026-12-15):** no G1–G11
rule list exists in the repository root `AGENTS.md` (2929 bytes; no G-rule
headings). No in-repo document specifies an invoice-approval workflow;
`docs/authority-matrix-spec.md` and `docs/design/hovin-product-features-rfc-2026-12-15.md`
explicitly record its absence. The archived backup
`/Users/Moatazi/.backups/hotels-vendors-new-preserved-archive-20261103/AGENTS.md`
is also 2929 bytes and contains no G1–G11 text (earlier claim that it did was
wrong; corrected above). AGENTS.md was left untouched until an approved G1–G11
source is provided.

**Implemented and verified in this repository (local only, not deployed):**
- M-01: `app/api/v2/alerts/route.ts` now uses `getActor()`, with a P0 assertion
  that the onboarding-only resolver is never called on an operational read.
- M-07: `app/(app)/eta-compliance/page.tsx` withholds supplier identity from
  hotel buyers until an invoice exists, matching `/api/v2/orders`.
- m-02: `isRetryableReceiptFailure` now allow-lists only 408/429/5xx, so a
  4xx client bug is not silently queued offline.
- m-03: CORS emits no `Access-Control-Allow-Origin` header when
  `NEXT_PUBLIC_APP_URL` is unset (fail closed).
- M-09: the broken `evaluateAuthorityMatrix` import in the dead gate registry
  is now aliased to the real `evaluateV2Authority` export.
- M-10: the unused in-process `lib/fintech/idempotency.ts` stub was deleted.
- m-01 (defence in depth): the live order PATCH path now asserts
  `paymentGuaranteed` before a money-bearing transition and includes the guard
  in the conditional `updateMany` predicate, so a concurrent revocation cannot
  commit on stale read state. This does not replace the full single-writer
  refactor.

**Pinning tests added (2026-12-15, commit `0513d808`, local only):** six fixes
that previously had no test now have red/green evidence (test failed against
the unfixed code, passed with the fix): `tests/p0/eta-compliance-counterparty.spec.ts`
(withholds supplier name until invoice exists; shows hotel name to supplier);
`tests/p0/mobile-receipt-retry.spec.ts` (queues transport/408/429/5xx; surfaces
4xx including 499 boundary, 500 queues); `tests/p0/next-config-cors.spec.ts`
(no `Access-Control-Allow-Origin` when `NEXT_PUBLIC_APP_URL` unset; exact
origin when set); `tests/p0/gate-registry-import.spec.ts` (module loads;
`evaluateAuthorityMatrix` alias resolves; `ZeeGate.id` present);
`tests/p0/order-guarantee-guard.spec.ts` (pre-check rejects missing guarantee;
conditional write carries `paymentGuaranteed:true` so concurrent revocation
cannot commit). The alerts resolver test (`tests/p0/alerts-contract.spec.ts`)
was also confirmed red when the route was swapped back to `getOnboardingActor`.

Verification after these changes: `tsc` exit 0; 224 files / 1116 tests pass;
`npm run build` exit 0; palette guard PASS; built-release PASS.

**Deferred, with reason (not silently dropped):**
- **B-01 full single-writer refactor** — needs the D1 owner decision on which
  evaluator is canonical and contract tests over every `Order.status` writer.
  I provisionally treat `evaluateAuthority` (G3, DB-driven, hard gates) as
  canonical; `evaluateV2Authority` is a strictly weaker subset. The route now
  has defence-in-depth but still calls the weaker evaluator.
- **B-02 audit-provenance bypass** *(corrected 2026-12-15; original "hash chain / network ledger" framing withdrawn)* — converting 29 direct `auditLog.create` writes in 16 files requires per-site transaction handling and result-id adaptation (7 sites pass the row id to `linkProcurementAudit` for audit provenance; none feed a financial-ledger hash chain). A mechanical rewrite without per-site tests risks a financial-evidence regression; it needs its own dedicated pass.
- **M-04, M-05, M-06, M-08, M-03, M-11, M-12** — respectively need a money DTO
  boundary pass, the D2 fee decision, the D3 version decision, the D7 role
  matrix, the D4 webhook scope, the D5 push decision, and the D6 runtime
  decision. None were faked or partially implemented.

## 4. NOT ASSESSED Scope and Residual Risk

**NOT ASSESSED (no claim made):**
- Live runtime behaviour, database contents, Clerk tenant claims, environment values, or network reachability. No server was started, no requests were sent, no migration or seed was run, and no secret was read or printed.
- Visual/design-lock compliance at 1440/390. The mandated input `docs/design/homepage-design-audit-2026-12-15.md` records 4 P0 defects at `446b16a7`, but HEAD `a1cac9ca` includes the approved S1–S8 homepage slices; whether those defects persist was **not re-measured**. No colour, token or theme change was made or recommended.
- Correctness of external ETA, Oliv, Paymob, Fawry, Instapay, ScrapeGraph, ERP/Microsoft connectors against their live APIs — only repository code and local contracts were inspected.
- Full WhatsApp privacy walkthrough (`WIRING.md:32-39`) beyond confirming adapters exist; no message payload was exhaustively traced.
- Test execution. 245 `*.spec.ts` files exist, but tests were not run; `tests/unit/payment-guarantee-gate.spec.ts:6-18` tests `evaluatePaymentGuaranteeGate`, which this audit found has no live caller — passing tests would not prove enforcement.
- `mobile/ios`, `mobile/android`, native build configuration, and the Sentry/CSP runtime chain beyond static config reading.
- The exact HEAD state of the audit source files at `446b16a7` vs `a1cac9ca`: the mandate documents were authored at the former; this audit read them as provided and traced code at the latter.

**Residual risk after the proposed batches:** even with Batch A complete, production readiness still depends on D1–D8, a real ETA signing bridge (`lib/eta/client.ts:160-165`), live funder credentials (`lib/payments/oliv/index.ts:26-29`), a verified append-only DB trigger, and runtime evidence from a closed pilot. Documentation presence, type existence, and green CI are not proof of production behaviour — this report deliberately does not treat them as such.
