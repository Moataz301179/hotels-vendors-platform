# HV AI Solver Layer — Engineering Spec Handover

**Status:** SPEC — shadow-mode planning doc. Batch 1 was implemented 2026-11-21 under the owner's explicit "start execution immediately" instruction (recorded in `HANDOVER.md`); B2–B5 remain unbuilt and still require their decision points (R1–R5). This doc itself is not an authorization to build.
**Document:** `docs/handovers/hv-solver-layer.md` (new Solver-Layer build)
**Owner role:** Solver Layer
**Date:** Fri Nov 20 2026
**Basis (verified):** staging/5-code-stack-onboarding-coverage-operating_category @ `389f1d3d` — "fix(assistant): use installed local LLM and tolerate cold start". Repo tree carries uncommitted changes; this spec does not assume they are committed.
**Guardrails:** AGENTS.md G1–G11 (tenant isolation, RBAC, directory enforcement), G14, G15 (shadow-mode acceptance: `INFERENCE` labels, auditor verdicts, zero unintended writes); `docs/handovers/hv-dna-layer.md` (approved 2026-11-20 DNA); `docs/adr/0002-procurement-decision-plane.md` (recommend-only; no settlement initiation); Rules — factoring gate `lib/fintech/factoring-gate.ts`, dual-price engine `lib/fintech/dual-price-engine.ts`.
**Lineage:** predecessor AI Inventory & Cashflow Layer spec at the same path (`docs/handovers/hv-inventory-cashflow-layer.md`); this document is the new Solver-Layer spec of record for this layer.

---

## 0. DNA Alignment — supplier-neutral (verified)

The solver layer must be **supplier-neutral** per the approved DNA DNA (`hv-dna-layer.md`): "HotelsVendors is the neutral four-sided procurement network that turns hotel demand into settled goods: hotels discover goods anonymously in the catalogue and buy through a sealed, anonymous RFQ; suppliers list fixed prices; logistics fulfils on shared routes; funders inject liquidity." DNA DNA: "zero supplier-identity exposure before the disclosure gate."

Concretely, every artifact this layer emits (publisher matrix sheets, `dimension_category`, `dimension_config`, `dump_full_inventory`, the 4 stream replays, observer metrics) must:

- Contain no supplier identity — no `Supplier.name` / `Supplier.legalName` / `Supplier.taxId` (`prisma/schema.prisma:454-520`; `taxId @unique` at :458).
- Reference suppliers only by stable anonymous keys — `(tenantId, supplierId)` cuid.
- Contain no hotel identity — the journal/dump is tenant-level; no `Hotel.name` / `Hotel.taxId` in rows.
- Never emit vendor-bound fields like `Invoice.etaUuid` (`prisma/schema.prisma:1008`); the UUID is a network UUID, not vendor identity.
- Not surface scraped/unverified offers (see S1) — scraped offers are never bindable, so they must never appear as solver matches.

Company rules already restrict scraping: `company/overview.md:31-33` — "Never scrapes suppliers. Catalog only with permission" and "Never shows supplier cash price to hotel."

Six DNA categories (verified, `company/overview.md:39`): **F&B, Housekeeping, Engineering, Stewarding, Front Office (Cards & Lockers), FF&E / OS&E.** Note the distinction (verified): `Product.category` is the data-model enum with 5 values (`prisma/schema.prisma:3193-3199`); the 6 DNA categories are the network's operational taxonomy. The category product matrix (Batch 2) and `dimension_category` are keyed on the 6 DNA categories; category-set confirmation with the owner is decision point R1/R2 territory.

Solver scope: recommend-only — supplier-neutral matrix matches, cost-reduction vs. baseline, and alerts (DNA DNA: "recommend-only; no settlement initiation" — `docs/adr/0002-procurement-decision-plane.md`). No writes to live orders (G6; ADR-0002).

---

## 1. System Invariant Summary

### S1 — Supplier verification invariant (verified)

A product is **bindable** only where:

- `Supplier.isVerified = true`, `Supplier.status = 'ACTIVE'`, `Supplier.deletedAt IS NULL` (`prisma/schema.prisma:454-520`).
- Reached through `Product { tenantId: T, category: C, sku: S, supplierId: Supplier }` — exact resolution pattern: `app/api/v2/rfq/match/route.ts:64` and `app/api/v2/rfq/match/products/route.ts:20` (verified).
- Scraped offers (`Product.source ∈ {ECOMMERCE, DROPSHIP, FIXTURE}`, `status = DRAFT`, supplier stub unverified) are **never bindable** — per `lib/catalog/firecrawl-import.ts:6-11` (verified).

Solver queries must apply this same filter everywhere (regression test — R-B8).

### S2 — Reconciliation invariant (verified)

Solver consumption estimates must reconcile against `InventoryReconciliation` + `ReconciliationLineItem`: `beginningQuantity, endingQuantity, receivedQuantity, consumedQuantity, wasteQuantity, varianceQuantity, varianceReason, unitCost, totalValue` (`prisma/schema.prisma:4106-4126`, predecessor-verified). Inputs: `Product.avgDailyUsage`, `InventorySnapshot.occupancyRate`, `InventorySnapshot.consumptionRate`, `InventorySnapshot.projectedDays` (`prisma/schema.prisma:1697-1713`). Variance outside `ToleranceRule` — per-`(tenantId, category)`: `weightTolBps` default 200, `countTolBps` default 0, `priceTolBps` default 0, `minExpiryDays?` (`prisma/schema.prisma:5352-5366`) — raises an alert path.

### S3 — Reconstruct-with-integrity invariant (verified + assumed metric)

- The **reconstructor** replays all writes (`Supplier`, `Product`, `EvidenceRecord`, …) in order; the end-state hash over (ids, values, `updatedAt`) must equal the dump hash; mismatch → abort + alert (`HV_SOLVER_RECONSTRUCT_MISMATCH` — alert name assumed).
- The reconstructor maintains a **checkpoint** (`DumpLedger` row: `{runId, fromCheckpointId, checkpointId, integrityHash, rowsCount, createdAt}`) — the replayer's base for "replay from checkpoint" (§B3.4, §B4).
- SLO (assumed, predecessor re-verified): reconstructor completes in ≤1 s when run on the weekly schedule (the "verify 1s/week" goal).

### S4 — Job queue 4-squad invariant (verified)

All solver-layer jobs — daily dump, reconstructor, stream replayer variants, observer — route to the BullMQ **squad queues: growth, operations, intelligence, execution** (AGENTS.md Job Queue row; corroborated by `prisma/seed-extended.ts:343` — `squad: "growth"`; `lib/queues/dead-letter.ts:58`).

Routing table:

| Job | Squad queue |
|---|---|
| `dump_full_inventory` (daily) | growth |
| Reconstructor | operations |
| Stream replayer variants | intelligence |
| CloudFunctions observer | execution |

Every job carries tenant scoping + advisory locks; observer is serverless (§B5.3).

### S5 — Cloud-optimized R-class invariant (assumed)

Replay/observer/reconstructor jobs execute on cloud R-class cells (`STACK_CELLS=12`, §B5.2) — never dev/local. Assumption — monitor cell-type; flag drift in the observer.

### S6 — Supplier-neutral DNA invariant (new agentic gates)

- Every artifact in §0 must be anonymity-clean. Regression test: `dump_full_inventory` output + reconstructor output contain zero `Supplier.name`/`legalName`/`taxId`; alert `HV_SOLVER_ANONYMITY_DRIFT` if breached (R-N1).
- DNA "every day that DNA is discovered not be snap is a regression; every DNA regression is prevented by agentic gates" — the gates are: the integrity check (S3), the anonymity regression test (B5 pass gates), the shadow-mode acceptance test (G15, §6).

### S7 — Factoring-gate invariant on `FunderReadinessCheck` (verified)

- The gate fires when `FunderReadinessCheck.status → RESULT_RECORDED` and `resultStatus` is set ("completed") (`prisma/schema.prisma:2551-2612` — status :2585, resultStatus :2592).
- Decision path: `evaluateFactoringGate` / `persistDualPriceDecision` (`lib/fintech/factoring-gate.ts:75, 142`); 12% default buffer (`lib/fintech/dual-price-engine.ts:27` — `BUFFER_DEFAULT_RATE_BPS = 1_200`); resolved buffer < 8% blocks factoring (`lib/fintech/factoring-gate.ts:14`).
- Released → binds only products passing S1; blocked → reason logged.
- Every outcome is hash-chain audited via `appendAuditEntry` — `FACTORING_RELEASED` / `FACTORING_BLOCKED` (`lib/audit/tamper-proof`) — "Every outcome is hash-chain audited. No gate result is a payment itself" (`lib/fintech/factoring-gate.ts:19-20`).

**Factoring-gate scenario matrix (verified — the fail-closed scenario set):**

| Scenario | Outcome |
|---|---|
| Cash-only quote | Never factors (no buffer) |
| Credit-only quote | Converted at 12% default buffer; supplier confirmation required |
| Resolved buffer < 8% | Blocked — "If the resolved buffer < 8%, block factoring entirely" (`lib/fintech/factoring-gate.ts:14`) |
| ETA UUID missing | Blocked — "No ETA UUID bound — ETA clearance required before factoring." (:90-92) |
| ETA status not ACCEPTED | Blocked — "ETA status is not ACCEPTED — e-invoice clearance required before factoring." (:94-97) |
| Credit facility not ACTIVE | Blocked — "Credit facility status is …" (:98-100) |
| Invoice already factored | Blocked — "one ETA UUID factors once, with one funder" (:102-105) |
| Double-financing attempt | Blocked (`alreadyFactorized` guard) |

---

## 2. Build Plan — Five Batches (each with pass gates)

Total: **13 calendar days** — Batch 1: 1, Batch 2: 3, Batch 3: 2, Batch 4: 3, Batch 5: 4.

### Batch 1 (Day 1, ~1 day) — Proof fixtures + publisher log keys + factoring-gate integration

1. **Seed data (proof fixtures): 10 rows per each of the 6 categories** — 60 rows (F&B, Housekeeping, Engineering, Stewarding, Front Office (Cards & Lockers), FF&E / OS&E). Each row: `{tenantId, category, sku, name, supplier, capacity, cost, flags}` — supplier as verified subset + unverified-stub subset, capacity, cost (Decimal(12,2)), and the Batch 2 matrix fields. Idempotent seed: write-once across reruns.
2. **Publisher log keys (new):** table `PublisherLogKey { tenantId, category, sku, publisherSlug, keyHash, rowHash, createdAt }`; key = `tenantId|category|sku|publisherSlug` (hashed for storage), **advisory lock on insert** (Prisma advisory lock or unique constraint) with `rowHash` uniqueness backstop.
   - **Pass gate B1a:** seed idempotent across reruns; no duplicate publisher log keys; tenant isolation assertions pass.
3. **Factoring-gate integration (verified fields only):** hook on `FunderReadinessCheck` transitions — `status → RESULT_RECORDED` + `resultStatus` set → run `evaluateFactoringGate` + `persistDualPriceDecision`. Gate against FunderReadinessCheck completed transitions; released decisions bind only products passing S1; blocked with reason otherwise; `FACTORING_RELEASED`/`FACTORING_BLOCKED` audit entries recorded.
   - **Verified gap (R-B1):** `FunderReadinessRow` is **absent** — zero repo matches (verified). B1 migration adds it; or gate on `FunderReadinessCheck` as-is (R2 decision point).
   - **Pass gate B1b:** released/blocked decisions as above; audit entries present; unit tests pass (§6).
4. **Pass gates B1:** B1a + B1b + priority-rule unit tests + cost-math unit tests (§6).

### Batch 2 (3 days) — Category product matrix sheets (10 rows + 10 items per category)

1. **Publisher rows sheets + publisher items sheets** for the category product matrix. Per category: 10 publisher-row sheets + 10 publisher-item sheets (the `category product matrix` sheets across the 6 DNA categories).
2. **Matrix fields** (per sheet row):
   - `supplier`: `Supplier.legalName` / `name` + verified `Supplier.taxId` (`prisma/schema.prisma:454-520`; `taxId @unique` :458).
   - `product`: `Product.sku` (globally unique) + `Product.id` (`prisma/schema.prisma:561-628`).
   - `capacity`: `Product.stockQuantity` (fallback `SupplierStock.quantity`).
   - `cost`: `Product.unitPrice` / `basePrice` (Decimal(12,2)).
   - `ETA-tax-id`: `Invoice.etaUuid` + `Supplier.taxId` (cross-field — flag for Integration Lead).
   - `row-hash`: SHA-256 over the sheet row (matches `rawEvidenceHash` pattern, `prisma/schema.prisma:4685`).
   - `offer-serial`: **new column/model required** (no `offerSerial`/`OfferSerial` in repo — verified); unique per `(tenantId, category, product)`.
3. **Import endpoint (new):** `POST /api/v2/inventory/publishers/{slug}/items` — endpoint does not exist yet (verified; `app/api/v2/inventory/` has only `counts/` routes). Idempotent by `rowHash`; publisher log key lock (B1a). Per conventions: Zod validation (G11), RBAC (role code per existing product routes / Authority Matrix), tenant scoping on every query (G1); routes live under `api/v2` here — G9 exemption decision needed before build (R-B7).
4. **Pass gate B2:** matrix written and idempotent by `rowHash`; `offer-serial` unique per `(tenantId, category, product)`; binding honors S1 (verified suppliers bindable; scraped/DRAFT not); endpoint passes Zod + RBAC + tenant-scope tests (§6).

### Batch 3 (2 days) — Dimension store + daily dump + reconstructor + replayer seeded

1. **Dimension database (new store; no `Dimension*` models — verified):**
   - `dimension_category` — **10 rows**: 6 DNA categories (ranks 0–5) + 4 operational sub-dimension rows (ranks 6–9; reserved for future solver sub-dimensions).
   - `dimension_config` — keyed by **rank**: `{ dimensionRank, category, weightTolBps, countTolBps, priceTolBps, minExpiryDays, cheatSheetTemplate }` — "all cheat sheet templates" = parameterized cheat sheet per rank; reuses `ToleranceRule` values by default (verified).
2. **Daily full state dump:** `dump_full_inventory` — endpoint + scheduled entry. **SLO:** reconstructor completes in ≤1s on weekly schedule (assumed, re-verified).
3. **Reconstructor with integrity check:** §S3. Replays all writes in order; end-state hash must equal dump hash; mismatch → abort + alert.
4. **Replayer seeded from the full dump:** replay-from-dump mode; deterministic — replaying from the dump yields the same state. Plus the **reconstructor checkpoint** (`DumpLedger`) used by stream replayer variants (§B4).
5. **Pass gate B3:** weekly dump runs with integrity hash match; reconstructor from empty state == dump (hash equality); replayer == direct reconstruct (A/B); DNA anonymity green (S6).

### Batch 4 (3 days) — Stream replayer variants

4 variants: **`past-day`, `past-week`, `past-3-days`, `past-month`** — replay only trailing-window events from the reconstructor checkpoint (idempotent, deduped pipeline — same engine as §B3.4).

- **Pass gate B4:** each variant completes well under the daily batch cost (≤10% — observer cap); final state == direct reconstruct; events outside the window excluded; idempotent re-run.

### Batch 5 (4 days) — Cheap-but-reliable cron + 12 stack cells + CloudFunctions observer + dashboard behind flag

1. **Cheap-but-reliable cron:** single cron entry → `dump_full_inventory` daily; retry with backoff (1s → 2s → 4s … capped); circuit breaker on repeated failure; **fails closed** (alert `HV_SOLVER_DUMP_MISSED` on missed dump).
2. **12 stack cells:** `STACK_CELLS=12` — worker cells for the replay variants + observer; each cell has its own idempotency key (`{cellId, jobType, windowStart, windowEnd, runId}`) + advisory lock (S4).
3. **CloudFunctions observer:** weekly serverless verification — dump latency ≤1s, reconstructor integrity match, replayer divergence = 0, cost ≤10% (§3); emits metrics; alerts on breach (`HV_SOLVER_COST_CAP_BREACH`).
4. **Dashboard behind flag:** solver dashboard (recommend-only: supplier-neutral matches, cost-reduction vs baseline, alerts) behind `HV_SOLVER_DASHBOARD_FLAG` (default **off**). Solver output INFERENCE-labelled, non-mutating (G6; ADR-0002). G9 exemption needed before build (R-B7).
5. **Pass gate B5:** observer green in staging for 1 week; cost cap measured (§3); dashboard flag off by default; ADR-0002 shadow-mode acceptance green (§6).

---

## 3. Cost-Reduction Goal

- **Every replayer / observer uses ≤ 10% compute of the daily batch.** Concretely: the full dump is the only O(N) job; all 4 stream variants and the observer do O(window) work each. Measured in the weekly observer as `cost(observer + 4 variants) / cost(daily batch) ≤ 0.10`; alert `HV_SOLVER_COST_CAP_BREACH` on breach.
- **"Inventors make more jobs as we go"** — as inventory grows, incremental replay jobs grow, but per-job cost stays constant (window-bounded). Track in observer metrics (R-B11).
- Variant + observer per-job duration stays within the 10% budget under growth; the daily dump absorbs catalog growth.

---

## 4. B241 Phase-5 Requirements

B241 — **no repo match (verified)**; assumed to be a phase/batch id from the requesting team. "Phase-5 was a cost-reduction via tool use, plus diminished, verification, precarity, explosive break-point cycles" — things noted done at the high-end decision points, quality gates, and dimensions store for optimization. Mapped to this spec:

| B241 element | Where it lands in this spec |
|---|---|
| cost-reduction via tool use | §3 (10% observer/replayer compute cap) + §2/B5 (cheap-but-reliable cron) |
| diminished | B3 — dimension store + rank-based cheat sheets reduce solver compute per dimension |
| verification | B3 — reconstructor integrity check + §6 G15 shadow-mode acceptance (`INFERENCE` labels, auditor verdicts, zero unintended writes) |
| precarity | §1.1 fail-closed gates — never bind without verified supplier/evidence; observer alert `HV_SOLVER_RECONSTRUCT_MISMATCH`; B4 divergence alerts |
| explosive break-point cycles | B4 — bounded replay windows (past-day/week/3-day/month), idempotency, retry budgets, divergence alerts |

**High-end decision points (assumed; each records decision + evidence per the ADR-0002 pattern):**

- **R1:** finalize dump API + integrity scheme (B3).
- **R2:** publish `offer-serial` + `ETA-tax-id` usage — clarify "cloud=R.java" with Integration Lead (template identifier assumption).
- **R3:** dimension store + rank config (B3) — cheat sheet template per rank.
- **R4:** shadow-mode go/no-go (G15).
- **R5:** dashboard flag go/no-go (G9 exemption).

---

## 5. Known Risks & Risks Register

Input "no bar by force, scenario, config paths, percentages, and risks register" interpreted as follows:

- **"no bar by force"** → R-B4 — gates must be able to block by default; the observer is metric-only today (assumed incomplete), so a hard-fail option on `dump_full_inventory` is added at build.
- **"scenario"** → (a) the factoring-gate fail-closed scenario matrix — S7 (cash-only never factors; credit-only converts at 12% with supplier confirmation; buffer < 8% blocks; ETA missing/not-ACCEPTED/facility-not-ACTIVE/already-factored/double-financing all block); (b) the stream-window scenarios — B4 (`past-day`, `past-week`, `past-3-days`, `past-month`); (c) observer divergence scenarios — alerts `HV_SOLVER_COST_CAP_BREACH`, `HV_SOLVER_RECONSTRUCT_MISMATCH`, `HV_SOLVER_ANONYMITY_DRIFT`.
- **"config paths"** → R-B5 — `dimension_config`, publisher slug, tolerances have no in-repo spec; canonicalized in R2, pinned as constants, changes via migration + flag.
- **"percentages"** → R-B6 — 10% observer/replayer cap, 12%/8% buffers are policy values; locked; sign-off on change.
- **"risks register"** → §5 table (R-B1…R-N4).

Verified (V) vs. assumed (A) marked per row.

| # | Risk | Status | Mitigation |
|---|---|---|---|
| R-B1 | `FunderReadinessRow` absent — Batch 1 assumes it | V (absent) | B0/B1 migration; or gate on `FunderReadinessCheck` as-is |
| R-B2 | "Related Medium Problems" — no repo match | V (not found) | Confirm category set with owner at R1/R2 |
| R-B3 | "B241" — no repo match | V (not found) | No B241 refs in this spec |
| R-B4 | "Bar by force" — gates must block by default; observer is metric-only today | A (incomplete today) | Add hard-fail option to `dump_full_inventory`; observer divergence alerts |
| R-B5 | Config path drift — `dimension_config`, publisher slug, tolerances have no in-repo spec | V (absent) | Canonicalize in R2; pin as constants; changes via migration + flag |
| R-B6 | Percentage tuning — 10% cap, 12%/8% buffers are policy values; silent drift changes behavior | V (`lib/fintech/dual-price-engine.ts:27`) | Lock buffer constants; changes require decision-point sign-off |
| R-B7 | G9 dashboard — new API routes must be under `api/v1`; solver must stay recommend-only | V (G9, ADR-0002) | Exempt via R5; never mutate; label `INFERENCE` |
| R-B8 | Scraped offers could bind by accident (S1 priority rule — verified firecrawl DRAFT + unverified) | V (firecrawl-import) | Same filter as rfq routes in all solver queries; regression test (§6) |
| R-B9 | `/api/v2/inventory/publishers/{slug}/items` doesn't exist; new surface needs Zod+RBAC+tenant scope | V (absent) | B2 pass gate: implement + tests per conventions |
| R-B10 | "cloud=R.java" — unresolved template identifier | A (unverified) | Clarify with Integration Lead (R2) |
| R-B11 | Replay/dump scale with catalog size — unverified at scale | A (assumed) | Observer metrics monitoring; budget in observer |
| R-N1 | Supplier-neutrality drift — anonymity in solver artifacts | A (new) | Anonymity regression test per B5 pass gates; observer alerts (§6, S6) |
| R-N2 | Squad-queue misrouting — replay/dump/observer must use growth/operations/intelligence/execution | A (new) | Routing table (S4); drift test in B5 |
| R-N3 | Dimension store drift vs. DNA categories (6 vs. 5-enum) | A (new) | DNA-drift regression test at B3; R1 category-set confirmation |
| R-N4 | R-class availability — cloud cells for observer/stack cells | A (new) | Monitor cell-type execution; alert on observer cell drift |

---

## 6. Test Plan

No test framework exists in the repo (verified: "Testing is currently nonexistent" — AGENTS.md). The framework owner must add/update tooling commands per AGENTS.md when adding tests.

### Unit (per batch, added in the batch)

- **B1 — Priority rules (S1):** for `(tenantId, category, sku)` — verified supplier → bindable; ECOMMERCE/DRAFT scraped → not bindable. Mirrors `app/api/v2/rfq/match/route.ts:64`.
- **B1 — Cost math:** `resolveDualPrice` / `decideAutomation` — cash-only; credit-converted (confirmed); resolved buffer < 8% blocked; cash-only never factors; ETA required.
- **B1 — Publisher log keys:** duplicate insert rejected (advisory lock); re-run idempotent; tenant isolation.
- **B2 — Publisher API:** idempotent by `rowHash`; `offer-serial` unique per (tenantId, category); anonymity (no name/legalName/taxId in output).
- **B2 — Factoring gate on `FunderReadinessCheck`:** released only for S1-passing products; blocked with reason otherwise; `FACTORING_RELEASED/BLOCKED` audit present.
- **B3 — Dimension config:** every rank has a cheat sheet template; config values within `ToleranceRule` tolerance.
- **B3 — Integrity check:** reconstructor from empty state == dump (hash equality); dump runs weekly with integrity hash match.
- **B3 — DNA anonymity:** no supplier identity in dump/reconstructor output (S6).
- **B4 — Stream variants:** final state == direct reconstruct; outside-window events excluded; re-run idempotent; cost ≤ 10% of daily batch.
- **B5 — Recommender queries:** supplier-neutrality filter (S1) on every solver query; `HV_SOLVER_ANONYMITY_DRIFT` alerts fire on violation (R-N1).

### Integration (G1 tenant isolation)

- Every solver query includes `tenantId` (assert via query inspection or tenant-swap test); replay/dump/observer run under tenant-scoped filters (G1, S4).
- Dump → wipe state → reconstructor → hash equality (B3).
- Stream variants: final state == direct reconstruct; idempotent (B4).

### Acceptance (per batch pass gates)

- **B1:** B1a (publisher log keys) + B1b (factoring gate) green; seed fixtures written once.
- **B2:** matrix idempotent by `rowHash`; `offer-serial` unique; publisher API passes Zod + RBAC + tenant-scope tests.
- **B3:** dump integrity hash match weekly; reconstructor == dump; replayer == reconstruct; DNA anonymity green.
- **B4:** 4 variants within cost cap; final state == reconstruct; idempotent.
- **B5:** observer green in staging 1 week; cost ≤ 10%; dashboard flag off by default; ADR-0002 shadow-mode acceptance green.

### Shadow-mode acceptance (G15, B5)

- Solver outputs recorded as `INFERENCE`; auditor verdicts recorded; zero unintended writes (no mutations to `Product` / `Supplier` / `Invoice`).
- Shadow run on real tenant data in staging; **no** mutations; ledger match rate monitored.

### Cost-cap measurements (B5, §3)

- Weekly: `cost(observer + 4 variants) ≤ 10% × cost(daily batch)`; alert `HV_SOLVER_COST_CAP_BREACH` on breach.
- Per-job cost constant under inventory growth (window-bounded); measured by variant job duration in observer metrics.

---

## Appendix A — New file map (planned)

| Path | Content | Batch |
|---|---|---|
| `lib/inventory/publisher/log-keys.ts` | Publisher log key + advisory lock (S4) | B1 |
| `lib/inventory/publisher/publisher-api.ts` | `POST /api/v2/inventory/publishers/{slug}/items` — idempotent by `rowHash` | B2 |
| `lib/inventory/matrix/seed.ts` | 10-row × 6-category proof fixtures | B1 |
| `lib/inventory/dimension/store.ts` | `dimension_category`, `dimension_config` reads/writes | B3 |
| `lib/inventory/dump/dump-full-inventory.ts` | Daily full state dump + scheduled entry | B3 |
| `lib/inventory/dump/reconstructor.ts` | Replay all writes; integrity hash; abort + alert on mismatch | B3 |
| `lib/inventory/replay/replayer.ts` | Replayer seeded from full dump + 4 stream variants | B3/B4 |
| `lib/inventory/factoring-gate-integration/` | Hook to `FunderReadinessCheck` transitions | B1 |
| `app/api/v2/inventory/publishers/[slug]/items/route.ts` | Publisher items import | B2 |
| `app/api/v2/inventory/dump-full-inventory/route.ts` | Daily dump API | B3 |
| `scripts/observer/` | Weekly serverless verification (S4) | B5 |
| `prisma/schema.prisma` | New models: `PublisherLogKey`, `PublisherItem`, `OfferSerial` (or `Product.offerSerial` column); `DimensionCategory`, `DimensionConfig`, `DumpLedger` | B1/B2/B3 |

## Appendix B — Decision-point register (R1–R5)

| ID | Decision point | Evidence to record |
|---|---|---|
| R1 | Finalize dump API + integrity scheme | B3 pass gates (§6 acceptance) |
| R2 | Publish `offer-serial` + `ETA-tax-id` usage; clarify "cloud=R.java" with Integration Lead | B2 matrix schema |
| R3 | Dimension store + rank config (all cheat sheet templates) | B3 pass gates (§6 dimension config tests) |
| R4 | Shadow-mode go/no-go (G15) | B5 pass gates (§6 shadow-mode acceptance) |
| R5 | Dashboard flag go/no-go (G9 exemption) | B5 pass gates (§6 dashboard) |
