# Debate intake register — Round 0

**Status:** Building. Two of four reports received. Claim IDs are fixed once written and are used by
the Devil's Advocate and Executive Panel in Rounds 1–3.

**Classes:** `[V-E]` verified external · `[V-I]` verified internal/repo · `[A]` assumption ·
`[P]` planning input (target, not achievement) · `[U]` unverified/conflicting.

## From the GTM / BD report (ses_e05c900c7ffdq9sr7OxwWuuIVE)

| ID | Claim | Class |
|---|---|---|
| G01 | Wedge = Greater Cairo 4–5 star chain groups buying housekeeping/laundry consumables on weekly par-level replenishment | A, supported by V-E demand facts |
| G02 | Cairo occupancy 71.1% Q2 2025, ADR USD 180, RevPAR USD 128; FY2025 branded occupancy 69.9% | V-E (secondary sources) |
| G03 | Chain hotels hold 51.2% of Egypt hospitality market share | V-E (single secondary snippet) |
| G04 | Egypt pipeline 185 hotels / 45,984 rooms; Greater Cairo 88 projects / 22,111 rooms | V-E (secondary compilation) |
| G05 | Pilot property buys EGP 200–400K/month in wedge category; 20 properties = EGP 4–8M monthly GMV | A |
| G06 | Broker 5 groups / 20+ properties via ~50 conversations, ~20 qualified, 25% close, 6–8 week cycle | A |
| G07 | Conversion trigger: ≥4 cycles, ≥2 repeat orders, ≥70% solver acceptance VERIFIED, positive TCP delta in ≥3 groups, zero unauthorized mutations, Finance signs directive | A/P |
| G08 | Hotel-referred suppliers stay tenant-private; platform verification required before executable use | V-I |
| G09 | Qualification: legal identity, bank, ETA clearance, cold chain (N/A wedge), batch/expiry (N/A wedge), catalogue permission, commercial data, operations | V-I + A |
| G10 | Supplier onboarding cost EGP 3,000–6,000 (mid 4,500); ≤5 days to first listing; 60 suppliers ≈ EGP 270K | A |
| G11 | Anti-empty-catalogue: ≥8 SKUs per supplier, ≥3 suppliers per wedge sub-category, ≥2 sources per top-20 SKU, price freshness ≤30 days, ≤40% single-supplier share | A + V-I |
| G12 | Recruit hotels first in shadow, then suppliers, then logistics, then funders | A/P |
| G13 | Minimum liquidity floor: ≥30 suppliers × ≥8 SKUs = ≥240 SKUs, ≥12 properties / ≥3 groups, ≥2 carriers per cluster, ≥2 repeat orders/property/4w | A/P |
| G14 | Partnership order: associations → logistics → catalogue distributors → ERP/PMS → funders (chv000 only) | A |
| G15 | 90-day plan with gates V0/V1/V2; no break-even claim in period | V-I + A |
| G16 | Risk: scope creep into chilled F&B before gates | A |
| U01 | `docs/coo-strategic-roadmap.md` and `docs/platform-blueprint.md` not found at given paths | U |
| U02 | Catalogue state conflict: 4 verified buyer-visible products (Nov 16–17) vs 209 published records (Nov 19 deploy note) | U |

## From the unit economics report (ses_e05c900ccffe9OaSYPEpp66TS4)

| ID | Claim | Class |
|---|---|---|
| E01 | Contribution per order EGP 2,680.62 = 1.430% of GMV, 67.0% of revenue (GMV 187,500) | A (formula-derived) |
| E02 | Break-even is 177.6 properties, not 150 (+18.4%); at 150 the model loses EGP 4.95M/yr | A (formula-derived) |
| E03 | Required blended take 2.367% or GMV/property EGP 887,794 to break even at 150 | A |
| E04 | Tier effect: 2.5% → BE 142; 2.0% → BE 178; 1.5% → BE 237 | A |
| E05 | Delayed ETA adoption is the first variable to breach viability (BE 201.6, +EGP 1.69M/yr lost) | A + V-I (no funder live) |
| E06 | 50% GMV breaks hardest (BE 309.4); 2× CAC breaks supplier payback (15.1 months) | A |
| E07 | Funder carries the 88-day gap (~EGP 73.2M average outstanding); HV balance-sheet exposure EGP 0 | V-I design intent + A |
| E08 | Capiter precedent: $33M raised, shut down 2023, failed unit economics — do not advance HV capital | V-E |
| E09 | Hotel LTV:CAC 8.26×, payback 6.2mo; supplier 6.64×, 7.5mo — all assumption-driven | A |
| E10 | Tier design: 1.5% acquisition, 2.0% with verified ETA invoicing, 2.5% only with ≥25% factoring attach and ≥3% measured TCP delta | A/P |
| E11 | 2.5% cannot currently be defended because no live funder exists | V-I + argument |
| U03 | Factoring fee conflict: 0.5% in code vs 2% in `docs/working-backwards.md` (4×, EGP 1.69M vs 6.75M/yr) | U |
| U04 | Fee tiers exist in code but `chargeable:false`, no owner authorization, no assignment logic, no subscription billing or revenue recognition | V-I |
| U05 | 48-hour payout claims unqualified in 17+ surfaces while no funder provisioned; FRA/misleading-claims exposure | V-I |
| U06 | Analysis ran on branch `staging/5-code-stack-onboarding-coverage-operating-category`, not `main` | V-I |

## Conflict flagged for the debate

- **E02/E03 vs the locked 150-property break-even** in `AGENTS.md` / COO roadmap. This is not a
  rounding difference: 178 vs 150 changes the property target by 18.4% and flips the P&L from the
  planned ~30% net margin to a modelled 13.8% loss. The Executive Panel must CONCEDE or recompute.
- **G13 vs E02**: GTM's liquidity floor (12 properties) is a launch gate; E02 is the eventual P&L
  gate. Both can be true; the panel must state which gate binds first.
- **G10 supplier CAC 4,500 vs E09 supplier CAC 8,000**: the GTM operating estimate and the economics
  model use different numbers. Must be reconciled, not averaged.
- **U01/U02/U03/U04/U06**: five evidence defects that must be resolved before any claim using them
  can be VALIDATED.

## From the defensibility report (ses_e05c900c7ffefLOh3SKpfXpvjQ)

| ID | Claim | Class |
|---|---|---|
| D01 | Defensibility score 32/100; not defensible as currently conceived | A (scored judgement) |
| D02 | UltraHospitality.AI publicly markets the exact chain HV calls its moat: read-only ETA feed → AI line-item categorisation → provable EGP savings → sealed-bid RFQ → vetted supplier network → optional early-payment financing. ETA-native intelligence is table stakes, not proprietary | V-E (public site) |
| D03 | Deepest moat = governed, evidence-linked property execution trail (RFQ→quote→PO→GRN→invoice→ETA→hash-linked audit); it is latent, not a live network effect | A + V-I |
| D04 | Union becomes hard to copy only with all four: ≥50–100 verified suppliers per cluster; ≥12 months per-property per-SKU actuals; WAPE ≥20% better than naive + ≥70% acceptance + ≥95% VERIFIED; governance as auditor-accepted system of record | A/P |
| D05 | Supplier graph shallow/non-exclusive; conflicting counts 4 buyer-visible / 100 products-68 suppliers / 209 published records; no proof of ≥3 equivalent responders or repeat orders | U + V-I |
| D06 | `ETA_SUBMISSION_ENABLED=false`, eSeal/hardware signer not implemented; "ETA-native" is an aspirational design claim | V-I |
| D07 | Sealed RFQ code exists and is tested, but no controlled production Hotel journey; `i18n/dictionaries.ts:82` says "every line shows its supplier" — contradicts the disclosure gate | V-I, CRO veto candidate |
| D08 | Localisation partial: no `/ar` route, glossary PENDING, "VAT (14%)" hardcoded while `docs/eta-integration.md` forbids inferring 14% | V-I |
| D09 | Authority Matrix engine exists but tenant rules unseeded, dual-auth alert dispatch TODO, chain-validation job unverified | V-I |
| D10 | Replicate time: ETA intelligence 0–6 months, sealed RFQ 0–3 months, supplier graph 3–9 months, Arabic localisation <3 months | A (analyst judgement) |
| D11 | Moat kill: take rate <1.5%, CAC payback >18 months, >50% revenue from services rather than network transactions | A/P |
| D12 | Neutrality kill: HV becomes reseller of record, holds inventory or cash, or suppliers withdraw from channel conflict | V-I guardrail + A |
| U07 | FutureLog "14,000 suppliers / 1.5M products / 2,000 customers" from secondary snippet, source bot-blocked, date unverified | U |
| U08 | AGENTS.md "MaxAB-Wasoko $251M revenue" not independently verified | U |
| U09 | Ultra funding unknown; treated as entrant archetype, not verified funded competitor | U |
| U10 | No production telemetry available; lifecycle counts, ETA acceptance rate, RFQ completion and WAPE cannot be confirmed from the repository | U |
| U11 | `TrustClaim` model missing; no unverified "licensed/verified" badge protection | V-I |

## Conflict set for the debate — updated

- **E02/E03 vs locked 150-property break-even.** 178 vs 150 flips planned ~30% net margin to a modelled 13.8% loss. CFO must CONCEDE or recompute.
- **D02 vs the approved "ETA native integration as compliance differentiator" decision** in `AGENTS.md`. A competitor publicly markets the same chain. This is the central strategic collision: either the decision is wrong, or the competitor claim is misread. CEO and CRO must both rule.
- **E05 + D02 together:** ETA is simultaneously the *first viability failure* and *competitive table stakes*. The panel cannot treat it as a differentiator and a dependency at the same time without saying which dominates.
- **D04 vs G11/G13:** defensibility requires ≥50–100 verified suppliers per cluster; GTM's 90-day target is 30–60 suppliers total, with a 30-supplier liquidity floor. Roughly 2–3× gap. Must reconcile or sequence.
- **D11 vs E06:** defensibility kill at CAC payback >18 months; economics kill at >12 months. Conflicting thresholds.
- **D07 vs `CONTEXT.md` disclosure gate:** literal copy in `i18n/dictionaries.ts` contradicts the gate. CRO veto candidate — this is not a debate, it is a guardrail breach requiring remediation.
- **D03 vs E07:** governed execution trail is the deepest moat, but HV must hold zero cash/inventory. The moat must be governance-as-system-of-record, not balance sheet. Confirm this is coherent.
- **G10 vs E09:** supplier CAC EGP 4,500 (GTM operating estimate) vs EGP 8,000 (economics model).
- **U01–U11:** eleven evidence defects. Any claim depending on them starts uncredited.

## From the design critique (ses_e05c14404ffdzMZxlSWbcn8mcL)

| ID | Claim | Class |
|---|---|---|
| C01 | Design verdict FAIL; no Version C design claim is browser-verifiable | A + V-I |
| C02 | `app/(dashboard)/` does not exist; live dashboard is `app/(app)/dashboard/page.tsx` — the brief targets a directory absent from the repo, conflicting with G8 | V-I |
| C03 | "Version C dark/ice-blue, G7-compatible" is false: `app/globals.css` is light porcelain by default (`color-scheme:light`, `--bg:#f1f0e8`), dark is opt-in in `design-check.html`; glass appears only in scattered components | V-I |
| C04 | Direction conflict must be a binary owner decision amending G7, not a designer synthesis; asked exact YES/NO wording | V-I + argument |
| C05 | The four named primary screens (Decision Desk, Supplier Central, Route & Fulfilment, Credit & Liquidity) have no routes; Supplier Central legacy audit says BROKEN/blank | V-I |
| C06 | No role's listed task completes on its named screen; all dashboard actions are outward `<Link>`s | V-I |
| C07 | No four-breakpoint browser check: `verify-screenshots.cjs` checks 390px only, `/dashboard` only, logs only title/url/contentLength — cannot detect clipping or edges | V-I |
| C08 | Honest-state rule violated: `docs/dashboards-check.html:116-145` mixes empty-state copy with populated numbers and supplier names, no DEMO label; zero `DEMO FIXTURE` strings in `app/**/*.tsx` | V-I |
| C09 | `components/invo/hovin-phone-mockup.tsx:5` claims "no fabricated order/supplier data" while lines 45–99 emit fabricated order IDs, "FM Group · Cairo", "Sharm Resort", "ETA 14:20", "48h cash-out" — also a disclosure-gate breach | V-I, CRO veto candidate |
| C10 | Anti-slop violations: gradient dashboards (`globals.css:365,369,376,410`), 151–208px empty cards, off-system INVO brand (gold `#b8955c`, green `#314B43`), 80+ glass tokens, `figcaption` under marketing visual, broken `dashboards-check.html` with unreachable panels and undefined CSS vars | V-I |
| C11 | HOVIN shipped companion contradicts workflow mapping: `Orders/Deliveries/Invoices` tab strip, supplier identity, pricing and "48h cash-out" at 390px | V-I |
| C12 | Ten measurable conditions would make design VALIDATED (G7 signed; four routes at 4 breakpoints; recorded task completion; table ≥60% viewport; AA contrast; two data modes asserted; HOVIN workflow; separate marketing gate; no dead panels; reference side-by-side) | A/P |

## Additional conflicts for the debate

- **C02/G08:** the design brief targets `app/(dashboard)/[role]/`; the live app uses deprecated `app/(app)/`. This is an architecture + guardrail conflict, not a design preference. CRO rules.
- **C03/C04 vs G7:** two project sources plus the shipped code represent three different themes. Requires signed owner amendment or rejection of G7 before any implementation. This is a gate, not a debate point.
- **C08/C09 vs `CONTEXT.md` and the honest-data requirement:** silent demo/real mixing and fabricated supplier identity are guardrail breaches; CRO veto candidates, not validatable claims.
- **C07 vs the V0 gate:** the repo's browser check cannot satisfy the V0 definition of done. The gate is specified but uninstrumented.
- **C12 vs G15:** GTM's week-1 deliverable says "V0 clickable per-role screens" can be produced in week 1, but C12 requires four new routes and a four-breakpoint harness. COO must re-estimate.

## From the Egypt market evidence report (ses_e05c900cdffdcB0KLOaxW30u9X)

| ID | Claim | Class |
|---|---|---|
| M01 | Egypt hospitality market USD 21.54B in 2026, 7.12% CAGR, chain share 51.20% — but two URLs are syndicated from the same Mordor estimate | V-E, Medium confidence |
| M02 | Branded occupancy 69.9% in 2025 vs 64.4% in 2024; ADR EGP 6,471; RevPAR EGP 4,523 — CoStar-derived secondary | V-E, Medium |
| M03 | Orascom occupancy 75% in 2025; foreign guests ~83% of occupancy | V-E, Medium-high |
| M04 | 14.4M international visitors Jan–Sep 2026, +4% YoY | V-E, High |
| M05 | 222,716 hotel rooms end-March 2024 — stale by 2026 | V-E, High but dated |
| M06 | Pipeline 185 hotels / 45,984 rooms in 2026, 37.1% of Africa's pipeline, +35.5% YoY | V-E, Medium-high |
| M07 | Long B2B payment cycles and SME liquidity pressure exist — qualitative, not hotel-specific | V-E, Medium |
| M08 | Standard VAT 14% | V-E, High |
| M09 | E-invoices: JSON/XML with UUID, electronically signed by a licensed provider, real-time clearance via ETA portal/API | V-E, High |
| M10 | E-invoices and records retained electronically 5 years | V-E, Medium-high |
| M11 | 6th of October and 10th of Ramadan are documented industrial clusters; exact factory counts unresolved (1,690 / 1,853 / 1,894 / 3,000 / 5,083) | V-E qualitative + U counts |
| M12 | Egyptian vendors already bundle hotel supply: amenities, F&B/kitchen, housekeeping, linens, technical, FF&E, qualification, multi-property procurement, scheduled delivery (Almasa Alzahabia, KBK Active) | V-E, Medium — offering existence only |
| M13 | MaxAB combines marketplace + fintech in Egypt, Morocco, Kenya; post-merger five markets | V-E, High |
| M14 | FutureLog provides hospitality procure-to-pay incl. purchasing, inventory, invoice processing, approvals, mobile workflow, supplier connectivity; HQ Switzerland + Dubai office | V-E, High |
| U12 | USD 21.54B measures hospitality/visitor-stay value, NOT hotel procurement spend or addressable marketplace GMV | V-E caveat |
| U13 | No public evidence for the WhatsApp/Excel/ERP procurement workflow claim; no reliable public spend mix by category; no hotel-specific DPO/credit terms | U |
| U14 | Factoring turnover conflicts: EGP 132B (BCR) vs EGP 113B / 930 companies (FRA-related press) | U |
| U15 | Whether funders require ETA acceptance/UUID in practice is unknown | U |
| U16 | Whether ETA obligations apply to the marketplace as principal, agent, issuer, processor or record-keeper requires transaction-specific legal review | U |
| U17 | Current 2026 hotel inventory and exact establishment count unverified (11,500 / LE182B single source only) | U |

## Additional conflicts for the debate

- **M01/U12 vs the AGENTS.md "$21.54B addressable market" claim.** The source measures hospitality
  value, not procurement GMV. Commercial claims built on it must be CONCEDED or re-scoped.
- **M12 vs "no local hospitality supplier" narrative.** Egyptian vendors already advertise bundled
  hotel procurement across the wedge categories. This directly challenges G01/G05 and the
  defensibility supplier-graph claim.
- **M13/M14/D02 vs the "no competitor" position.** Three categories are already occupied:
  horizontal marketplace+credit (MaxAB), hospitality procure-to-pay (FutureLog), and ETA-derived
  savings + sealed RFQ (Ultra).
- **U13 vs GTM/BD assumptions.** The WhatsApp/Excel current-state narrative is a planning
  assumption, not verified evidence. COO must downgrade it or produce primary research.
- **U15 vs E05/U05.** The ETA factoring gate is justified by an assumption about funder practice
  that is explicitly unverified. CRO and CFO must rule on whether the gate survives as a guardrail
  even if the commercial justification is unproven.
- **U16 vs G4.** ETA role ambiguity (principal/agent/issuer/processor) is a legal-review blocker;
  any claim that HV is "ETA-native" cannot be VALIDATED until resolved.

## From the architecture / DB truth review (ses_e05c14405ffeN2qOpcnTY0O319)

| ID | Claim | Class |
|---|---|---|
| A01 | Repo is a working versioned transactional v2 marketplace with partial server-side controls, but NOT structurally ready for the ADR-0002 decision plane | A + V-I |
| A02 | Zero decision-plane implementation: no `lib/planning/`, solver, auditor, proposal store or directive model; `PlanningRun`, `PlanningSignal`, `ApprovedPlanDirective`, `AuditVerification` absent from schema; ADR-0002 untracked and `Proposed` — "No runtime behaviour is authorized" | V-I |
| A03 | Active G8/G9 violations: live dashboards in `app/(app)/` (~23 subroutes), no `app/(dashboard)/`; all 106 API routes under `app/api/v2/`, zero under `app/api/v1/`; `next.config.ts:51-75` still configures CORS for a `/api/v1/*` that does not exist | V-I |
| A04 | Only `AuditLog` (manual SQL trigger, not migration-managed) and `NetworkTransactionEvent` (DB trigger) are append-only; `JournalEntry`, `JournalLine`, `AccountingEvent`, `EvidenceRecord` are mutable/soft-deletable — a correction CAN silently rewrite history | V-I |
| A05 | `(marketing)` and `(auth)` route groups ENFORCED; no `src/app/` ENFORCED; ETA invisible / REST-only inventory effectively ENFORCED | V-I |
| A06 | No client-side role state PARTIAL: `role-context.tsx` gone, but `lib/store.tsx:5,10-11` `LocalUser.role` + `AppProvider` hardcoded `roleMap`, `AppShell.tsx:154-158` client `Guard`, marketing `setRole` — dead/unwired, forbidden pattern still present | V-I |
| A07 | Server-side RBAC PARTIAL: `requirePermission` in only 35/106 API routes; 100/106 use `getActor()` + inline role checks; `proxy.ts:94-102` checks only `isAuthenticated`, no role matrix at edge (G2 not implemented) | V-I |
| A08 | Tenant scoping PARTIAL: `tenantWhereClause` exists, 116/163 models carry `tenantId`, 93/106 routes mention it; counterexamples `marketplace/route.ts:14-19` and `catalog/route.ts:15` query `Product` with no `tenantId`, `admin/pending-users/route.ts:17` lists platform-wide. Buyer discovery cross-tenant by design = undeclared G1 exception | V-I |
| A09 | Tenant index coverage PARTIAL: 26 tenant-bearing models lack any tenant-containing index (`JournalEntry:1692`, `InventorySnapshot:1710`, `CreditFacility:1605`, `Payment`, `Trip`, `AuthorityRule:1111-1140`) | V-I |
| A10 | Three catalogue counts resolved as DIFFERENT FILTERS, not one truth: 209 = `DirectoryProfile` PUBLISHED + reviewed + permitted (no vendor/price/stock); 4 = `Product` buyer-visible with resolved `EvidenceRecord` and verified active supplier; 100/68 = undocumented 2026-10-31 handover claim with no code path — not a source of truth. Exact SQL provided | V-I |
| A11 | SQLite→Postgres already resolved at source: `schema.prisma:7-8` + `migration_lock.toml` = postgresql, 71 migrations; but `package.json:41` still has `@prisma/adapter-better-sqlite3` and AGENTS.md is stale | V-I |
| A12 | Migration drift risk: out-of-band migrations with missing checksums, `prisma/manual/001_audit_immutability.sql` not migration-managed, one migration shipped Prisma schema text as SQL, `20261002000001_reconcile_live_schema` contains destructive drops | V-I |
| A13 | Solver data gaps: no `PlanningRun/Signal/Directive/Verification`; no dated occupancy/reservation, no Hotel `Event`, no `UsageEvent`/`InventoryMovement`, no on-hand batch/FEFO table, no `planning:*` permissions, no `AuthorityRule` dimensions for audit verdict/payment route/product drift/waste variance, no directive-bound credit reservation, no supplier-status enum, no change-control artifacts. Present foundations: `ToleranceRule`, `ChartOfAccount`, `JournalLine`, `Invoice.etaUuid/etaStatus`, `EtaDeadLetterJob` | V-I |
| A14 | `gen_random_uuid()` used in many migrations with no `CREATE EXTENSION pgcrypto` anywhere — safe on Neon, fails on fresh/older Postgres | V-I |
| A15 | Decimal risk: `parseFloat` in `accounting-ledger.ts:137-143` and `Number(priceEgp)` in `ingest-batch.ts:239` can break exact balance invariants | V-I |
| U18 | No live DB access used; live-row claims come from HANDOVER.md only. Deploy evidence "live schema verification 20 tables" vs 163 models is undefined scope | U |
| U19 | `AuditLog` append-only in production taken from docs, not a live `pg_trigger` query — must verify before relying on it | U |
| U20 | Review ran on branch `staging/5-code-stack-onboarding-coverage-operating-category`, ahead 5 of origin; ADR-0002 untracked — not on `main` | V-I |

## Additional conflicts for the debate

- **A02 vs the entire solver design.** The decision plane is greenfield, not an enhancement. ADR-0002 explicitly authorizes no runtime behaviour. The debate cannot treat any solver, auditor, L0–L3 or finance-gate capability as an existing asset.
- **A03 + C02 vs G8/G9.** The live tree violates the very guardrails the design brief assumed. Reconstruction must include migrating `app/(app)/` → `app/(dashboard)/` and `api/v2/` → `api/v1/`, or the owner must explicitly amend G8/G9. Huge scope difference — COO must re-estimate; CRO rules.
- **A08 vs G1.** Buyer discovery is cross-tenant by design but G1 says every query is tenant-scoped with one admin exception. Either declare and bound the discovery exception, or fix it. Not a preference — a guardrail ruling.
- **A04 vs solver evidence requirement.** Auditor verdicts must be immutable, but most candidate evidence tables are mutable at the DB level. Only the `NetworkTransactionEvent` trigger pattern is proven. CRO rules.
- **A10 resolves U02 but not G13.** 209 and 4 are different tables; the GTM conservative floor (4 buyer-visible products) was correct. But the 30-supplier × 8-SKU liquidity floor is still planning.
- **A13 vs G07/C12/E05.** GTM's week-1 V0 and the design V0 both assume occupancy, events, granular usage and batch data that do not exist in the schema. E05's ETA gate is also upstream of data that must first exist. Sequence must be rebuilt from zero.
- **A11 vs AGENTS.md.** Docs describe a future SQLite→Postgres migration that code has already completed. Documentation debt, not a build task.
- **A12 + U18/U19 vs any "verified live" claim.** Without a live schema/trigger query and a restorable backup, no planning migration can be called safe. CRO + CFO gate.

## From the data security audit (ses_e05c14404ffeybTREK7rRGkt2S)

Verdict: **FAIL** — CRITICAL 2 (1 active, 1 latent), HIGH 6, MEDIUM 6, LOW 2.

| ID | Claim | Class |
|---|---|---|
| DSO-01 | ACTIVE disclosure breach: `app/api/v2/opportunities/route.ts:9` returns `affectedSupplier.name` for `DETECTED` opportunities created at `compare/route.ts:44` — buyer reads supplier identity before RFQ/approval/PO/invoice | V-I, CRO VETO |
| DSO-02 | LATENT: `lib/payments/oliv/index.ts:467` sets `etaToken` into a funder referral URL — ETA credential in browser history, Referer and logs if wired | V-I, CRO VETO |
| DSO-03 | LATENT: `compare-drawer.tsx:109-117` + `compare-context.tsx:5-18` structurally show supplier name, price, stock, tier, city — unmounted today, mounting breaches the gate | V-I, CRO VETO |
| DSO-04 | Banned copy ships in both locales: `i18n/dictionaries.ts:82` EN / `:624` AR "every line shows its supplier, unit price in EGP, lead time and stock" | V-I, CRO VETO |
| DSO-05 | `authority-matrix.ts:489-585`: 20-char reason ✓, two admins ✓, before/after ✓, but `:581-582` escalated alert is TODO; `:560-572` writes `auditLog.create` with no hash/prevHash; `:522-527` no tenant ownership check; `logAudit` uses `tenantId:"default"`; `evaluateAuthorityMatrix` at `:673-674` is an allow-all stub | V-I, CRO VETO |
| DSO-06 | `verifyAuditChain()` exists at `tamper-proof.ts:149` but only called by `exportAuditLog` at `:229` — no scheduled job | V-I, CRO VETO |
| DSO-07 | Unscoped tenant-owned product reads: `catalog/route.ts:15`, `marketplace/compare/route.ts:22`, `assistant/route.ts:209`, `discovery/runs/route.ts:28` — anonymisation compensates, but no documented carve-out | V-I, CRO VETO on full G1 claim |
| DSO-08 | ~78 permission-helper calls across 106 routes; many rely on `getActor()` + inline `platformRole` checks — bypasses `RolePermission` delegation | V-I |
| DSO-09 | Invariant violation: `v2-auth.ts:11-19` says onboarding actor is never used in operational APIs; `alerts/route.ts:3,15` does | V-I |
| DSO-10 | `clerk-csp.ts:44` `connect-src` includes `https://invoicing.eta.gov.eg`, injected by `proxy.ts:51-55,64` — ETA endpoint browser-visible | V-I |
| DSO-11 | LATENT: `oliv/index.ts:442-469` funder referral URLs embed supplierName, supplierEmail, amount, invoice, taxId; uses `source=hotelsvendors` not `CHV000` | V-I, CRO VETO |
| DSO-12 | Agent bridge denylist too narrow (`sk-`, `gsk_`, `xai-`, `DATABASE_URL=`, `API_KEY=`, `Bearer`); `refs` unchecked; `ack` rewrites whole file; queue untracked but NOT gitignored | V-I |
| DSO-13 | No `app/api/v1/`; `proxy.ts:18-19` still names `/api/v1/products`, `/api/v1/contact`, `/api/v1/leads` as public — policy vs routing divergence | V-I |
| DSO-14 | `hv-release.tgz` (~149MB) ignored but present; `.gitignore:89` contains stray tool-error line | V-I, LOW |
| DSO-15 | PII encryption at rest / TLS termination UNVERIFIED from source; `kyc.ts:45,280-282` validates bank account but no field-level encryption found | U |
| DSO-16 | Controls that HOLD: session→tenant provenance sound (`v2-auth.ts:25-67`), no client-supplied tenant headers, `tenantWhereClause` spreads first/sets tenantId last (`scope.ts:21-32`), only 2/106 routes unauthenticated (health + public directory), ETA fail-closed sound (`eta/client.ts:187`), funder keys server-only, HMAC fails closed, one referral per invoice, buyer-safe anonymisers and P0 suppression tests exist | V-I |
| U21 | No browser / production telemetry used; latent findings have no callers found — severity is impact-if-wired, not current runtime exposure | U |
| U22 | `docs/ARCHITECTURE_OVERHAUL_PLAN.md` required by G11 does not exist; only a 4-line authority-matrix stub | U |
| U23 | Production Neon contains migrations absent from repo; schema RLS / field encryption / TLS cannot be verified from source | U |

## Additional conflicts for the debate

- **DSO-01 vs D07.** The design critic flagged the "every line shows its supplier" copy; the security officer found the same string AND an active API that actually does it. D07 is not merely a copy problem — it has a live data path. CRO veto stands until both are fixed.
- **DSO-05 + D09.** Two independent reviewers found the same Authority Matrix defects (alert TODO, chain-validation unverified). DSO-05 adds a tenant-ownership hole and an allow-all stub. G3 is not enforceable today.
- **DSO-07 + A08.** Both reviewers independently found unscoped tenant-owned product reads. Two routes named by both (`catalog`, `marketplace/compare`). Confirm and fix or bound.
- **DSO-16 vs DSO-01/07.** The security posture is genuinely mixed: strong session provenance, anonymiser helpers and tests coexist with a live disclosure breach. The panel may not generalise either "security is fine" or "security is broken" — it must rule per control.
- **DSO-02/11 vs E05/U15.** The ETA/funder data paths that justify the liquidity model contain credential-in-URL and PII-in-URL defects. Commercial dependency and security breach compound.
- **DSO-12 vs the bridge.** The bridge I have been using has a narrow secret filter and an unignored queue file. This is my own tooling — CRO rules on it like any other control.

## Status

All seven evidence reports received. Round 0 intake complete. Ready for Round 1 adversarial challenge.
