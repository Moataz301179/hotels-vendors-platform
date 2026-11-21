# Round 1 — Adversarial challenge register

**Source:** `hv-devils-advocate`, session `ses_e05bb1de7ffeVCBE37FHCJXATV`.
**Scope:** all 119 claims in `docs/business-model-debate-intake.md`, all ten tracks.
**Result:** 0 claims certified. Severity counts: FATAL 63, MAJOR 51, MINOR 5 (approximate).
**Rule:** a claim not challenged is certified. None were left unchallenged.

Track key: 1 core model · 2 validation · 3 friction · 4 profitability · 5 inputs · 6 architecture · 7 design · 8 DB truth · 9 data security · 10 cold start.
Format: `ID | TRACK | ATTACK | SEVERITY | EVIDENCE REQUIRED | KILL?`

## GTM / BD

`G01|10|Wedge has zero observed buyer behaviour; no named hotel, LOI or weekly par-level reorder record. U13 unverified current state; M12 shows local vendors already bundle the wedge.|MAJOR|Named 4–5 star Cairo LOIs + ≥4 weeks dated weekly replenishment records.|NO`
`G02|2|Secondary compilation; conflicts with M02 (USD 180 vs EGP 6,471 ≈ USD 135, ~33% gap). Occupancy proves nothing about procurement.|MAJOR|Primary CoStar/STR extract + same-currency reconciliation + buyer-behaviour dataset.|NO`
`G03|2|51.2% from one secondary snippet, same Mordor lineage as M01 — one source counted twice. "Share" denominator undefined.|MAJOR|Primary dated census defining denominator + independent second source.|NO`
`G04|2|Same lineage as M06; pipeline hotels are not open and cannot buy; no conversion rate.|MAJOR|Named source with date, project list, observed conversion-to-purchasing rate.|NO`
`G05|4|Invented EGP 200–400K/month; conflicts with locked 750K (1.9–3.75×) and E02's ~178 properties. 20 properties at midpoint = EGP 72M/yr.|MAJOR|Signed budgets or 12 months invoice history for ≥3 named properties reconciled to 750K.|NO`
`G06|10|"Broker" unnamed; 25% close rate asserted; 6–8 week cycle cannot fit 90-day plan with gates.|MAJOR|Named broker + dated activity log: 50 contacts, 20 qualified, 5 groups, elapsed days.|NO`
`G07|2|Circular: requires "≥70% solver acceptance VERIFIED" and "Finance signs directive" but A02/A13 prove no solver, auditor, directive model or permissions. Gate measures a non-existent capability.|FATAL|Live tenant-scoped solver, immutable auditor verdicts, directive model, measured acceptance series.|NO`
`G08|9|Tenant-private referred suppliers asserted without API proof; no supplier-status enum (A13), no TrustClaim (U11), no qualification in production.|MAJOR|Code + test proving HOTEL_APPROVED cannot become PLATFORM_VERIFIED + one real trail.|NO`
`G09|2|Mixes V-I fields with unsupported "ETA clearance" (U15/U16); declares batch/FEFO N/A when A13 shows no such table — capability absence mistaken for a decision.|MAJOR|Dated qualification run for ≥1 supplier with legal basis for "clearance".|NO`
`G10|4|Direct conflict: GTM supplier CAC 4,500 vs E09's 8,000 (1.78×). No time-and-motion; "≤5 days" incompatible with G09's checks.|MAJOR|Cost ledger for ≥10 suppliers with operator hours and reconciliation to 8,000.|NO`
`G11|10|Mathematically impossible today: hundreds of SKUs required but A10 finds 4 buyer-visible products. Conflicts with D04's 50–100/cluster.|MAJOR|Live SQL returning ≥240 buyer-visible SKUs with ≥3 qualifying suppliers per sub-category.|NO`
`G12|10|Self-defeating: hotels first see empty catalogue (A10); logistics before suppliers has nothing to carry; funders last makes 48h promise false during the sale.|MAJOR|Dated sequence with named partners proving value delivered before dependencies, or concession that order is reversed.|NO`
`G13|10|240 SKUs vs 4 (60×); D04 needs 50–100/cluster vs 30–60 total; E02 needs ~178 properties vs 12 (15×).|MAJOR|Live counts at named date + stated binding-gate order vs E02.|NO`
`G14|10|No named partner, MOU or dated meeting. chv000 is a code, not an integration. Distributors are channel-conflict actors (D12).|MAJOR|Signed MOUs + funder written confirmation of chv000.|NO`
`G15|2|Cannot pass its own gates: V0 uninstrumented (C07), V1/V2 need non-existent solver (A02), G06's cycle consumes 90 days.|FATAL|Recorded four-breakpoint V0 pass, live V1 verdicts, V2 mutation evidence, revised calendar naming each human.|NO`
`G16|3|Risk identified but unowned and unmeasured; F&B machinery does not exist so "creep" is greenfield work.|MINOR|Named owner, signed scope boundary, gate report.|NO`
`U01|2|The "locked" 150-property plan cites two documents that do not exist. The locked plan is unsourced.|MAJOR|Actual roadmap artefacts at real paths or concession that AGENTS.md targets have no source.|NO`
`U02|4|A10's "different filters" is an undocumented filter definition, not a live query; buyer-visible truth remains 4.|MAJOR|Live production SQL for both counts + buyer screenshot.|NO`

## Unit economics

`E01|4|Internally inconsistent: 1.430% of 187,500 = 2,681 but "67% of revenue" implies revenue ~4,000 (2.13% take). Two take rates in one row.|MAJOR|CFO recomputation with formula and reconciliation.|NO`
`E02|4|177.6 vs locked 150 (+18.4%) flips ~30% margin to 13.8% loss and EGP 4.95M/yr. Planning target cannot survive a formula.|FATAL|CFO python3 recomputation with stated inputs, reconciled to AGENTS.md.|NO`
`E03|4|Required 2.367% take exceeds the 2.0% tier and sits below the 2.5% tier E11 says is undefendable; required 887,794 GMV conflicts with G05's 200–400K and locked 750K.|FATAL|A take/GMV combination ≥2.367%, ≤2.0% authorized (U04), and buyer-verified. No averaging.|NO`
`E04|4|Tier break-evens (142/178/237) are arithmetic on an assumed mix; 1.5% needs 237 properties G06 cannot source; 2.5% gated on unmeasurable conditions.|MAJOR|CFO-verified tier mix + signed authorization to charge (U04).|NO`
`E05|4|ETA is simultaneously first viability failure and table stakes (D02); D06 proves submission disabled, A13 proves upstream data absent; funder practice unverified (U15).|FATAL|Live ETA submission + dated funder confirmation + CFO ruling on which role dominates.|NO`
`E06|4|Kill thresholds conflict: 12 months (economics) vs 18 (D11); 50% GMV downside has no named mitigation.|MAJOR|Single signed kill-threshold table + downside owner and funded response.|NO`
`E07|4|Funder carries 88-day gap with no funder, no term sheet, unverified practice and PII/credential defects (DSO-02/11). Zero balance-sheet exposure ≠ zero operational exposure.|FATAL|Executed funder term sheet + legal opinion + proof no funder token reaches a browser.|NO`
`E08|3|Capiter was horizontal FMCG — precisely what HV says it is not; analogy does not yield the policy. G10 commits EGP 270K onboarding while E07 assumes zero capital.|MAJOR|Like-for-like analogy + signed statement of who funds onboarding.|NO`
`E09|4|Self-declared assumption-driven LTV:CAC; no live cohort; CAC conflicts with G10.|MAJOR|Cohort data + CAC ledger + 4,500/8,000 reconciliation.|NO`
`E10|4|Tiers are code constants with chargeable:false, no authorization, no assignment, billing or revenue recognition. Gate conditions unmeasurable.|FATAL|Signed authorization + chargeable code path + production billing cycle.|NO`
`E11|4|If 2.5% is undefendable, the 2.367% blended take needed at 150 is unreachable — the claim's own logic makes the locked break-even insolvent.|FATAL|Live funder + defensible ≥2.367% basis, or formal concession that 150 is rejected.|NO`
`U03|4|4× conflict: FACTORING_REFERRAL_BPS = 50 (0.5%, EGP 1.69M/yr) in fee-math.ts:69 vs "2% per factored order" in working-backwards.md:20 (EGP 6.75M/yr).|FATAL|Owner decision on contractual rate + code update + CFO recomputation.|NO`
`U04|4|chargeable:false in 3 files; no owner authorization, assignment, billing or revenue recognition. Every revenue/LTV/BE number models unchargeable fees.|FATAL|Authorized chargeable path + successful production billing cycle.|NO`
`U05|9|47 files carry unqualified "48h" claims with no funder. Live misrepresentation exposure.|FATAL|Live funder proving 48h on real invoices, or removal from all 47 surfaces with sign-off.|YES`
`U06|2|All economics ran on staging ahead 5; ADR-0002 untracked. None of E01–E11 describes main.|MAJOR|Re-run on main at pinned commit with matching outputs.|NO`

## Defensibility

`D01|1|"32/100" has no rubric, weights, inputs or comparator — un-falsifiable score is not evidence.|MAJOR|Scoring rubric + two independent reproductions within tolerance.|NO`
`D02|1|Ultra allegedly markets the exact "moat" chain, killing the AGENTS.md differentiator. Devil attempted verification: domain did not resolve, search blocked (402/403) — currently unverified, not verified.|FATAL|Dated archived competitor page + CEO/CRO ruling on the differentiator decision.|NO`
`D03|1|Deepest moat is latent; A04 shows evidence tables mutable, A02/U10 show no decision plane or telemetry. A trail that does not exist is not a moat.|FATAL|Production lifecycle instances + live probe proving events cannot be rewritten.|NO`
`D04|1|All-four condition conflicts with G11/G13: 50–100/cluster vs 30–60 total; 12 months actuals impossible in 90 days; WAPE baseline undefined.|FATAL|Live density counts, 12-month actuals, defined WAPE baseline with ≥20% improvement, ≥70% acceptance, ≥95% VERIFIED.|NO`
`D05|8|Buyer-visible suppliers = 4; "100/68" has no code path; non-exclusive suppliers with no repeat orders create no switching cost.|MAJOR|Production SQL + ≥3 responders and repeat orders on ≥3 top-20 SKUs.|NO`
`D06|9|ETA fail-closed via ETA_SUBMISSION_ENABLED=false, no hardware signer. Every "ETA-native" claim is aspirational.|FATAL|Live accepted ETA invoice with eSeal + CRO legal ruling (U16).|NO`
`D07|9|Guardrail breach with live data path: DSO-01 shows the API actually returns supplier identity; banned copy at dictionaries.ts:82. CRO veto.|FATAL|Breach closed in code and copy + recorded production Hotel RFQ journey.|YES`
`D08|3|"VAT (14%)" hardcoded where ETA docs forbid inference; no /ar route. Invoice errors + blocks primary language.|MAJOR|Per-invoice ETA tax treatment + live /ar route with native-language test.|NO`
`D09|9|Alert TODO, no hash in audit write, no tenant check, tenantId:"default", allow-all stub. G3 not enforceable. CRO veto.|FATAL|Live rejection of over-threshold order, tenant check, hash-linked before/after, delivered alert.|YES`
`D10|1|Replicate-time ranges have no method and are irrelevant if capabilities already shipped.|MAJOR|Dated competitor teardown + method.|NO`
`D11|4|Kill threshold conflict 18 vs 12 months; E01's 1.430% contribution is already below D11's own 1.5% take-rate kill line.|FATAL|Single signed threshold table + measured current take above threshold.|NO`
`D12|1|Neutrality kill materialising: no funder + 48h promise forces cash exposure or broken promise; DSO-11 funder PII; distributors as partners (G14).|FATAL|Signed neutrality opinion + proof HV never holds inventory/cash + written supplier consent.|NO`
`U07|1|FutureLog scale from one bot-blocked secondary snippet with no date.|MAJOR|Dated primary source.|NO`
`U08|1|MaxAB-Wasoko $251M revenue unverified but frames the horizontal/vertical position.|MAJOR|Dated primary filing + evidence-based boundary.|NO`
`U09|1|Ultra funding unknown; cannot use as factual differentiator-killer while treating as "archetype".|MAJOR|Dated corporate evidence or downgrade D02 to hypothesis.|NO`
`U10|2|No production telemetry: lifecycle counts, ETA acceptance, RFQ completion, WAPE all unconfirmable. Validation hole under V1–V3.|FATAL|Production telemetry export with tenant-scoped lifecycle metrics.|NO`
`U11|9|No TrustClaim model; HOTEL_APPROVED/PLATFORM_VERIFIED distinction has no data-level enforcement.|MAJOR|TrustClaim model + test proving no false badge.|NO`

## Design

`C01|7|"FAIL" is a verdict by assertion with no independent browser log — same evidence quality as what it rejects.|MAJOR|Recorded browser session at four breakpoints with URLs and observations.|NO`
`C02|6|app/(dashboard)/ does not exist; live dashboard in deprecated app/(app)/. Live G8 breach. CRO rules.|FATAL|Migrated routes live + automated regression check.|YES`
`C03|7|globals.css light by default; dark in a separate check file; glass scattered. Three themes conflict with G7. CRO rules.|FATAL|Signed owner amendment or rebuilt single theme + 1440 production screenshot.|YES`
`C04|7|A request for a binary decision is governance demand, not a product claim; all design claims conditional on an absent decision.|FATAL|Signed YES/NO owner decision with date.|NO`
`C05|7|None of the four named primary screens has a route; Supplier Central audited BROKEN/blank.|FATAL|Four live routes rendering non-blank at 1440/1024/768/390.|NO`
`C06|7|No role task completes on its named screen; all actions are outward Links. "Control surface" thesis is falsified — navigation, not control.|FATAL|Recorded browser task completions with before/after state.|NO`
`C07|7|Harness checks 390px only on /dashboard, logs title/url/contentLength — cannot detect clipping. V0 definition of done uninstrumented.|FATAL|Four-breakpoint harness across four roles with layout assertions blocking merge.|NO`
`C08|7|Empty-state copy mixed with populated numbers and supplier names, no DEMO label; zero DEMO FIXTURE strings in app/**.|FATAL|Two asserted data modes with explicit DEMO labelling, verified in-browser.|YES`
`C09|9|hovin-phone-mockup.tsx claims "no fabricated data" while emitting fabricated IDs, "FM Group · Cairo", "Sharm Resort", "ETA 14:20", "48h cash-out". CRO veto.|FATAL|Fabricated values removed or labelled DEMO + disclosure review + 390px screenshot.|YES`
`C10|7|Gradient dashboards and off-system INVO tokens breach G7; 151–208px empty cards and broken panels measurable but no browser evidence attached.|FATAL|Browser-verified anti-slop pass at four breakpoints + signed G7 checklist.|NO`
`C11|9|HOVIN companion uses consumer Orders/Deliveries/Invoices tabs with supplier identity, pricing and "48h cash-out" at 390px.|FATAL|Rebuilt mobile workflow with no identity/pricing pre-gate, verified at 390px.|YES`
`C12|2|Ten conditions are a target; C12 vs G15 unresolved — week-1 V0 vs four new routes and a harness the repo lacks.|MAJOR|All ten conditions browser-checked + COO-signed re-estimate.|NO`

## Egypt market

`M01|1|Two URLs syndicated from one Mordor estimate; U12 says figure is hospitality value not procurement GMV, yet AGENTS.md calls it addressable market.|FATAL|Primary methodology + bottom-up procurement GMV denominator.|YES`
`M02|3|CoStar-derived secondary; conflicts with G02's USD 180 ADR.|MAJOR|Primary dataset with date, currency, FX reconciling G02/M02.|NO`
`M03|3|One operator is not a market; 83% foreign guests undated; says nothing about procurement.|MINOR|Dated disclosure + multi-operator sample if used market-wide.|NO`
`M04|3|Tourist arrivals are not procurement demand; no volume/mix/payment link.|MINOR|Dated series linking arrivals to property POs.|NO`
`M05|2|Self-admitted stale (March 2024) for a 2026 decision; cannot be a denominator.|MAJOR|2026 primary inventory reconciled with U17.|NO`
`M06|3|Same lineage as G04; pipeline is not purchasing capacity; no conversion rate.|MAJOR|Primary pipeline dataset with conversion-to-purchasing.|NO`
`M07|3|Generic qualitative liquidity pressure, not hotel-specific, used to justify 88-day gap and 48h promise.|MAJOR|Hotel-specific DPO/credit terms from named properties + funder term sheet.|NO`
`M08|3|General VAT rate is not per-invoice treatment; D08 shows hardcoded 14%.|MAJOR|ETA-issued per-line tax treatment + hardcoded rate removed.|NO`
`M09|1|Regulation real, but used to imply HV capability; D06 proves submission disabled.|MAJOR|Live accepted ETA invoice issued through HV + legal ruling.|NO`
`M10|8|Five-year retention conflicts with A04: evidence tables mutable/soft-deletable, so retained evidence can be rewritten.|FATAL|Live retention package with DB-level append-only triggers on all evidence tables + tamper test.|YES`
`M11|10|Five conflicting factory counts spanning ~3×; approved cluster sequencing rests on unresolved denominator.|MAJOR|Dated primary registry, one count per cluster, method.|NO`
`M12|1|Existence-only evidence, but directly falsifies "no local hospitality supplier" narrative and supplier-graph moat.|FATAL|Evidence named vendors cannot supply the wedge at quality/ETA/price, or concession.|NO`
`M13|1|Capability exists; "horizontal not vertical" is positioning, not evidence MaxAB cannot enter.|MAJOR|Dated competitor capability map + barriers to entry.|NO`
`M14|1|FutureLog already provides the decision-plane workflow A02 lacks. "Zero Egyptian presence" is absence of evidence.|FATAL|Dated Dubai office source + evidence-backed reason incumbents cannot serve Egypt.|NO`
`U12|4|USD 21.54B is hospitality/visitor-stay value, not procurement GMV; no defensible denominator offered.|FATAL|Sourced bottom-up procurement GMV calculation replacing the headline.|YES`
`U13|10|WhatsApp/Excel/ERP pain narrative unverified; no reliable category spend mix or hotel DPO. Product's reason to exist is an assumption.|FATAL|Primary research: ≥10 named hotel procurement interviews with recorded workflows, spend mix, credit terms.|YES`
`U14|4|Factoring turnover conflict (132B vs 113B/930 companies) surfaced not reconciled; liquidity sizing unsupported.|MAJOR|Dated primary FRA/BCR publications reconciling definitions.|NO`
`U15|4|Whether funders require ETA acceptance in practice is unknown, yet E05/E10/E07 and the factoring gate depend on it.|FATAL|Written dated funder confirmation of exact ETA evidence required.|YES`
`U16|1|HV's ETA role (principal/agent/issuer/processor/record-keeper) unresolved; no "ETA-native" claim can be validated.|FATAL|Signed transaction-specific legal opinion mapping obligations to controls.|YES`
`U17|2|2026 inventory and establishment count unverified from single source; denominator for BE and share.|MAJOR|Dated primary 2026 registry with method.|NO`

## Architecture / DB truth

`A01|6|"Working transactional marketplace" is code-presence; U10/A07/A08 mean a green build cannot establish production behaviour.|MAJOR|Production health/transaction telemetry for a named period.|NO`
`A02|6|Verified zero decision plane: no lib/planning/, no solver/auditor/directive, zero planning models, ADR untracked and authorizing no runtime behaviour. Every solver claim is greenfield.|FATAL|Deployed tenant-scoped decision plane with recorded verdicts in production.|YES`
`A03|6|Verified live G8/G9 breaches: dashboards in app/(app)/, 105 routes in api/v2/, none in api/v1/, stale CORS for nonexistent v1. CRO rules.|FATAL|Migrated routes live + automated checks enforcing G8/G9.|YES`
`A04|8|Only AuditLog (manual SQL) and NetworkTransactionEvent append-only; journals, accounting events, EvidenceRecord mutable. History can be silently rewritten. CRO rules.|FATAL|DB-level append-only on all evidence tables + live tamper test.|YES`
`A05|6|"Enforced" too strong: conventions without automated regression gates; DSO-10 shows ETA endpoint in browser CSP.|MAJOR|CI checks failing on src/app/, client ETA references, ETA in browser CSP.|NO`
`A06|6|G2 breach even unwired: lib/store.tsx LocalUser.role + roleMap, AppShell client Guard, marketing setRole — forbidden pattern remains available.|FATAL|Removal of all client role/tenant state + test proving clients cannot set them.|YES`
`A07|9|requirePermission in only 35/106 routes; ~100 rely on getActor()+inline checks bypassing RolePermission; edge checks auth only. CRO rules.|FATAL|Every route calling requirePermission + edge role matrix + under-privileged rejection test on all 106.|YES`
`A08|9|Unscoped tenant-owned product reads in catalog, compare, assistant, discovery/runs, confirmed twice (A08/DSO-07). No declared G1 carve-out. CRO rules.|FATAL|All queries scoped or signed bounded carve-out with field allowlist + cross-tenant pentest.|YES`
`A09|6|26 tenant-bearing models lack tenant index. At 10× volume, timeouts invite workaround queries bypassing scoping.|MAJOR|Migration adding tenant composite indexes + EXPLAIN plans at production volume.|NO`
`A10|8|"Different filters" rests on SQL never run against production; 209/4/100-68 have no live arbiter; buyer sees 4.|MAJOR|Live production query for all three counts + buyer screenshot.|NO`
`A11|8|Schema Postgres but package.json:41 still ships better-sqlite3 adapter and AGENTS.md describes a completed migration as future.|MAJOR|Deployment config proving Postgres adapter only + live version query.|NO`
`A12|8|Out-of-band migrations with missing checksums, manual audit SQL, a migration shipping schema text as SQL, destructive reconciliation. No backup demonstrated. CRO+CFO gate.|FATAL|Full restore drill in staging + migration integrity check with checksums.|YES`
`A13|5|Verified data absence: no planning models, dated occupancy/reservation, Hotel Event, UsageEvent, batch/FEFO, planning permissions or AuthorityRule dimensions. Solver inputs do not exist.|FATAL|Production tables with dated tenant-scoped evidence-linked inputs and freshness SLA + permissions.|YES`
`A14|8|gen_random_uuid() with no pgcrypto extension anywhere; works on Neon by accident.|MAJOR|Clean Postgres build from migrations + smoke test, or signed Neon-only constraint.|NO`
`A15|4|parseFloat and Number() in ledger/ingest can break exact balance invariants. For a fee engine this is not minor.|FATAL|Fixed-point/decimal arithmetic + property test proving balance invariants.|NO`

## Data security

`DSO-01|9|ACTIVE disclosure: opportunities/route.ts:9 returns affectedSupplier.name on DETECTED opportunities. Buyer sees identity before RFQ/approval/invoice. CRO absolute veto.|FATAL|API no longer selects identity at DETECTED + production test showing identity only after approval and invoice.|YES`
`DSO-02|9|LATENT credential leak: oliv/index.ts:467 sets etaToken into funder referral URL. CRO absolute veto.|FATAL|Removal from all URLs + test proving no ETA credential in query string or browser header.|YES`
`DSO-03|9|LATENT gate breach: compare-drawer/context structurally render supplier name, price, stock, tier, city; unmounted but one mount away.|FATAL|Fields removed from buyer path + test proving they cannot render at any RFQ stage.|YES`
`DSO-04|9|Verified banned copy "every line shows its supplier, unit price in EGP, lead time and stock" in EN and AR.|FATAL|Copy rewritten both locales + CONTEXT.md sign-off.|YES`
`DSO-05|9|Verified multi-defect G3 breach: allow-all stub, TODO alert, no hash, no tenant check, tenantId:"default". CRO absolute veto.|FATAL|Live over-threshold rejection + tenant ownership + hash-linked before/after + delivered alert.|YES`
`DSO-06|9|verifyAuditChain() only called by exportAuditLog; no scheduled job. Tampering can persist. CRO veto.|FATAL|Scheduled verification job with alerting + live run log.|YES`
`DSO-07|9|Unscoped tenant-owned product reads in four routes; anonymisation compensates but no carve-out. Corroborated by A08. CRO veto on full G1 claim.|FATAL|Scoped queries or signed carve-out with allowlist + cross-tenant pentest.|YES`
`DSO-08|9|~78 helper calls across 106 routes; inline platformRole checks bypass RolePermission delegation.|FATAL|All authorization through requirePermission with role/tenant test matrix.|YES`
`DSO-09|9|Invariant violation: v2-auth.ts says onboarding actor never in operational APIs; alerts/route.ts:3,15 uses one.|FATAL|Removal + architectural test enforcing invariant.|NO`
`DSO-10|9|ETA endpoint in browser connect-src injected by proxy.ts — conflicts with G4 invisibility. CRO veto.|FATAL|ETA endpoints removed from browser CSP + test proving no client-visible ETA URL/key.|YES`
`DSO-11|9|Verified: oliv/index.ts embeds supplierName, email, amount, invoice, taxId in funder URLs; source=hotelsvendors not CHV000. CRO veto.|FATAL|Whitelisted minimal payload with CHV000, no PII in URLs, funder written confirmation.|YES`
`DSO-12|6|Bridge denylist narrow, refs unchecked, ack rewrites whole file, queue untracked but not gitignored. My own tooling.|MAJOR|Expanded denylist, append-only queue, gitignore, leak test.|NO`
`DSO-13|6|No api/v1 while proxy.ts names /api/v1/* paths as public — G9 divergence.|FATAL|Routes at api/v1 with reconciled public list + resolution test.|YES`
`DSO-14|9|hv-release.tgz present though ignored; stray .gitignore line.|MINOR|Removal of artifact and stray line.|NO`
`DSO-15|9|PII encryption at rest and TLS termination unverified from source; kyc.ts validates bank accounts but no field encryption found.|FATAL|Live ciphertext sample from production DB + TLS termination config.|NO`
`DSO-16|9|"Controls that hold" cannot be generalised; each needs its own production ruling.|MAJOR|Per-control production tests with tenant-crossing and negative cases, CRO-signed.|NO`
`U21|2|No browser/telemetry; latent findings have no callers found — severity is impact-if-wired, equally no evidence they are safe.|MAJOR|Call-graph analysis + production request trace proving reachability.|NO`
`U22|6|docs/ARCHITECTURE_OVERHAUL_PLAN.md required by G11 does not exist; only a 4-line stub. Project's own pre-write rule blocks authority work.|FATAL|Actual G11 document at stated path, dated and signed, before further authority work.|YES`
`U23|8|Production Neon has migrations absent from repo; RLS/encryption/TLS unverifiable. Source of truth unfalsifiable.|FATAL|Production schema/trigger/RLS dump with checksums reconciled + restorable backup.|YES`

## Kill recommendations (ranked)

1. DSO-01 — active supplier-identity disclosure; absolute CRO veto.
2. DSO-05 / D09 — Authority Matrix is an allow-all stub; G3 is fiction.
3. E02/E03 vs locked 150 — 178 vs 150 flips margin to loss.
4. U04 — every fee is chargeable:false; no revenue mechanism behind any number.
5. A02 — zero decision plane; no solver/auditor/directive.
6. U12 / M01 — $21.54B is hospitality value, not procurement GMV.
7. U05 — unqualified 48h payout claims in 47 files with no funder.
8. A08 / DSO-07 — unscoped tenant-owned reads, twice confirmed.
9. U15 / E05 / E07 — liquidity model rests on unverified funder practice.
10. C02/C03/C08/C09/C11 — live G7/G8 and honest-state/disclosure breaches.

## Unchallenged claims

None. Closest and why each still fails: D06 (accurate about today's build, not production), A11 (true in schema, contradicted by adapter and unverifiable in prod), E08 historical fact (policy inference non-falsifiable), M08/M09 (correct generalities used to imply HV capability).

## Single weakest assumption

**That a licensed funder exists and will pay suppliers within 48 hours against an ETA-gated invoice, while HV holds no cash and no inventory.** It is load-bearing for the revenue tier (E10/E11), break-even (E03), first viability failure (E05), cash-gap model (E07) and neutrality guardrail (D12) simultaneously — yet no funder is provisioned, funder ETA practice is unknown (U15), funder code paths leak ETA tokens and PII into URLs (DSO-02/11), 47 surfaces promise the outcome (U05), and HV's legal role is undefined (U16). Remove it and the four-sided marketplace collapses into a two-sided catalogue with an unproven solver — exactly what A02 and U13 describe today.

**Devil's overall verdict:** the model fails on security guardrails, evidence quality and its own arithmetic before Egyptian reality is reached.
