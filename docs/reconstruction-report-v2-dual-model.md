# HotelsVendors Reconstruction Blueprint — Dual-Model V2

> Basis: `docs/debate-v2-dual-model-premise.md`, `docs/debate-v2-round0-intake.md`, `docs/debate-v2-round2-executive-rebuttal.md`, `docs/debate-v2-round3-cross-examination.md`, `docs/debate-v2-round4-final-verdicts.md` (Round 5, dual-model V2 re-run). The voided single-RFQ debate in `docs/debate-archive/2026-11-20-single-rfq-premise/` is process history only and is **not** cited as findings. Direct repository inspection was performed read-only at branch `staging/5-code-stack-onboarding-coverage-operating-category`, HEAD `389f1d3d`, working tree ahead 5 with untracked debate/ADR/design docs. No files were created, edited or deleted by the architect; no code was implemented; no deployment was triggered. All claim IDs below are `D2-` IDs.

## 1. Core model

**What the two lanes actually are** (owner-premise §1, accepted as a hypothesis, never as evidence):

| | Lane A — sealed anonymous RFQ | Lane B — known-supplier direct sourcing |
|---|---|---|
| Buyer view | Supplier-neutral requirement; identity withheld until authorised execution/invoicing | Supplier-owned website/catalogue; identity intentional **only at the supplier-owned listing** |
| Commercial data | Source URL, stock, binding offer, cost/private terms gated | Public listing only; provenance and rights reviewed; never presented as an HV binding offer |
| HV role | Neutral sourcing and governance layer | Coordinator/orchestrator of partner funder execution; intended "genuine data engine" |
| Funding | Referral only (`chv000`); partner owns underwriting | Same partner bridge, positioned as the core transaction path |
| Evidence | ETA-gated invoice, hash-linked execution trail | Same ETA conditions plus provenance-reviewed website data |

In both lanes, source URLs, stock, binding offers, cost/private commercial data, TRN/bank/contact fields, ETA tokens/eSeal/signer material, and any funder-visible payload beyond a minimal consented field-whitelisted snapshot remain gated. Lane B unlocks supplier **identity only**, and only at the supplier-owned listing.

**Why this is a hypothesis and not a strategy:** the final verdict is **REJECTED as presently constituted** (Round 4 §5). The premise relocates defects into Lane B rather than resolving them. There is no lawful catalogue (G01/G04/D02/D09/M14/M15/M35), no provisioned funder and no live ETA rail (A06/E26/A28), no ETA legal role (M34/S27), an unsigned disclosure amendment (S28), an allow-all Authority Matrix (S08/S09), credentials and PII in funder URLs (S05/S06), zero encryption-at-rest callers (S16), ETA in the browser CSP (S15/A12), zero chargeable revenue (E08 state + E19), defeated uniqueness (M03–M07/M29/D03–D05), and no moat or repeat behaviour (D01/D13/D15/D17/D28 rejected). CEO's signed position: "the dual-model pivot is a hypothesis, not a strategy." Nothing in the survivor set validates Lane B, monetization, governance, moat or repeat behaviour (Round 3 §3).

**PREMISE ELEMENTS NON-COMPLIANT TODAY — CRO list of 8 (Round 2 §2, absolute veto, no override):**

1. **Lane-B identity disclosure** — S28 unsigned (`CONTEXT.md:23` still Lane-A-only), S01 active disclosure, S03 banned copy ships EN+AR (`i18n/dictionaries.ts:82`).
2. **"URLs/source/stock gated in both lanes"** — S05/S06 (funder URL leakage), S02 (latent compare drawer).
3. **"Partner funder bridge as core path"** — S07 (`CHV000` copy vs `PARTNER_ID='HOTELSVENDORS_GLOBAL_001'`), S26/S27, S05/S06; no facility, only a referral code.
4. **"ETA-gated, hash-linked trail"** — S15 G4 breach, S10 unscheduled verifier, A21 only one DB append-only table.
5. **"Authority Matrix governs mutations"** — S08 unconditional `{ allowed: true }` (`lib/auth/authority-matrix.ts:672-674`), S09 override bypasses hash chain/tenant check.
6. **Tenant isolation** — S11 unscoped tenant-owned reads, S12 35/~105–106 routes with `requirePermission`, A25.
7. **"PII encrypted at rest"** — S16 zero callers of AES-256-GCM.
8. **"Genuine data engine"** — no rights/provenance clearance (M14/M15/M35, D02/D09/A19).

## 2. Validation

- **203 claim IDs** (D32 + G20 + S29 + A33 + C27 + E27 + M35). Earlier "193" was a miscount (Round 4 preamble).
- **Final: 100 VALIDATED / 10 CONDITIONAL / 93 REJECTED.** VALIDATED split: blocker 50 · constraint 41 · control 6 · capability 3.
- **Final business-model verdict: REJECTED as presently constituted** (Round 2 §6, Round 3 §6, Round 4 §5). Reconstruction starts from the **validated blocker backlog**, not from a buildable business case.
- **No load-bearing positive capability survives** (Round 3 §1 fault line 4). The 3 capabilities are narrow and non-load-bearing: A15 (PostgreSQL/Prisma authoritative), A01 (distinct sealed-RFQ path, caveated by S01), A02/A03 (intake/provenance gate **design/intent only**). G01's 8 URLs are a candidate list, not permissioned supply.
- **No repeat behaviour in either lane:** Lane-A ≥3 responders and ≥2 repeat orders unevidenced (D13 REJ); Lane B has no demand-side network effect and public supplier sites are non-rival (D14); the data-flywheel claim is contradicted by D11/A24 and rejected as D28. Any "≥2 repeat orders" floor is REJECTED (G09).
- **Uniqueness defeated on every front:** local vendors bundle hotel supply (M03/D03), Horeca Star and One Order already distribute with financing (M04), local supplier websites publish HORECA catalogues (M05), MaxAB-Wasoko capability verified (M06/D04), FutureLog sells hospitality P2P with approvals/inventory/invoices/e-invoicing (M07/D05), and no source proves HV is unique (M29).
- **No moat:** 15/100 score unreproduced with no named reproducers (D01 REJ); thresholds unmet/unmeasured (D15/D17 REJ); no switching-cost enforcement (D16); no production telemetry to confirm WAPE (D22); "ETA-native differentiator" downgraded to hypothesis (D06/D24). Two independent ±5 reproductions do not exist (Round 3 §5.10).
- Ten CONDITIONAL claims are **gates only**, never achieved capability: E13, E18, E27, D31, G04, S27, A29, C22, M33, M34. Three are owner-signable (fee rate, G7 direction, Lane-B revenue definition); three require external parties (funder document, ETA legal opinion, supplier consent); the remainder are disguised rejections (Round 3 §1–2).

## 3. Friction — binding gates and conflicts (surfaced, never averaged)

| Gate / conflict | Verified present state | Claim IDs | Binding consequence |
|---|---|---|---|
| Four premise-fixed zeros | 0 properties, no provisioned funder, no live ETA, no rights-cleared catalogue; G10 day-one actuals: 0 permissioned websites, 0 rights-cleared SKUs, 0 properties, 0 funders, 0 repeat orders | G02, G10 (G03/G16 live-query proof absent) | No executable day-one offer; no demand claim |
| Rights-cleared catalogue | 8 candidate URLs `RESEARCH_CANDIDATE_ONLY`, 94 source records / 0 provenance-tagged, `materializationReady:false`; publication hold until permission + human review | G01, G04, D02, D09, M14, M15, M35 | No Lane B buyer surface, no scraped SKU promoted to offer |
| Unsigned dual-model amendment | `CONTEXT.md:23` still says "Supplier identity stays protected from the hotel catalogue and RFQ comparison" | S28 (absolute veto) | Even identity-only Lane B disclosure is non-compliant |
| Four conflicting fee rates | `fee-math.ts:69` 50 bps factoring referral; `working-backwards.md` 2%; `hub-revenue.ts:251` 2.5%; `economics.ts:93-98` risk-priced; tier table `CORE:250 / PREMIER:200 / COASTAL:150` bps at `fee-math.ts:64-66` | E18 (COND), E05 | Conflict is VALIDATED; any single value REJ until owner signs one ≤2.5% |
| GMV conflict | 750,000 [P] vs 200,000–400,000 [A] vs 887,794 [A-derived]; CFO surfaced 826,546, 810,235, 660,000/month and B1's undisclosed 66,000/month base | E22, E04, E17 | No single GMV certifiable; first numeric breaker is GMV/property |
| No named human | Only owner named (`HANDOVER.md:166`); every other "owner" is a role | G20 | Kills activation timelines; G07/G08/G15 unstaffed → OWNER TO ASSIGN |
| External funder gate | `chv000` referral only; `EXTERNAL_FUNDER_PULL_REQUIRED`; no dated funder document proving ETA UUID/QR accepted to advance money | A06, E26, D19, S26, M33 (COND) | No `chv000` called a facility; no reserve→draw→repay ledger |
| External ETA / legal gate | ETA disabled; no ACCEPTED/VALIDATED documents; signer incomplete; HV taxpayer/intermediary role unresolved; transaction-specific opinion absent | E26, D06, M08–M12, M34, S27 (COND) | No ETA legal-role claim, no ETA UI, no factoring eligibility claim |
| Governance bypass | `evaluateAuthorityMatrix()` returns `{allowed:true}`; adminOverride has alert TODO, bypasses hash chain, no tenant check | S08, S09, S23 | No order mutation can be called governed |
| Evidence integrity | Only `NetworkTransactionEvent` DB append-only; `AuditLog` hash columns only; `JournalEntry`/`EvidenceRecord` mutable; 225 `deletedAt` occurrences; verifier never scheduled | A21, A22, A23, S10 | No immutable execution trail claim |

Conflicts E18, E22, E16/E21 (CAC 8,000 vs 4,500; payback 12 vs 18), M21/M22/M27 (scope), M32 (factoring-TAM basis) and USD 21.54B-as-procurement-GMV (M20 forbids) are recorded as conflicts only. No averaging, no single-value certification.

## 4. Profitability

- **Chargeable revenue = EGP 0 today** (E08 **state only** VAL; E19 VAL: `chargeable:false` and `FeeApplicationBlockedError` at `lib/fintech/fee-calculator.ts:64,104`, independently re-read this session). **Break-even is therefore infinite**, not 165.3 properties.
- **The −1,325 EGP/order point estimate is REJECTED** — no formula exists in any intake or repo document; CFO refuses it; "state DEFEND, number CONDITIONAL" was itself demoted to REJECTED in Round 3.
- **Fixed-cost base is conceded/invented:** `F_A` 31,960,584 [U, conceded] not in any repo doc, seven back-solved variants span 31.95–32.04M (E02 REJ, E23 VAL blocker); `F_B` 4,500,000 [A, invented] (E14 REJ); `F_dual` 36,460,584 derived from two uncertifiable inputs.
- **Lane-B revenue is undefined** (E13 COND gate, G18 VAL blocker: 2% doc vs 0.5% code vs `chargeable:false`; A29 COND). The three Lane-B lines (B1 0.5% orchestration, B2 1,500/supplier/month, B3 8,000/month licence) are unapproved **alternatives**, not a plan; booking them is E14 REJECTED.
- **CFO position (signed):** will sign zero-revenue state, conflicts and the conditional kill trigger that 2.7008% breaches the 2.5% code ceiling; will not sign any P&L, BE, take, LTV or working-capital number. "Formula or nothing." CFO no-spend binds over CEO's Lane-B-as-option position (Round 2 §4.1).

**DO NOT QUOTE — every BE / take / LTV / working-capital figure rejected as unsupported (Round 4 §4, Round 2 §0):**
−1,325 EGP/order; E03/E14 break-even figures; −3,376,584 P&L; 33,084,000 revenue; F_A 31,960,584; F_B 4,500,000; F_dual 36,460,584; 165.3 / 202.6 / 137.3 / 207.7 / 411.8 / 411.7 / 267.0 / 9,207 / 1,350 / 3,798 properties; 826,546 / 843,794 / 810,235 / 887,794 / 660,000 / 66,000 GMV bases; 2.7008% / 2.2501% / 2.367% / 3.342% / 2.0% / 1.430% / 2.1338% as facts; EGP 4.95M loss and "13.8% loss"; LTV 841,500; CAC 42,000; 20.04× / 16.67× / 29.63× / 1.67×; 88-day gap and EGP 286,421,918 / 85,926,575 / 73.2M outstanding; EGP 367.7B / 91.9–147.1B TAM shape; 150 × 750K break-even; B1 330/month; 13,504 / 202,559 standalone prices; E25's attach. `USD 21.54B` is forbidden as a procurement-GMV denominator (M20). B1/B2/B3 revenue lines are unapproved.

**Precondition for any number being booked:** owner defines Lane B revenue in writing (E13/E27/A29), owner signs **one** rate ≤ 2.5% ceiling with the four-rate conflict surfaced (E18), and CFO certifies a reproducible formula from disclosed inputs (E23/E02). Until then: no spend, no forecast, no pricing claim.

## 5. Inputs — what exists vs what is needed

**Actually present (verified source facts):**
- 8 candidate supplier website URLs in `data/staging/egypt-hospitality-supplier-register.v1.json`, observed 2026-10-11, all `RESEARCH_CANDIDATE_ONLY` — a **candidate list**, not permissioned supply (G01). 68 suppliers / 52 hotels in `data/egyptian-market-v2.json` and `data/coastal-hotels.json` are seeds, not properties or supply.
- 94 source records / 0 provenance-tagged from `scripts/catalog-readiness-report.ts` — a **JSON file scan**, gate exit 2, not SQL (A19/D02).
- Count assertions with no live query: "209 published" = `publicMarketplaceDirectoryProfileWhere` doc filter (A17); "4 products" = restrictive `Product` filter (A18); "100 / 68" has no code path (A20).
- Partial solver inputs only: `ToleranceRule`, `ChartOfAccount`, `InventorySnapshot.occupancyRate`, `Product.avgDailyUsage`, batch/expiry, `EtaStatus` (A24).
- 72 migration directories and `prisma/schema.prisma` (A15, verified this session).

**Needed and absent:**
- Supplier consent, ownership, provenance tags and human review per source (G04/D31/M14/M15/M35); no rights-cleared catalogue.
- Occupancy, event/reservation and consumption **time series** and planning permission codes (A24/D11); no per-property consumption asserted (D11), no production telemetry for WAPE/ETA acceptance/RFQ completion (D22).
- SQL-certified counts per tenant (A17–A20/A27/A33); a fresh PostgreSQL build from migrations has never been run (A16/A32); `gen_random_uuid()` used without `CREATE EXTENSION pgcrypto` (A16).
- Funder acceptance document, ETA legal-role opinion and signed dual-model amendment (M33/M34/S27/S26/S28).

**Data-display rules for every future view (C15–C18, VAL blockers):**
- Real-data views must show **honest empty states** ("no certified live rows") rather than silently populated numbers, named "Supplier X/Y" or invented order IDs.
- Every demo/fixture row must carry a literal `DEMO FIXTURE` marker in the DOM; no literal exists in the active tree today.
- No silent mixing: the release manifest reports 191 ACTIVE = 166 fixtures + 25 MANUAL with 25 buyer-facing synthetic rows and no UI label; `hovin-phone-mockup.tsx` says "no fabricated data" while emitting Order #1048/#1049, named hotels, ETA 14:20 and "48h cash-out"; `dashboards-check.html` mixes empty-state copy with populated numbers (C16/C17/C18/C03). Dead mockups must be removed or labelled, never shipped as live evidence.
- Fixture exclusion must also exclude MANUAL rows; provenance/lane state must be visible on every lane-bearing surface (C09/C10/C11).

## 6. Architecture — validated structural defects as the remediation backlog

**VERIFIED PRESENT vs TO BUILD:**

| Capability | Present? | Evidence path | Gap | Phase |
|---|---|---|---|---|
| Authoritative PostgreSQL `schema.prisma` + 72 migrations + PrismaPg; SQLite unused by source | **VERIFIED PRESENT** (A15) | `prisma/schema.prisma`, `prisma/migrations/` (72 dirs re-read) | Foundation only; proves nothing about rows or behaviour | P2/P3 |
| Distinct sealed-RFQ path | **VERIFIED PRESENT, caveated** (A01, S01) | `app/api/v2/rfq/route.ts`, `quotes/`, sealed-RFQ migration; disclosure at `app/api/v2/opportunities/route.ts` | S01 active supplier-name disclosure | P1 |
| Intake + provenance gate design/intent | **VERIFIED PRESENT as intent only** (A02/A03) | `lib/ingestion/`, review queue design | Not a publication-ready pipeline; no rights clearance | P3 |
| Correct route-group structure | **NOT PRESENT** (A08/C04) | `app/(app)/` active (23 pages); `app/(dashboard)/` absent (re-read) | Directories inverted | P2 |
| Versioned API | **NOT PRESENT** (A08/A09/S21/A14) | `app/api/v2/` ~105 routes; `find app/api -type d -name v1` → **0** (re-read); `proxy.ts` names v1 paths; no `middleware.ts` (independently re-verified: 0 v1 / 105 v2 route files) | G8/G9 violated; no edge permission decision | P2 |
| Universal per-route RBAC | **NOT PRESENT** (A10/S12) | `requirePermission` in 35 of 105 (A10) / 106 (S12) v2 routes — conflict surfaced, not reconciled | No universal RBAC; ADMIN blanket allow | P1/P2 |
| Decision plane / solver / auditor models | **NOT PRESENT** (A13/A14) | `lib/planning/` absent (re-read); `docs/adr/0002-procurement-decision-plane.md:3` "Proposed — pending owner approval. No runtime behaviour authorized" (untracked, re-read) | ADR authorizes nothing | P5 |
| ETA bridge invisible (G4) | **VIOLATED** (S15/A12) | `lib/security/clerk-csp.ts:44` includes `https://invoicing.eta.gov.eg` in browser `connect-src` (re-read) | ETA host exposed to browser CSP | P1 |
| Authority Matrix evaluates order mutations | **VIOLATED** (S08/S09) | `lib/auth/authority-matrix.ts:672-674` returns `{allowed:true}` (re-read) | allow-all + override bypass | P1 |
| G11 plan file | **ABSENT** (A07) | `docs/ARCHITECTURE_OVERHAUL_PLAN.md` not found (re-read) | Required reading for auth/RBAC/tenant work missing | P2 |
| Immutable evidence / scheduled verifier | **PARTIAL** (A21/A22/A23/S10) | Only `NetworkTransactionEvent` DB append-only; `verifyAuditChain()` unscheduled | mutable evidence map | P1/P3 |
| Client role mirror / Guard | **PRESENT BUT INERT** (S14/A11 resolved) | `lib/store.tsx:10`, `components/AppShell.tsx:143-152,154-174,187`; `/api/v1/me` + `/api/v1/products` do not exist | Cosmetic mirror, dead `Guard`; no live G2 breach | P2 — never wire in |
| Admin scope lock | **VERIFIED PRESENT** (C12) | `/admin` mounts `AdminCommandCenter` | none — Admin stays unchanged | none |

**Architecture rules for all reconstruction work:**
- All new APIs under `app/api/v1/` with **Zod validation + RBAC enforcement + tenant scoping in the same PR** (G1/G2/G9/G11). No new flat `/api/*` routes; no `api/v2/` extension. Webhooks remain `app/api/webhooks/inventory/[provider]/`; inventory sync is REST + webhooks only — no websockets.
- All new pages under `app/(marketing)/`, `app/(auth)/` or `app/(dashboard)/[role]/`. No code in `app/(app)/` or `src/app/`. Components in `components/{ui,layout,auth,dashboards/[role],ai-assistant,shared}/`; services in `lib/` subdirectories.
- Tenant from authenticated session via `lib/tenant/scope.ts`; never from client headers/query. Role/permission from server `getActor()`; never from client `roleMap`. Never wire `Guard`/`RequireAuth` from `components/AppShell.tsx` or client `roleMap` from `lib/store.tsx` into a live route (standing prohibition from S14/A11 resolution).
- ETA stays in `lib/eta/` + background queue; zero UI routes, zero browser CSP host. Solver is recommend-only; no settlement initiation.
- Admin unchanged unless owner explicitly directs (C12).

**Verification commands (run before each architecture gate):** `find app/api -type d -name v1` (must be ≥1 after P2), `ls 'app/(dashboard)'`, `ls middleware.ts`, `grep -R "requirePermission" app/api/v1 | wc -l` (must equal route count), `grep -R "invoicing.eta.gov.eg" lib/security/ app/` (must be empty), `git ls-files docs/adr/0002-procurement-decision-plane.md` (must be tracked before P5), `rg "Guard|roleMap" app components lib/store.tsx` (must remain inert/dead).

## 7. Design

- **G7 conflict unresolved (C22 COND):** `AGENTS.md` G7 mandates dark glassmorphism; `hv-visual-design-system` mandates porcelain/charcoal/ice-blue; `app/globals.css` is light by default. Owner must sign exactly one direction after reviewing the preview prototype (`docs/designs/g7-theme-preview.html` is owner evidence, not panel evidence). Round 3: G7 is not VALIDATABLE before signoff.
- The only concrete benchmark in the repo is `docs/designs/role-dashboard-design-brief.md` — **Version C "Network Workbench"** — which self-declares "Proposed design direction for owner approval. No implementation is authorized." It is a parked reference, not expanded into implementation decisions here; the frozen design layer stays parked.
- **No role screen is browser-verified (C23 REJ, C07/C13/C24–C27 REJ, C14 VAL blocker):** current harnesses are 390px-only, env-skipped and emit no evidence JSON. Four role dashboards — hotel, supplier, carrier/shipping, factoring — are **not chosen**; four named screens have no matching routes (C05), `app/(dashboard)/` does not exist (C04), and no dashboard task completes on its own screen (C06). Admin unchanged (C12).
- HOVIN must map to the four procurement workflow steps (source → compare/approve → receive → finance/settle), not a generic consumer tab strip (Home/Catalog/Orders/Alerts/Account); receiving preview's tab bar/caption violates design-taste rules (C19/C20/C21).
- **Definition of done (target, not achievement):** per-role × per-lane recorded browser task completion, 32 tagged screenshots (4 roles × 2 lanes × 4 breakpoints 1440/1024/768/390) with URL/commit/role/lane/data mode, `scrollWidth <= clientWidth + 1`, equal edges ±2px, primary table ≥60% width, zero console errors, WCAG 2.2 AA measured, REAL empty states and `DEMO FIXTURE` asserted in DOM, zero unlabelled fabricated IDs/prices/GMV, separate marketing/dashboard gates, labelled demo funder prototype with CRO/security sign-off.
- **No design build-out, redesign or deployment before owner signs one G7 direction and the complete role-dashboard set** (C22/C23; Round 3 §1 fault line 5). Demo/real labelling from section 5 applies to every screenshot.

## 8. Source of DB and data reconstruction

**Authoritative source:** PostgreSQL via `prisma/schema.prisma` + 72 migrations + PrismaPg (A15, VAL capability and the single authoritative foundation fact). SQLite is a shipped dependency but not imported by source. No live query has ever settled the counts: 209 = doc filter (A17/A27/A33 REJ), 4 = restrictive code filter (A18), 94/0 = JSON file scan (A19), 100/68 = no code path (A20). Rights/provenance gating unsatisfied (D02/D09/M14/M15/M35). `docs/business-model-refinement.md` does not exist at that path; the only copy is inside the voided single-RFQ archive and is not used as evidence.

**Exact evidence required to certify counts (before any real-data view):**

| Claim | Exact code path / query to run | Evidence artefact to commit |
|---|---|---|
| 209 "published" | Apply `publicMarketplaceDirectoryProfileWhere` from `lib/directory/public-marketplace.ts` as a tenant-scoped `COUNT(*)` against authoritative PostgreSQL, with the same status/visibility predicates and an explicit `tenantId` | SQL text + result + DB identifier + git SHA; must not equal a doc assertion by coincidence |
| 4 buyer-visible | Apply `marketplace/route.ts` `where` plus `resolvedProductEvidenceIds`, `isGenuineSupplier`, `!isSyntheticProductName` as a tenant-scoped SQL count | Same artefact set; fixture/MANUAL rows counted separately and labelled |
| 94 / 0 | Replace `npx tsx scripts/catalog-readiness-report.ts` file scan with SQL over source records grouped by `tenantId`, provenance tag and permission state | Gate exit-2 evidence must be reproduced from SQL, not JSON |
| 100 / 68 | Demand originating SQL from the document owner; if none exists, **retire the claim** (A20) | Either SQL artefact or written retirement note |
| Fresh build | Run clean PostgreSQL build from all 72 migrations; add `CREATE EXTENSION pgcrypto` if required by `gen_random_uuid()` | Build log + extension decision (A16/A32 currently REJ) |

**Reconstruction mechanics:**
- **Schema migrations:** additive migrations only; every new table carries `tenantId`, timestamps, `supplierId`/`hotelId` where applicable, and an evidence pointer. No destructive migration against the 225 `deletedAt` occurrences without a reconciliation plan (A22).
- **Tenant scoping:** use `lib/tenant/scope.ts` on every query; add a CI check that every `prisma.*.findMany/findUnique/count` in `app/api/v1/` includes a tenant predicate; close A25/S11 before any catalogue exposure.
- **Evidence/audit tables:** make `AuditLog`, `EvidenceRecord`, journals and planning verdicts append-only at the DB level (extend the `NetworkTransactionEvent` trigger pattern, A21); schedule `verifyAuditChain()` (A23/S10); add first-class `reasonCode`; remove the adminOverride hash/tenant bypass (S09); preserve `beforeState`/`afterState` snapshots.
- **Mutable rows vs immutable evidence:** current `AuditLog`/`EvidenceRecord`/`JournalEntry`/`JournalLine`/`AccountingEvent`/`NetworkTransaction` rows are mutable projections. Reconcile by (a) freezing projections against hash-linked event rows, (b) writing a one-off reconciliation report listing every mutable row whose hash does not match its evidence event, (c) routing corrections through `ChangeRequest` / `BudgetRevisionRequest` rather than in-place edits, (d) never deleting evidence — supersede with `SUPERSEDED` plus trigger and evidence IDs. Confirmation of a line by the order service is the boundary between replaceable proposal and immutable transaction; a line at `CONFIRMED`, `IN_TRANSIT` or `DELIVERED` is immutable (ADR-0002, still Proposed).
- **No real-data rendering** until all counts above are certified and rights/provenance gating is satisfied; until then show honest empty states and `DEMO FIXTURE` labels.

## 9. Data security — CRO absolute veto cluster, MUST-REMEDIATE before any build

These are **REJECTED as capabilities** and enter only as **MUST-REMEDIATE blockers**; CRO veto is absolute, no override (Round 2 §2, Round 4 §3A/§4).

| ID | Verified mechanism | Required remediation |
|---|---|---|
| S01 | `app/api/v2/opportunities/route.ts` selects `affectedSupplier.name` on all statuses incl. DETECTED to HOTEL/ADMIN | Remove active disclosure; identity only post-approval + invoice, and only after S28 signed |
| S02 / S03 | Latent compare drawer renders name/price/stock/tier/city; banned copy ships EN `i18n/dictionaries.ts:82` + AR | Remove or fully gate; delete banned copy in both locales |
| S05 / S06 | `lib/payments/oliv/index.ts:467` sets `etaToken` in funder URL; names/email/invoice/amount/taxId also in URL | Absolute veto: credentials/PII must never enter a URL (history/Referer/proxy logs); server-side body + field whitelist only |
| S07 | Copy says `CHV000`; HMAC uses `PARTNER_ID='HOTELSVENDORS_GLOBAL_001'` | Single documented referral identifier; no implied facility |
| S08 / S09 | `authority-matrix.ts:672-674` always allows; adminOverride alert TODO, hash-chain bypass, no tenant check, `tenantId:'default'` | Real database-driven rules, dual-admin + 20-char reason, hash-linked audits, tenant check, escalated alert |
| S10 | `verifyAuditChain()` only on export; no scheduled job | Schedule verifier; alert on failure |
| S11 | Unscoped tenant-owned reads in catalog/compare/assistant/discovery | `lib/tenant/scope.ts` on every read; CI guard |
| S12 | 35 of 105 (A10) / 106 (S12) routes call `requirePermission`; blanket ADMIN; per-user grants | Universal server-side RBAC; role-only grants; remove client decision paths |
| S15 | `https://invoicing.eta.gov.eg` in browser `connect-src` (`lib/security/clerk-csp.ts:44`), `proxy.ts` | Remove from browser CSP; ETA background-only (G4) |
| S16 | AES-256-GCM implemented with **zero callers** | Wire encryption at rest for PII/bank/funder data or withdraw the claim |
| S26 / S27 | No dated funder confirmation; no transaction-specific ETA legal-role opinion | External dated documents before any funder/ETA claim |
| S28 | Dual-model amendment unsigned; `CONTEXT.md:23` Lane-A-only | Owner signs amendment to `CONTEXT.md`, `AGENTS.md`, disclosure guardrails before Lane B disclosure |

**Holding controls that remain in force (do not weaken):** S04 buyer-safe anonymisers (do **not** cure S01), S14 resolved cosmetic mirror (never wire dead `Guard`/`roleMap` into a live route), S18 secret hygiene with HMAC fail-closed, S24 server-only funder/ETA keys with fail-closed ETA, A03 provenance gate intent, C12 Admin scope lock.

**Standing security controls for reconstruction:** tenant isolation on every query; server-side RBAC via `requirePermission(ctx, code)` on every API route; Authority Matrix gate on every order status mutation; ETA bridge invisible with no UI routes; solver recommend-only — it never posts journal entries, approves plans or initiates settlement. Fields gated in **both** lanes: source URLs, stock/binding offers, cost/private data, TRN/tax IDs, bank/IBAN/SWIFT, contact fields, ETA tokens/eSeal/signer material, and any funder payload beyond a minimal consented whitelist.

## 10. Cold-run best scenario — honest day one

**What can honestly happen on day one** (G01/G02/G06/G10, CEO/COO signed):
- Present the **8 candidate URLs** as `RESEARCH_CANDIDATE` observations with provenance and rights status visible, not as offers, stock claims or buyer prices.
- Send permission/ownership requests to those suppliers; begin human rights/provenance review (external gate, OWNER TO ASSIGN).
- Show a supplier-neutral, internally-authored Lane-A reference catalogue with honest empty states where no live evidence exists.
- Conduct hotel discovery interviews as **intent only** — no LOI, no promise, no dated milestone (G07/G08: unstaffed, OWNER TO ASSIGN).
- Run solver/auditor in shadow mode on real tenant data with outputs labelled `INFERENCE` and no writes (G15 gate definition VAL; staffing REJ).

**What cannot happen on day one:** sell anything executable; disclose Lane B identity (S28 unsigned, S01/S03 active); call `chv000` a facility or promise funding (S07/S26, A06); claim ETA acceptance, an accepted invoice or an ETA legal role (E26/M34/S27); charge a fee (`chargeable:false`, E19); claim ≥2 repeat orders (G09 REJ); claim a data moat, network effect or data flywheel (D01/D13/D28 REJ); publish scraped URLs as binding offers (M14/M35/G04).

**COO's Tuesday-in-6th-of-October answer:** nothing executable — buyer view still anonymises (A04/C08), banned copy still ships (D08/S03), no funder (A06), ETA disabled (E26), Authority Matrix allows everything (S08). No named human beyond the owner exists for any hotel, supplier, carrier, funder, association, ERP or reviewer (G20); all such gates are **OWNER TO ASSIGN**. No dates or resource commitments may be invented.

## 11. Verdict counts / rejected list

**203 claim IDs — 100 VAL / 10 COND / 93 REJ.**

| Verdict | Count | Split |
|---|---|---|
| VALIDATED | 100 | blocker 50 · constraint 41 · control 6 · capability 3 |
| CONDITIONAL | 10 | E13, E18, E27, D31, G04, S27, A29, C22, M33, M34 |
| REJECTED | 93 | incl. 16 CRO-veto mechanisms and 7 VETO-DEPENDENT |

| Seat | VAL | COND | REJ | Total |
|---|---|---|---|---|
| Economics (E) | 9 | 3 | 15 | 27 |
| Defensibility (D) | 13 | 1 | 18 | 32 |
| GTM (G) | 8 | 1 | 11 | 20 |
| Security (S) | 9 | 1 | 19 | 29 |
| Architecture (A) | 20 | 1 | 12 | 33 |
| Design (C) | 19 | 1 | 7 | 27 |
| Market (M) | 22 | 2 | 11 | 35 |
| **Total** | **100** | **10** | **93** | **203** |

Survivor set: **A** remediation blockers 50 (E08 state, E19, E23, E26; D02, D03, D05, D06, D08, D09, D11, D12, D16, D19, D22; G18, G20; A04, A06, A07, A08, A09, A10, A13, A14, A17–A24; C03–C06, C08, C14–C18; M03–M07, M24, M29) plus the 15 fatal CRO-veto mechanisms as MUST-REMEDIATE. **B** constraints 41 (E05, E16, E20, E21, E22; D04, D14; G01, G02, G05, G06, G10, G14; S13, S20–S23; C01, C02, C09–C11, C19–C21; M08–M15, M17, M20–M22, M26, M27, M32). **C** controls 6 (S04, S14, S18, S24, A03, C12). **D** capabilities 3 (A15, A01 caveated, A02/A03 intent) — none load-bearing.

**Consolidated DO NOT BUILD from Round 4 §4 (category view; full ID enumeration in §13):** all 93 REJECTED IDs; CRO-veto mechanisms (S01, S02/S03, S05/S06, S07, S08/S09, S10, S11, S12, S15, S16, S26/S27, S28); VETO-DEPENDENT (E10, G12, G19, D10, D18, A12, A25); binding concessions (G11, E02, E06, E09, E25, D25, D27, M30, D24, D01-as-evidence, D15, D21, D28); unsupported artifacts (−1,325, E03/E14 BEs, −3,376,584, 826,546/843,794 GMV, 165.3/202.6/137.3/207.7 properties, 2.7008%/2.2501% as facts, B1 330/month and 66,000 base, 286.4M and 660,000/month basis, 20.04×/16.67×, E25's attach); conflicts (E22 GMV, E18 rate, E16/E21 CAC, M21/M22/M27 scope, M32 TAM basis, USD 21.54B as procurement GMV); design locked until signoff (C07, C13, C22, C23, C24, C25, C26, C27); no client role gate, no Lane-B disclosure before S28, no funder URL credentials/PII. **Conflicts are surfaced, never averaged; single values are never certified.**

## 12. Phase plan — remediation first, feature build not authorised

| Phase | Precondition | VALIDATED blocker IDs closed (or gate held) | Owner / external gate | Deliverable + verification | Explicit NO-GO |
|---|---|---|---|---|---|
| **P0 — Approval freeze** | Final report approved + explicit owner approval + full reconstruction instructions + all role dashboards chosen | Holds C22, C23, S28 | OWNER (Moataz Mohamed Abdel Ghani is the only named human); OWNER TO ASSIGN for all roles | Written approvals recorded in repo handover; `git status` clean of unapproved implementation | **NO-GO:** any implementation, deployment, redesign or new route before all four approvals exist |
| **P1 — CRO veto remediation** | P0 passed; CRO re-verification authority; G11 plan file authored first | S01, S02, S03, S05, S06, S07, S08, S09, S10, S11, S12, S15, S16, S26, S28; holds S27/M34 | OWNER TO ASSIGN (Security/Compliance); external funder + ETA legal for S26/S27 | Patched disclosure, funder URL, Authority Matrix, tenant scoping, RBAC, CSP, encryption wiring; `grep` checks from §6; CRO written sign-off per item | **NO-GO:** Lane-B identity disclosure, any funder URL with credentials/PII, any "governed", "audit-immutable" or "encrypted-at-rest" claim before item-by-item CRO clearance; no ETA UI |
| **P2 — Guardrails + directory + edge** | P1 auth/tenant items cleared | A04, A06 (adapter still gated), A07, A08, A09, A10, A12/S15, A14, A25; G11 file | OWNER TO ASSIGN (Architecture/Security) | `middleware.ts` with role/permission decision; `app/api/v1/` scaffold with Zod+RBAC+tenant middleware; `app/(dashboard)/[role]/` empty shells only; ADR tracked/approved or explicitly retired; `find app/api -type d -name v1` ≥1; `ls middleware.ts`; RBAC count = route count | **NO-GO:** every new v1 route missing any one of Zod/RBAC/tenant scope; client `Guard`/`roleMap` wired in; Admin modified (C12); new flat API route |
| **P3 — DB truth + evidence reconstruction** | P2 scoping controls live | A17, A18, A19, A20, A21, A22, A23, A24; D02/D09 | OWNER TO ASSIGN (Data/DB) | All four count-certification artefacts from §8; append-only evidence tables; scheduled `verifyAuditChain()`; mutable-row reconciliation report; clean PG migration build log | **NO-GO:** any real-data view, claimed count, or promotion of mutable evidence to "immutable" without certified SQL + reconciliation; 100/68 retired if no SQL |
| **P4 — Rights, provenance, Lane-B catalogue gate** | P3 provenance SQL live; external consent | D31/G04 (COND), M14, M15, M35, D02, D09 | **External suppliers** + OWNER TO ASSIGN (reviewer); no named human today | Per-source ownership, permission, human review, taxonomy and freshness records; `PUBLIC_DISCOVERY_ONLY` never promoted to offer; `INTERNALLY_AUTHORED` specs feed Lane A | **NO-GO:** scraped URL, stock or price shown as an HV offer; `materializationReady` true without permission + review |
| **P5 — Funder / ETA / legal external gates** | P1 S05/S06/S26 clear; P3 evidence trail | E26, A06, D19, G18/G19, S26; holds M33, M34, S27 | **External funder + legal/ETA**; OWNER TO ASSIGN internally | Dated funder document that ETA UUID/QR is accepted to advance money; transaction-specific ETA legal-role opinion; single `chv000` identifier; funder adapter with no live rail until facility signed | **NO-GO:** `chv000` called a facility; factoring execution; any ETA legal-role claim; funder URL credentials/PII; ETA host in browser |
| **P6 — Decision plane in shadow mode** | ADR approved or replaced; P3 evidence; P5 ETA boundary understood | A13, G15 (gate definition; staffing OWNER TO ASSIGN) | OWNER TO ASSIGN + Finance (authority), Auditor role OWNER TO ASSIGN | Solver/auditor/proposal/directive models; L0–L3 artifacts; weekly+monthly runs; `INFERENCE` labels with evidence IDs; immutable VERIFIED/FLAGGED/REJECTED verdicts | **NO-GO:** no execution path enabled, no settlement initiation, no approval without `VERIFIED`, no direct edit of approved schedules (see shadow gate below) |
| **P7 — Economics signature + design signoff** | P1–P5 gates closed | E13, E18, E27, A29 (COND); C22 (COND), C23/C05/C14/C15–C18 | OWNER signs Lane-B revenue + one rate ≤2.5% + G7 + four dashboards; CFO signs formula | Signed rate/revenue note; 32 tagged screenshots at 1440/1024/768/390 with DoD assertions; `DEMO FIXTURE` in DOM; Admin frozen | **NO-GO:** any BE/take/LTV/working-capital value booked; any design build-out/design deployment before all signatures; unlabelled demo/real mixing |
| **P8 — Execution** | All above passed **and** repeat behaviour observed | Requires evidence that D13/D14/D28 are no longer true — currently absent | OWNER TO ASSIGN; CRO + CFO sign-off | Not authorised in this blueprint | **NO-GO (current state):** no Lane-B monetisation, no moat claim, no execution-path activation until repeat behaviour and economics are evidenced |

### Shadow-mode gate and metrics (inside P6; must not be treated as a build permission)

Governance chain, in order and non-collapsible:
1. **Solver** (`planning:propose`) — recommend-only; reads tenant signals, writes L0–L3 proposals, weekly + monthly scheduled runs; every output labelled `INFERENCE` with evidence IDs; routes/suppliers/payment options are **recommended**, never initiated; no settlement, no journal entries, no supplier verification rights.
2. **Auditor** (`planning:verify`) — read-only tools, isolated system prompt, fresh context, deterministic re-computation of hashes and constraints; emits immutable `VERIFIED | FLAGGED | REJECTED` with evidence references; cannot propose, approve or mutate plans.
3. **Finance** (`planning:approve_directive`, `planning:approve_schedule`) — approves the L0/L1 directive and **each weekly L2/L3 schedule**; cannot approve without `VERIFIED`.
4. **Scheduled purchases** execute only from an approved schedule; payment route is a recommendation derived from chart of accounts and funder gateway; factoring requires ETA `ACCEPTED`/`VALIDATED` and non-recourse terms (G10).
5. **Hotel purchasing** (`planning:supervise`) — view, flag, pause with reason/time box, simulate read-only what-ifs, submit change requests; cannot create, approve, directly edit approved artifacts, or resume a paused line (resume requires Finance re-approval).

**Progressive elaboration:** L0 strategic monthly envelope → L1 category allocation → L2 weekly category schedule → L3 SKU/batch execution lines. Each child inherits `parentDirectiveId` and hash and may not exceed parent budget/products/parameters/tolerance. Frozen once `CONFIRMED`, `IN_TRANSIT` or `DELIVERED`; changes only via `ChangeRequest` or `BudgetRevisionRequest` through solver → auditor → Finance; in-envelope reallocation inside tolerance is logged and auditor-verified, above tolerance escalates. Superseded versions retain trigger and evidence IDs.

**Exit metrics — measured against actual buying behaviour before any execution gate is lifted:** acceptance rate, cost delta vs actual purchases, waste variance, budget adherence, stockout avoidance, plus parent-child hash consistency and zero unintended writes. Thresholds are **OWNER TO ASSIGN** — no numbers are invented here. Green build is not a pass. Any execution request before the shadow gate exits is a NO-GO.

## 13. DO NOT BUILD

**Full Round 4 §4 list:**
- **All 93 REJECTED IDs:** E01, E02, E03, E04, E06, E07, E09, E10, E11, E12, E14, E15, E17, E24, E25 · D01, D07, D10, D13, D15, D17, D18, D20, D21, D23, D24, D25, D26, D27, D28, D29, D30, D32 · G03, G07, G08, G09, G11, G12, G13, G15, G16, G17, G19 · S01, S02, S03, S05, S06, S07, S08, S09, S10, S11, S12, S15, S16, S17, S19, S25, S26, S28, S29 · A05, A11, A12, A16, A25, A26, A27, A28, A30, A31, A32, A33 · C07, C13, C23, C24, C25, C26, C27 · M01, M02, M16, M18, M19, M23, M25, M28, M30, M31, M35.
- **CRO veto mechanisms, fatal, remediate before any build:** S01, S02/S03, S05/S06, S07, S08/S09, S10, S11, S12, S15, S16, S26/S27, S28 — S27 CONDITIONAL as external legal gate only; mechanism not buildable.
- **VETO-DEPENDENT — dead as VALIDATED:** E10, G12, G19, D10, D18, A12, A25.
- **Binding concessions (not re-litigated):** G11, E02, E06, E09, E25, D25, D27, M30, D24, D01-as-evidence, D15, D21, D28.
- **Unsupported / undisclosed-input artifacts:** −1,325 EGP (E08 magnitude); E03/E14 BE and −3,376,584; 826,546/843,794 GMV; 165.3/202.6/137.3/207.7 properties; 2.7008%/2.2501% as facts; B1 330/month and 66,000 base; 286.4M and 660,000/month basis; 20.04×/16.67×; E25's attach.
- **Conflicts — never average, never certify single value:** E22 GMV, E18 rate (gated), E16/E21 CACs, M21/M22/M27 scope, M32 TAM basis; USD 21.54B forbidden as procurement GMV (M20).
- **Design locked until owner signoff:** C07, C13, C22 (COND gate only), C23, C24, C25, C26, C27; no redesign, build-out or deployment; Admin unchanged (C12).
- **Other prohibitions:** no client-side role gate in `components/AppShell.tsx` (`Guard`/`RequireAuth`) or live wiring of `roleMap` from `lib/store.tsx`; no Lane-B identity disclosure before S28 signed; no funder URL carrying credentials/PII (S05/S06).

**Standing prohibitions for this reconstruction (user-mandated):**
- No implementation, deployment or design build-out before (a) final report approval, (b) explicit owner approval, (c) full reconstruction instructions, and (d) all role dashboards chosen.
- Admin unchanged unless explicitly directed (C12).
- No client-side role gate or client role state wired into a live route (G2; S14/A11 resolved).
- No Lane-B identity disclosure before the dual-model amendment S28 is signed.
- No funder URL credentials or PII; no ETA token in any URL.
- No single GMV, fee, CAC or TAM value certified; conflicts surfaced only.
- No ETA legal-role claim; ETA bridge invisible, no ETA UI.
- No moat claim, network-effect claim, data-flywheel claim or repeat-order floor.
- No bidding mechanism; no websockets for inventory; no flat API routes; no funder API keys in client code; no double deduction; no direct edits of approved schedules; no client roleMap/Guard activation.

## 14. Risks to this blueprint

| Risk | Claim IDs | Verified / unknown status | Exact next action |
|---|---|---|---|
| No funder, ETA rail, signer or legal role | A06, E26, D19, G19, M33, M34, S27, S26 | Verified absent; external gates not owner-forceable | Obtain dated funder document that ETA UUID/QR is accepted to advance money and a transaction-specific ETA legal-role opinion; until then keep `chv000` labelled referral and ETA background-only |
| No rights-cleared catalogue | G04, D31, D02, D09, M14, M15, M35 | 8 candidate URLs, 0 permissioned, 94/0 file scan | Obtain per-source ownership + permission + human review records; convert provenance SQL gate exit-2 to pass; no Lane B buyer surface before |
| No named humans | G20, G07, G08, G15 | Only owner named; all activation/ownership fields unassigned | Owner assigns a named human per gate (security, architecture, data, funder/legal, Finance, auditor, design reviewer) and approves a dated calendar; until then mark OWNER TO ASSIGN and hold phases |
| G7 direction settled; formal sign-off still absent | C22 (COND) | `docs/designs/role-dashboard-design-brief.md:56-70` records the owner's selection of restrained dark glassmorphism as canonical and rejects the porcelain/charcoal/ice-blue synthesis; no G7/CRO signature or audit sign-off is claimed | Keep the settled dark-glass direction; do not revive the synthesis; obtain formal sign-off only if governance still requires it |
| Role dashboards unchosen | C23, C05, C03, C04, C06, C14 | Four role screens unverified; `app/(dashboard)/` absent; harnesses cannot prove DoD | Owner names the four dashboards with live URLs; then capture 32 tagged 1440/1024/768/390 screenshots with DoD assertions; Admin frozen |
| DB counts unqueried | A17, A18, A19, A20, A27, A33, A16, A32 | No live query settled 209/4/94/100-68; clean PG build never run | Run the exact §8 queries and clean migration build; commit SQL + results; retire 100/68 if no SQL; add `pgcrypto` decision |
| Veto mechanisms unremediated | S01, S02/S03, S05/S06, S07, S08/S09, S10, S11, S12, S15, S16, S26, S28 | Verified in source this session; CRO absolute, no override | Remediate item-by-item in P1 and obtain written CRO re-verification per item before any build |
| Economics uncertifiable | E02, E23, E13, E18, E22, E08 magnitude, E14 | Chargeable revenue EGP 0; cost base conceded/invented; Lane-B revenue undefined; four rates conflict | Owner defines Lane-B revenue and signs one rate ≤2.5%; CFO produces a formula from disclosed inputs; all DO NOT QUOTE figures stay unquoted |
| No repeat behaviour | D13, D14, D28, G09 | No ≥2 repeat orders, no demand effect, data flywheel contradicted | Observe ≥4 weeks of dated reorders in a named property before any demand, moat or execution claim; until then label hypothesis |
| Uniqueness / moat defeated | M03–M07, M29, D03–D05, D01, D15, D17 | Verified external comparators; 15/100 unreproduced | Do not claim uniqueness or moat; if revived, obtain two independent ±5 reproductions with named reproducers |
| Design direction selected; release still gated | C01, C02, C19–C21, G7 brief | The role-dashboard brief now records an owner-selected direction and authorizes scoped implementation in this repository; it is not a release approval, and authenticated dashboard pixels remain unverified | Keep implementation inside the canonical tokens and brief; verify live role screens before any release claim; do not treat this report as build authorization |
| Deployment/repo reality unknown | A15 vs A32, git state | Working tree is `staging/5-code-stack-onboarding-coverage-operating-category` @ `389f1d3d`, ahead 5, with untracked debate/ADR/design docs; `AGENTS.md` names `main` as the official workspace; deployed behaviour not proven by code or CI | Owner confirms which revision is deployed and reconciles the staging branch to `main` before any release; never reset or overwrite uncommitted work without explicit approval |
| Missing input document | A14, premise §non-negotiable inputs | `docs/business-model-refinement.md` absent at that path; copy exists only in the voided single-RFQ archive | Owner supplies the active dual-model refinement document or confirms the debate V2 register is the sole authority; do not import archived findings |

**Implementation gating:** this report is a read-only blueprint and is **not usable by implementation** until the owner approves the final report, gives explicit build approval, issues full reconstruction instructions, and chooses all role dashboards — with Admin unchanged, all CRO veto mechanisms remediated, and the shadow-mode gate passed. No file was created, edited or deleted in producing it.
