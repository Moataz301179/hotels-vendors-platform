# Debate V2 — Round 0 claim register

**Status:** Building. Seats report into this file as they land; IDs are fixed on first write and are used by the Devil's Advocate and Executive Panel in Rounds 1–3.
**Premise:** `docs/debate-v2-dual-model-premise.md`. Void single-model run: `docs/debate-archive/2026-11-20-single-rfq-premise/`.

**Classes:** `[V-E]` verified external/source-active · `[V-I]` verified internal/repo (latent) · `[A]` assumption · `[P]` planning input/premise, not achievement · `[U]` unverified/conflicting.
**Lanes:** `A` sealed anonymous RFQ · `B` direct sourcing via supplier-owned websites · `BOTH`.

## Seat status

| Seat | Prefix | Status |
|---|---|---|
| Egypt market | `D2-M##` | **Received** |
| Unit economics | `D2-E##` | **Received** |
| Defensibility | `D2-D##` | **Received** |
| GTM / cold start | `D2-G##` | **Received** |
| Architecture + DB truth | `D2-A##` | **Received** |
| Data security | `D2-S##` | **Received** |
| Design | `D2-C##` | **Received** |

## ID normalization (do this before any downstream round)

Five seats emitted their own local `D2-U##` sequence, which made `D2-U01` refer to five different claims. IDs must be unique for the Devil and panel. Each seat's U-claims are therefore folded into that seat's own prefix series. **No claim content changed — IDs only.** Downstream rounds must use the normalized IDs below, never the raw seat IDs.

| Seat | Raw U range | Normalized range |
|---|---|---|
| Defensibility | `D2-U01`–`D2-U10` | `D2-D23`–`D2-D32` |
| GTM | `D2-U01`–`D2-U05` | `D2-G16`–`D2-G20` |
| Data security | `D2-U01`–`D2-U04` | `D2-S26`–`D2-S29` |
| Architecture | `D2-U01`–`D2-U08` | `D2-A26`–`D2-A33` |
| Design | `D2-U01`–`D2-U06` | `D2-C22`–`D2-C27` |
| Unit economics | `D2-U01`–`D2-U10` | `D2-E18`–`D2-E27` |
| Egypt market | `D2-U01`–`D2-U15` | `D2-M21`–`D2-M35` |

---

## From the defensibility report

Source session: `ses_e05b086c7ffc1h0Bdfv7DstL8x`. Verified externally via `r.jina.ai`: FutureLog site reachable (header 2026-10-22) with approvals, inventory, unified invoices, mobile P2P and multi-jurisdiction e-invoicing; Dubai case study (Novotel DWTC). `maxab.co` and `ultrahospitality.ai` did not resolve; `maxab.com` 404; `wasoko.com` resolves with a 2022-dated pan-African distribution model. `websearch` returned 402 — tool failure, not evidence.

### Scoring result

| Weight | Dimension | Score /5 | Points |
|---|---|---|---|
| 25% | Verified supply graph depth, provenance, exclusivity | 1 | 5.0 |
| 20% | Per-property demand data + solver lift | 0 | 0 |
| 20% | Governed evidence trail as system of record | 2 | 8.0 |
| 15% | Regulatory / ETA compliance position | 0 | 0 |
| 10% | Network effect and switching cost | 0 | 0 |
| 10% | Neutrality and trust | 1 | 2.0 |
| **100%** | **Total** | | **15/100** |

Deliberately lower than the void 32/100; no uplift from the Lane B pivot. Requires two independent reproductions within ±5 points to count as more than judgement.

### Claims

| ID | Claim | Class | Lane |
|---|---|---|---|
| D2-D01 | Defensibility re-score is 15/100 under the dual model; no uplift from the pivot | A (rubric from V-I inputs) | BOTH |
| D2-D02 | Supplier-website data engine is not a moat: 94 source records, 0 provenance-tagged, readiness false, register `RESEARCH_CANDIDATE_ONLY`; only `INTERNALLY_AUTHORED` specs pass | V-I | B |
| D2-D03 | Local Egyptian vendors already bundle hotel supply; "no local supplier" narrative contradicted | V-E (medium) | B |
| D2-D04 | MaxAB-Wasoko marketplace + fintech capability exists; current 2026 scale unverified | V-E capability, U scale | B |
| D2-D05 | FutureLog sells hospitality P2P: approvals, inventory, unified invoices, mobile P2P, e-invoicing regulation handling; Dubai case study | V-E | A, B |
| D2-D06 | "ETA-native differentiator" downgraded to hypothesis: submission fail-closed, signer incomplete, HV legal role unresolved | U + V-I | BOTH |
| D2-D07 | UltraHospitality.AI claim unverified both directions: domain did not resolve; prior 402/403 | U | BOTH |
| D2-D08 | Sealed RFQ tested but no production Hotel journey; `dictionaries.ts:82` still ships "every line shows its supplier, unit price in EGP, lead time and stock" — Lane A breach and Lane B overclaim | V-I | A; B |
| D2-D09 | Ingestion adapters exist but no provenance-reviewed supplier-website pipeline; readiness exited 2 against 10,000-SKU target | V-I | B |
| D2-D10 | Execution trail partial: `NetworkTransactionEvent` DB-trigger append-only; `AuditLog` manual trigger; `EvidenceRecord`/journals mutable; Authority Matrix allow-all stub + alert TODO | V-I | BOTH |
| D2-D11 | Per-property consumption data asserted only: no planning models, solver, dated occupancy, usage, batch/FEFO | V-I | BOTH |
| D2-D12 | No `/ar` route evidenced; "VAT (14%)" hardcoded where ETA guidance forbids inferring rate | V-I | BOTH |
| D2-D13 | Lane A network effects asserted: ≥3 responders per SKU and repeat orders not evidenced in production | A + U | A |
| D2-D14 | Lane B has no demand-side network effect; public supplier sites are non-rival; no exclusivity | V-I + A | B |
| D2-D15 | Data moat only if WAPE ≥20% vs pre-registered baseline, ≥70% acceptance, ≥95% VERIFIED | P | BOTH |
| D2-D16 | Switching costs unevidenced: referred suppliers tenant-private but no `HOTEL_APPROVED` ≠ `PLATFORM_VERIFIED` enforcement, no TrustClaim | V-I | BOTH |
| D2-D17 | Candidate-moat thresholds: ≥50 provenance-reviewed sites/cluster, ≥3 sources/top-20 SKU, ≥12mo actuals, WAPE ≥20%, ≥70% acceptance, ≥95% VERIFIED, ≥95% ETA UUID, 100% hash-linked append-only | P | BOTH |
| D2-D18 | Authority Matrix becomes moat only as auditor-accepted system of record, not merely code | V-I + P | BOTH |
| D2-D19 | Lane B funder bridge is proposal, not facility: `chv000` only, awaiting agreement, synthetic preview, no funder | V-I | B |
| D2-D20 | Neutrality designed not settled; agency invoice split documented; storefront visibility + funder routing raise drift risk | V-I + A | B |
| D2-D21 | Time-to-replicate estimates have no method | A | BOTH |
| D2-D22 | No production telemetry: lifecycle counts, ETA acceptance, RFQ completion, WAPE unconfirmable | U | BOTH |
| D2-D23 | UltraHospitality.AI existence and marketing claims (was D2-U01) | U | BOTH |
| D2-D24 | ETA-native differentiator as defensible position (was D2-U02) | U | BOTH |
| D2-D25 | FutureLog "zero Egyptian presence, no ETA integration, no local supplier network" (was D2-U03) | U | BOTH |
| D2-D26 | MaxAB-Wasoko "$251M revenue, 450K+ merchants" (was D2-U04) | U | B |
| D2-D27 | "No local hospitality supplier" / "no ETA-native hospitality platform" (was D2-U05) | U, partly contradicted | BOTH |
| D2-D28 | Per-property consumption data exists and sharpens a solver (was D2-U06) | U | BOTH |
| D2-D29 | Funders require ETA acceptance/UUID in practice (was D2-U07) | U | B |
| D2-D30 | HV drifted into reseller of record or cash/inventory custody (was D2-U08) | U | B |
| D2-D31 | Suppliers consent to Lane B identity display and funder routing (was D2-U09) | U | B |
| D2-D32 | Live counts: verified suppliers/cluster, ETA acceptance %, WAPE, repeat-order rate, RFQ completion (was D2-U10) | U | BOTH |

### Cross-cutting findings

- **No live moat in either lane.** All network effects, switching costs and data moats are asserted only. D2-D17 is the pass condition, currently unmet or unmeasured.
- **Neutrality is harder under Lane B**, not easier: HV sits visibly between buyer, supplier and funder; supplier storefront visibility becomes a commercial lever.
- **Surviving moat shape:** rights-cleared, provenance-tagged, human-reviewed, freshness-monitored supplier data tied to a hospitality taxonomy — only if suppliers grant it exclusively or preferentially.
- **Deepest latent moat:** the governed, hash-linked execution trail (partial today, D2-D10).
- **Kill criteria:** keyed to D2-D17a–f, D2-D10, D2-D18, D2-D30 and D2-D20.

---

## From the GTM / cold-start report

Source session: `ses_e05b086c4ffcLeEK9gr1yw4SYx`. Only named human in evidence: **Moataz Mohamed Abdel Ghani** (`HANDOVER.md:166`). Every other actor is a role with no person named. Hours are owner estimates `[A]`, not time-and-motion records. No pilot, MOU or partner commitment is claimed signed.

### Claims

| ID | Claim | Class | Lane |
|---|---|---|---|
| D2-G01 | Day-one Lane B asset is a candidate list only: 8 named supplier website URLs in `data/staging/egypt-hospitality-supplier-register.v1.json`, all `RESEARCH_CANDIDATE`, observed 2026-10-11; the 68 suppliers / 52 hotels in `data/egyptian-market-v2.json` and `data/coastal-hotels.json` are seeds, not permissioned supply or properties | V-I | B |
| D2-G02 | Owner-confirmed premise: zero properties, no provisioned funder, no live ETA, no rights-cleared catalogue; corroborated by `startup-discovery-profiles.md:26-38`, `funder-gateway.md:5`, `ETA_SUBMISSION_ENABLED=false`, `audit-real-data.md:307` | V-I | BOTH |
| D2-G03 | No live production query or buyer screenshot produced to prove the four zeros; counts rest on repo documents and owner premise | U | BOTH |
| D2-G04 | The 8 websites are not rights-cleared: `RESEARCH_CANDIDATE_ONLY`, 94 source records, 0 provenance-tagged, `materializationReady:false`, publication hold until permission and human review | V-I | B |
| D2-G05 | Count conflict: 4 buyer-visible Products (Nov 17) vs 209 published DirectoryProfile specs (Nov 19) vs 100-products/68-suppliers claim; the 209 are supplier-neutral reference specs, not Lane B offers | U | BOTH |
| D2-G06 | Honest best cold start: sell nothing executable on day one — 8-website candidate list, permission requests, Lane A reference catalogue, hotel discovery interviews. No paid pilot, demand assumption, funding promise or ETA claim | A | BOTH |
| D2-G07 | Correct activation order: supplier-website ingestion + rights clearance → written funder agreement mapping `chv000` → ETA capability → hotel beachhead execution. Hotel interviews start week 1 in parallel; no funded offer before gates 2 and 3 | A from V-I | BOTH |
| D2-G08 | Hotels-first rejected: with 0 permissioned SKUs a hotel sees an empty/unlawful catalogue, a funder has no ETA-linked evidence, ETA verification is the funder's independent check | A + V-I | B |
| D2-G09 | Minimum verifiable day-one floor: 8 permissioned websites × ≥5 rights-cleared SKUs = ≥40 SKUs across ≥3 categories; ≥2 properties with named LOI or shadow data; ≥1 funder with written `chv000`; ≥2 repeat orders/property/4w. Rights-cleared catalogue binds first; repeat orders bind last | P | BOTH |
| D2-G10 | Day-one actuals: 0 permissioned websites, 0 rights-cleared SKUs, 0 properties, 0 funders, 0 repeat orders | V-I premise + U live | B |
| D2-G11 | Old Cairo 4–5 star housekeeping/laundry wedge not validated: was [A] only, no named hotel, LOI or ≥4 weeks dated reorders; dual model adds requirement for permissioned website | U/A conceded | BOTH |
| D2-G12 | `chv000` is a referral code, not an integration; no funder MOU, adapter or credential; 48h clock starts only after active facility, released eligible invoice evidence and funder approval | V-I | B |
| D2-G13 | Hotel decision unit unverified: signer, user and money approver are design assumptions, not named people at a named property | U | BOTH |
| D2-G14 | Partner lists are targets only (Suplyd / Qio / VerQuote / La2e); no dated meeting, permission, logistics or ERP agreement | U | B |
| D2-G15 | Shadow-mode gate applies: solver/auditor on real tenant data, outputs `INFERENCE`, auditor verdicts, consistent parent-child hashes, no unintended writes; green build does not pass V1 | V-I | A; B trail |
| D2-G16 | Live state of the four zeros not independently verified; no live query artefact (was D2-U01) | U | BOTH |
| D2-G17 | Cluster density claims carried in AGENTS.md but cited roadmap docs absent; sequence is planning, not verified density (was D2-U02) | U/P | B |
| D2-G18 | Lane B revenue undefined; 2% doc vs 0.5% code vs `chargeable:false`; no settled fee basis (was D2-U03) | U | B |
| D2-G19 | No ETA legal role opinion, no submission, no accepted invoice — now core-path (was D2-U04) | U + V-I | BOTH |
| D2-G20 | No named human beyond owner for any hotel, supplier, carrier, funder, associations, ERP or reviewer (was D2-U05) | U | BOTH |

### Concessions

- Day one Lane B has **supply candidates, not a marketplace**; all demand assumptions conceded.
- Old Cairo wedge survives only as a hypothesis; needs named LOI + ≥4 weeks reorders + permissioned website.
- Binding gate: rights-cleared supplier-website catalogue. Repeat orders are the final proof gate.
- `chv000` referral only; no funder MOU. ETA capability and legal role remain open.

---

## From the data-security report

Source session: `ses_e05b086c2ffdCd8ufC2fp0g6Sf`. Branch `staging/5-code-stack-onboarding-coverage-operating-category` @ `389f1d3d`. **Verdict: FAIL.** CRITICAL 10, HIGH 8, MEDIUM 6, LOW 4.

### Claims

| ID | Claim | Class | Lane | Severity | Veto |
|---|---|---|---|---|---|
| D2-S01 | ACTIVE disclosure: `opportunities/route.ts:9` selects `affectedSupplier.name` on all statuses, incl. DETECTED, to HOTEL/ADMIN | V-E | A | CRITICAL | YES |
| D2-S02 | LATENT compare-drawer renders name/price/stock/tier/city; not mounted; stock gated in both lanes | V-I | A+B | HIGH | YES |
| D2-S03 | Banned copy still ships EN `dictionaries.ts:82` + AR; stock framing gated both lanes | V-E | A+B | HIGH | YES |
| D2-S04 | Buyer-safe anonymisers present and applied; does NOT cure S01 | V-E | A | LOW | NO |
| D2-S05 | `etaToken` set into funder URL `oliv/index.ts:467`; latent; mechanism unacceptable any lane | V-I | BOTH | CRITICAL | YES absolute |
| D2-S06 | Supplier/hotel name, email, invoice, amount, taxId in funder URL; `source=hotelsvendors`; mechanism unacceptable | V-I | BOTH | CRITICAL | YES absolute |
| D2-S07 | Referral inconsistency: CHV000 in copy but HMAC token uses `PARTNER_ID='HOTELSVENDORS_GLOBAL_001'` | V-E | B | HIGH | YES |
| D2-S08 | `evaluateAuthorityMatrix()` returns `{allowed:true}` unconditionally at `authority-matrix.ts:673-674` | V-E | BOTH | CRITICAL | YES |
| D2-S09 | adminOverride: alert TODO, audit write bypasses hash chain, no tenant check, `tenantId:'default'`; dual-admin + 20-char reason do hold | V-E | BOTH | CRITICAL | YES |
| D2-S10 | `verifyAuditChain()` only called by export; no scheduled job | V-E | BOTH | HIGH | YES |
| D2-S11 | Unscoped tenant-owned reads in catalog/compare/assistant/discovery routes; anonymisers mitigate but no carve-out | V-E | BOTH | HIGH | YES |
| D2-S12 | `requirePermission` in 35/106 routes; ADMIN blanket allow; per-user grants contradict role-only rule | V-E | BOTH | HIGH | YES |
| D2-S13 | Onboarding actor used in operational alerts route, contradicting `v2-auth.ts:11-19` | V-E | BOTH | MEDIUM | NO |
| D2-S14 | No client-side role state; `role-context.tsx` absent; `lib/store.tsx` mirrors server role for UI only — control holds | V-E | BOTH | LOW | NO |
| D2-S15 | ETA endpoint in browser `connect-src` via `clerk-csp.ts:44` + `proxy.ts` — G4 breach | V-E | BOTH | HIGH | YES |
| D2-S16 | AES-256-GCM encryption implemented but ZERO callers; "PII encrypted at rest" false in code | V-E | BOTH | CRITICAL | YES |
| D2-S17 | TLS termination unverifiable from source; HSTS present | U | BOTH | MEDIUM | NO |
| D2-S18 | Secret hygiene holds: `.env*` ignored, server-only keys, HMAC fails closed | V-E | BOTH | LOW | NO |
| D2-S19 | Agent bridge denylist narrow, refs unchecked, queue untracked and not gitignored | V-E | BOTH | MEDIUM | NO (veto if used for funder data) |
| D2-S20 | Contact email logged when SMTP unconfigured (`lib/email.ts:74`) | V-E | BOTH | LOW | NO |
| D2-S21 | No `api/v1/` yet `proxy.ts` names v1 public paths; dead CTAs call `/api/v1/oliv/click` | V-E | BOTH | MEDIUM | NO |
| D2-S22 | `hv-release.tgz` (~149MB) ignored but present; stray `.gitignore` line | V-E | BOTH | LOW | NO |
| D2-S23 | Audit chain sound in `appendAuditEntry`, but no first-class reasonCode and adminOverride bypasses it | V-E | BOTH | MEDIUM | NO beyond S09 |
| D2-S24 | Funder/ETA keys server-only, ETA submission fails closed — control holds | V-E | BOTH | LOW | NO |
| D2-S25 | Funder routes contain no PII/etaToken/source URL in inspected code | V-E | B | LOW | NO beyond S05/S06 |
| D2-S26 | No written dated funder confirmation that ETA acceptance/UUID required (was D2-U01) | U | B core | HIGH | YES |
| D2-S27 | No transaction-specific ETA legal role opinion; orchestration raises exposure (was D2-U02) | U | B | CRITICAL | YES |
| D2-S28 | Dual-model amendment NOT signed; `CONTEXT.md` still carries Lane A-only gate (was D2-U03) | A/P | BOTH | HIGH | YES |
| D2-S29 | "No funder DB access", "one facility holder per PO", "consented snapshot only" not evidenced (was D2-U04) | U | B | MEDIUM | NO |

### Fields gated in BOTH lanes

Source URLs, stock/binding offers, cost/private commercial data, TRN/tax IDs, bank/IBAN/SWIFT, contact fields, ETA tokens/eSeal/signer material, and any funder-visible payload beyond a minimal consented field-whitelisted snapshot. Lane B unlocks supplier identity only, and only at the supplier-owned listing.

### Mechanism ruling

Credential/PII in a URL can **never** be accepted: URLs persist in browser history, Referer headers, proxy logs and analytics regardless of lane, funder or commercial value. D2-S05 and D2-S06 are absolute vetoes.

### Absolute veto list

D2-S01 · D2-S02/S03 · D2-S05/S06 · D2-S07 · D2-S08/S09 · D2-S10 · D2-S11 · D2-S12 · D2-S15 · D2-S16 · D2-S26/S27 · D2-S28. None may be advanced to VALIDATED by any track, panel or commercial argument.

### Controls that hold

D2-S04 anonymisers · D2-S14 no client role state · D2-S18 secret hygiene · D2-S24 server-only funder keys and fail-closed ETA.

---

## From the architecture + DB-truth report

Source session: `ses_e05b086c2ffeZrwtz1I3O31K9N`. Branch `staging/5-code-stack-onboarding-coverage-operating-category` @ `389f1d3d`. Read-only; no live DB queried.

### Claims

| ID | Claim | Class | Lane | Gate |
|---|---|---|---|---|
| D2-A01 | Lane A sealed-RFQ code is real and distinct from ingestion code (`rfq/route.ts`, `quotes/`, anonymous-commercial-disclosure, sealed-RFQ migration, `NetworkTransaction.rootRfqId`) | V-E | A | LANE-A |
| D2-A02 | Lane B supplier-website ingestion path exists: HTTPS URL intake → private observations → review queue; copy says it never creates a live offer, stock claim or buyer price | V-E | B | LANE-B |
| D2-A03 | Provenance/rights review enforced at publication boundary: needs PUBLISHED + APPROVED candidate + PERMITTED source + permitted sourceType; `reviewedBy`, EvidenceRecord `RESOLVED`, `sourceUrl === sourceKey` | V-E | B | LANE-B |
| D2-A04 | Supplier-owned submission exists but publication held; buyer catalogue still anonymises — Lane B identity-intentional display is not the implemented buyer view | V-E | BOTH | §6 amendment |
| D2-A05 | Funder-bridge code present: external-funder-only gate, remaining-limit/draw logic, ETA UUID duplicate block, `chv000`; HV cannot score/extend/pay | V-E | BOTH | FUND |
| D2-A06 | No provisioned live funder adapter; no reserve→drawn→repay ledger — only referral + provider-reported status; `EXTERNAL_FUNDER_PULL_REQUIRED` | V-E | BOTH | FUND |
| D2-A07 | `docs/ARCHITECTURE_OVERHAUL_PLAN.md` does not exist — required G11 reading absent repo-wide | V-E | BOTH | G11 |
| D2-A08 | Directory enforcement inverted: `app/(app)/` has 23 pages, no `(dashboard)/`, APIs are `api/v2/` (105 routes), no `api/v1/` | V-E | BOTH | G8/G9 |
| D2-A09 | No root `middleware.ts`; Next 16 `proxy.ts` is edge gate for auth + headers only, no role/permission decision | V-E | BOTH | G2 |
| D2-A10 | Per-route RBAC not universal by direct call: `requirePermission` in 35/105 v2 routes; sampled non-callers use `getActor` + role checks | V-E | BOTH | G2 |
| D2-A11 | Client-side role/tenant state in `lib/store.tsx` (`role`, `tenantId`, client `roleMap`), fetches non-existent `/api/v1/me` + `/api/v1/products`; deprecated `role-context.tsx` absent | V-E | BOTH | G2/G8 |
| D2-A12 | ETA endpoint allowlisted in browser CSP (`clerk-csp.ts:44`), contradicting G4 invisibility; no browser client calls it directly | V-E | BOTH | G4 |
| D2-A13 | Decision plane absent: no `lib/planning/`, no solver/auditor/proposal/directive models in schema | V-E | BOTH | ADR-0002 |
| D2-A14 | ADR-0002 untracked and self-declares "Proposed — pending owner approval. No runtime behaviour authorized" | V-E | BOTH | ADR-0002 |
| D2-A15 | Authoritative DB = PostgreSQL `schema.prisma` + 72 migrations + PrismaPg adapter; SQLite shipped as dependency but not imported by source | V-E | BOTH | DB-SoT |
| D2-A16 | `gen_random_uuid()` widely used; no `CREATE EXTENSION pgcrypto` anywhere — works on PG13+, fails on older PG | V-E | BOTH | MIG |
| D2-A17 | "209 published" = DirectoryProfile filter, a doc assertion, not a live query at this HEAD | V-I | BOTH | DB-SoT |
| D2-A18 | "4 buyer-visible products" = restrictive Product filter, reproducible from code, asserted in docs | V-I | BOTH | DB-SoT |
| D2-A19 | "94 source records / 0 provenance-tagged" = local JSON file scan, not a DB query; gate exits 2 | V-E | B | LANE-B |
| D2-A20 | "100 products / 68 suppliers" is an undocumented handover claim with no code path — not a source of truth | V-I | BOTH | DB-SoT |
| D2-A21 | Only `NetworkTransactionEvent` is append-only at DB level; `AuditLog` has hash columns only — the "append-only trigger" claim in app code is inaccurate | V-E | BOTH | EVID |
| D2-A22 | Mutable-evidence map: `AuditLog`, `EvidenceRecord`, `JournalEntry`, `JournalLine`, `AccountingEvent`, `NetworkTransaction` projection; 225 `deletedAt` occurrences schema-wide | V-E | BOTH | EVID |
| D2-A23 | `verifyAuditChain()` never scheduled — only on-demand via export or `?verify=true` | V-E | BOTH | EVID |
| D2-A24 | Solver-critical data partially present (`ToleranceRule`, `ChartOfAccount`, `InventorySnapshot.occupancyRate`, `Product.avgDailyUsage`, batch/expiry, `EtaStatus`) but no occupancy/event/reservation time series, no planning permission codes | V-E | BOTH | SOLVER |
| D2-A25 | Tenant scoping not uniform: marketplace product query has no `tenantId` predicate; `lib/tenant/scope.ts` helper exists but unused there | V-E | BOTH | G1 |
| D2-A26 | A partner funder is provisioned and reserve→drawn→repay runs in production (was D2-U01) | U | B | FUND |
| D2-A27 | Live DB row counts equal 209 / 4 / 94 / 100-68 (was D2-U02) | U | BOTH | DB-SoT |
| D2-A28 | ETA submission live / documents ACCEPTED or VALIDATED (was D2-U03) | U | BOTH | FUND/ETA |
| D2-A29 | Lane B revenue, factoring rate and dual-price split defined (was D2-U04) | U | B | §6 |
| D2-A30 | ADR-0002 authorises runtime behaviour (was D2-U05) | U | BOTH | ADR-0002 |
| D2-A31 | `lib/store.tsx` actually populates a user at runtime; v1 routes absent so likely never hydrates (was D2-U06) | U | BOTH | G2 |
| D2-A32 | Fresh PostgreSQL build from migrations succeeds (was D2-U07) | U | BOTH | MIG |
| D2-A33 | 209 rows actually render in production marketplace (was D2-U08) | U | B | DB-SoT |

### Three blocking gaps

1. **Both lanes latent at disclosure/execution boundary** — Lane B intake and provenance gates exist, but buyer views still anonymise and no funder is provisioned; dual-model amendment unsigned.
2. **Architecture guardrails inverted and edge RBAC absent** — active `(app)/` + `api/v2/`, no edge permission check, client role state, ETA host in browser CSP, G11 plan file missing.
3. **Decision plane and evidence integrity unbuilt** — no solver/models/permissions, ADR authorises nothing, only `NetworkTransactionEvent` is DB append-only.

### Queries that would settle the counts (not run)

- **209:** the `publicMarketplaceDirectoryProfileWhere` filter in `lib/directory/public-marketplace.ts`.
- **4:** `marketplace/route.ts` where + `resolvedProductEvidenceIds` + `isGenuineSupplier` + `!isSyntheticProductName` in application code.
- **94 / 0:** `npx tsx scripts/catalog-readiness-report.ts` — file scan, not SQL.
- **100 / 68:** no query exists; demand originating SQL or retire the claim.

---

## From the design report

Source session: `ses_e05b086c1ffeJl3US2XYBuJloD`. Read-only source inspection; **no browser session, no screenshots**. `[V-I]` = repo-source fact; claims about rendered state without browser observation are `[U]`. **Verdict: CONDITIONAL — owner-gated** on the binary G7 direction.

### Claims

| ID | Claim | Class | Lane |
|---|---|---|---|
| D2-C01 | Design bar is concrete: brief names 10 Dribbble shots and translates them into rules; shots not embedded, so side-by-side checking impossible today | V-I | BOTH |
| D2-C02 | Brief separates marketing rules from dashboard rules; must run separate gates | V-I | BOTH |
| D2-C03 | `dashboards-check.html` conflates them: marketing hero tab in dashboard checker, 4 unreachable panels, undefined CSS vars, stray JSX | V-I | BOTH |
| D2-C04 | `app/(dashboard)/` does not exist; live dashboards under deprecated `app/(app)/`; brief targets an absent directory | V-I | BOTH |
| D2-C05 | Four named primary screens have no matching routes; actual candidates are `/dashboard`, `/workspace/marketplace`, `/suppliers`, `/carrier`, `/funding` | V-I | BOTH |
| D2-C06 | Dashboard does not complete tasks on its own screen — every action routes outward via `<Link>` | V-I | BOTH |
| D2-C07 | Hotel Lane A: `procurement-console.tsx:318` renders anonymous "Sealed comparable responses" with in-screen "Select for approval" — correct Lane A visual form | V-I | A |
| D2-C08 | Hotel Lane B: known-supplier identity exists only in public storefront source, not authenticated hotel screen; no partner-funder action colocated | V-I | B |
| D2-C09 | Supplier: no source-level lane switch, no explicit provenance/rights state for website intake | V-I | BOTH |
| D2-C10 | Carrier: in-screen accept/decline + milestones, but no lane provenance or HOVIN receipt events on same surface | V-I | BOTH |
| D2-C11 | Funder: referral transitions + reconciliation refs, but ETA evidence on a separate route; no Lane B storefront-origin trail | V-I | BOTH |
| D2-C12 | Admin stays unchanged (`/admin` mounts `AdminCommandCenter`); scope lock | V-I | BOTH |
| D2-C13 | Definition of done = rendered browser verification at 1440/1024/768/390 — a target, not an achievement | P | BOTH |
| D2-C14 | Current harnesses cannot prove DoD: 390px-only screenshot check, env-skipped browser spec, no evidence JSON | V-I | BOTH |
| D2-C15 | No `DEMO FIXTURE` literal in `app/**` or `components/**` — rule written only in the brief | V-I | BOTH |
| D2-C16 | `dashboards-check.html` silently mixes empty-state copy with populated numbers and named Supplier X/Y, no demo label | V-I | BOTH |
| D2-C17 | Release manifest: 191 ACTIVE products = 166 fixtures + 25 MANUAL rows; 25 buyer-facing synthetic rows; fixture exclusion does not exclude MANUAL; no UI label | V-I | B (worst) |
| D2-C18 | `hovin-phone-mockup.tsx` says "no fabricated data" but emits Order #1048/1049, named hotels, ETA 14:20, "48h cash-out"; dead component — remove or label | V-I | BOTH |
| D2-C19 | HOVIN primary nav is generic consumer pattern (Home/Catalog/Orders/Alerts/Account); "Buyer IA (MaxAB/Cartona pattern)"; does not enforce 4 procurement steps | V-I | BOTH |
| D2-C20 | Receiving preview is more honest but still has tab bar + caption under visual — a design-taste violation | V-I | BOTH |
| D2-C21 | Anti-slop source patterns: gradients on data surfaces, figcaptions, off-system green/gold/beige + purple accents, 31 glass occurrences, tall empty card blocks | V-I | BOTH |
| D2-C22 | Direction conflict unresolved: G7 mandates dark glassmorphism; hv-visual-design-system mandates porcelain/charcoal/ice-blue; globals.css light by default (was D2-U01) | U | BOTH |
| D2-C23 | Rendered state of four role screens at 1440/1024/768/390 unverified for both lanes (was D2-U02) | U | BOTH |
| D2-C24 | Lane A vs Lane B visual distinction not present as one navigable role-screen state (was D2-U03) | U | BOTH |
| D2-C25 | Silent demo/real mixing in live workspace cannot be confirmed or denied from source (was D2-U04) | U | BOTH |
| D2-C26 | Final anti-slop certification is assertion until screenshots reviewed against references (was D2-U05) | U | BOTH |
| D2-C27 | Lane B partner-funder execution with ETA-gated evidence has no browser observation; no funder, ETA disabled (was D2-U06) | U | B |

### Direction ruling (owner-gated, not panel-decidable)

One binary question after the preview prototype: **YES/NO — replace G7 dark glassmorphism with the porcelain/charcoal/ice-blue synthesis as the single authoritative dashboard direction?**
- **YES** → amend `AGENTS.md` G7 and `hv-visual-design-system` to one canonical spec: charcoal/ink shell, **opaque** porcelain data planes, ice-blue state/signal only, no stacked translucency in tables. Reconcile light tokens.
- **NO** → retain G7 literally; reject the porcelain synthesis; verify dense anonymous tables and named-supplier cards remain legible under translucency.

The preview prototype (`docs/designs/g7-theme-preview.html`) is **owner evidence, not panel evidence**. Until signed, every implementation claim in this track stays `[U]`/`CONDITIONAL`.

### Per-role verdict

Hotel, Supplier, Carrier and Funder are all **UNVERIFIED** — no recorded four-breakpoint browser task completion for either lane. Admin is **SCOPE LOCK — unchanged**. No role completes its required dual-model task on one screen today.

### What would make design VALIDATED

13 measurable conditions: owner signs one G7 direction and the dual-model amendment; four canonical role screens named with live URLs; per-role × per-lane recorded browser task completion; **32 screenshots** (4 roles × 2 lanes × 4 breakpoints) tagged with URL/commit/role/lane/data mode; `scrollWidth <= clientWidth + 1`, equal edges ±2px, primary table ≥60% width, zero console errors; WCAG 2.2 AA measured; REAL empty states and labelled `DEMO FIXTURE` asserted in DOM; zero unlabelled fabricated IDs/prices/GMV; HOVIN four workflow states at 390px without the generic tab strip; anti-slop pass; separate marketing/dashboard gates; labelled DEMO funder prototype with CRO/security sign-off.

---

## From the unit-economics report

Source session: `ses_e05b086c9ffdkYK2lBE68SBrmG`. All figures recomputed in `python3`. Every carried-forward old number is tagged HISTORICAL-OLD-MODEL or RE-SCOPED-TO-DUAL. Conflicts surfaced, never averaged.

**Verdict: not profitable and not defensible at the modelled scale.** Three deciding numbers: **EGP 36,460,584/yr dual fixed base; 165.3 break-even properties (not 150) at 2.0% Lane-A take plus all three unapproved Lane-B hypotheses; 2.7008% Lane-A take required if the owner defines no Lane-B revenue — above the 2.5% code ceiling → hard kill.** Chargeable revenue is **EGP 0 today**.

### Claims

| ID | Claim | Class | Lane |
|---|---|---|---|
| D2-E01 | "150 × EGP 750K monthly GMV" break-even is a planning target, not a result; cited roadmap files not found | P | A |
| D2-E02 | 177.6/178 recomputation survives arithmetically but against an undocumented fixed-cost base; adopted F = 31,960,584 (back-solved selection, not average); **concede the base** | A | A |
| D2-E03 | Required blended take 2.367% at 150 under old model; dual Lane-A requirement = 2.2501% with all Lane-B hypotheses, **2.7008% with none** | A | A |
| D2-E04 | EGP 887,794 GMV/property/month is back-solved, not observed; dual equivalent = 826,546; do not blend with 750K or 200–400K | A | A |
| D2-E05 | Tier rates 1.5/2.0/2.5% in `fee-math.ts:64-66`; factoring referral 50bps; `chargeable:false`; no tier assigned by any route. Dual BE: 207.7 / 165.3 / 137.3 properties | V-I | A+B |
| D2-E06 | EGP 4.95M loss at 150 and "13.8% loss" cannot both hold with F=31.96M — margin is 18.37%; partial concede | A | A |
| D2-E07 | Per-order contribution positive only if fees become chargeable: 1.293% / 1.793% / 2.293% of GMV at the three tiers | A | A |
| D2-E08 | Current-state per-order contribution is **−1,325 EGP**: `chargeable:false`, `FeeApplicationBlockedError`, no funder, ETA disabled. Zero balance-sheet exposure ≠ zero operational/regulatory exposure (47 unqualified "48h" surfaces) | V-I + A | BOTH |
| D2-E09 | Old E01 internally inconsistent — two take rates in one row (1.430% vs implied 2.1338%); conceded, discarded | U | A |
| D2-E10 | B1 orchestration fee β=0.50% on funded disbursement: 330 EGP/property/month; standalone BE 9,207 properties; required β at 150 with A+B2+B3 = 3.342%. **First-breaker: funded attach** (funder unprovisioned → attach=0 → revenue=0) | A | B |
| D2-E11 | B2 supplier subscription 1,500 EGP/supplier/month, 1.5 payers/property: 2,250/property/month; standalone BE 1,350 properties; required price standalone 13,504. **First-breaker: paying-supplier density**; rights/provenance gate first | A | B |
| D2-E12 | B3 data licence 8,000 EGP/month, 1 per 10 properties: 800/property/month; standalone BE 3,798 properties; required licence price standalone 202,559. **First-breaker: licence penetration** | A | B |
| D2-E13 | Lane-B revenue undefined by owner; three hypotheses are alternatives, not a settled plan. No Lane-B number may be booked or used to justify spend until signed | U | B |
| D2-E14 | Combined dual model at 150: Lane A 27.0M + B1 594K + B2 4.05M + B3 1.44M = 33.084M vs F_dual 36.460584M → **−3,376,584**; BE 165.3. F_dual = 31,960,584 + 4,500,000 Lane-B incremental | A+P | BOTH |
| D2-E15 | Hotel CAC 42,000; LTV 841,500; LTV:CAC 20.04×; payback 2.50mo (re-scoped from old 8.26×/6.2mo; **concede old inputs**) | A | A+B |
| D2-E16 | Supplier CAC 8,000 vs 4,500 (both shown, not averaged); LTV:CAC 16.67×/29.63×; at 30% churn LTV:CAC = 1.67× — the model dies here | A+U | B |
| D2-E17 | Working-capital gap 88 days (hotel day 90 − supplier day 2); at 100% attach avg outstanding = EGP 286,421,918; at 30% = 85,926,575. In Lane B the bridge is core with no funder → supplier waits 88 days (48h breaks) or HV carries cash (neutrality breaks) | V-I+A | BOTH |
| D2-E18 | Fee rate conflict: 0.5% `fee-math.ts:69` vs 2% `working-backwards.md` vs 2.5% `hub-revenue.ts:251` vs risk-priced `economics.ts:93-98` (was D2-U01) | U | BOTH |
| D2-E19 | `chargeable:false` + `FeeApplicationBlockedError` at `fee-calculator.ts:49,104`; all revenue numbers hypothetical-scenario only (was D2-U02) | V-I | BOTH |
| D2-E20 | Kill-threshold conflict: CAC payback >12mo (economics) vs >18mo (defensibility) (was D2-U03) | U | BOTH |
| D2-E21 | Supplier CAC 8,000 vs 4,500 = 1.78× (was D2-U04) | U | B |
| D2-E22 | GMV/property conflict: 750,000 [P] vs 200–400,000 [A] vs 887,794 [A derived]; no averaging (was D2-U05) | U | BOTH |
| D2-E23 | Fixed-cost base appears in no repo document; seven back-solved values span 31.95–32.04M (was D2-U06) | U | A |
| D2-E24 | Old 1.430% vs implied 2.1338% take (was D2-U07) | U | A |
| D2-E25 | EGP 73.2M outstanding needs undisclosed attach — three different inputs produce it; conceded, not settled (was D2-U08) | U | A/B |
| D2-E26 | No funder provisioned, ETA disabled, signer absent, HV ETA role unresolved — Lane B core path has zero live rail and zero legal opinion (was D2-U09) | V-I | B |
| D2-E27 | Lane-B revenue, factoring rate, funder term sheet, ETA legal opinion all open owner gates (was D2-U10) | U | B |

### Break-even table (F_dual = 36,460,584)

| Case | Revenue/property/yr | BE properties | At 150? |
|---|---|---|---|
| 2.0% Lane A + B1+B2+B3 | 220,560 | **165.3** | NO |
| 2.5% + all Lane B | 265,560 | 137.3 | YES |
| 1.5% + all Lane B | 175,560 | 207.7 | NO |
| Lane B undefined | 180,000 | 202.6 | NO |
| All Lane B, GMV 200K/mo | 88,560 | 411.7 | NO |
| All Lane B, GMV 400K/mo | 136,560 | 267.0 | NO |

Required GMV/property/month at 150: **826,546** (2.0% + all Lane B) or **810,235** (2.5% no Lane B).

### First breaker

`chargeable:false` is already true → revenue exactly 0 → BE infinite. Among modelled variables the first numeric breaker is **GMV/property**: at the GTM's own 200–400K assumption BE jumps to 411.7–267.0 properties. ETA delay and funder non-confirmation are individually survivable (−2.3 properties each) but already true in the current build.

### Numeric kill criteria

1. Chargeable revenue still EGP 0 at month 12 or 18 (12-vs-18 conflict unresolved, D2-E20).
2. Required Lane-A take >2.5% — it is 2.7008% with Lane B undefined.
3. Contracted properties <165.3 (all hypotheses) or <202.6 (no Lane B) at month 12.
4. Realised GMV/property/month <826,546 (2.0% all Lane B) or <810,235 (2.5% no Lane B).
5. B1: funded attach <30% AND β<3.342% at 150 by month 12.
6. B2: paying suppliers <1.5/property at ≤1,500 EGP/month.
7. B3: paying licences <15 at 150 properties at 8,000 EGP/month.
8. Supplier churn >30% monthly → LTV:CAC 1.67×.
9. CAC payback >12 or >18 months (report both until owner signs one).
10. No live funder AND no accepted ETA invoice with legal-role opinion by month 12 → 88-day / EGP 286.4M gap has no lawful carrier.

---

## From the Egypt-market report

Source session: `ses_e05b086c9ffemGOnlHAmOkVGgv`. Sources dated and primary where possible, accessed 2026-11-20. Conflicts surfaced, never averaged.

### Claims

| ID | Claim | Class | Lane |
|---|---|---|---|
| D2-M01 | Egypt hotel inventory ~220,044 rooms end-2023, 222,716 by Q1 2024 (fixed + floating scope) | V-E | BOTH |
| D2-M02 | Branded hotels: 2025 occupancy 69.9%, ADR EGP 6,471, RevPAR EGP 4,523 — branded-sample, not national independent-hotel fact | V-E | BOTH |
| D2-M03 | HRI hotels buy through Egyptian importers/distributors, not direct import; "no local supply chain" contradicted | V-E | BOTH |
| D2-M04 | Horeca Star, One Order already wholesale-distribute to hotels/restaurants with embedded financing and consistent pricing | V-E | B |
| D2-M05 | Local supplier websites already publish HORECA catalogues/ordering (Mass Distribution, Shahed, MTS, Horeca Star, El Sherif) — identity + public catalogue not a Lane-B differentiator | V-E | B |
| D2-M06 | MaxAB-Wasoko merged 2024; 450K+ merchants, >$180M Egypt e-commerce, >$20M merchant financing — verified target is informal retail, not hotels | V-E | B |
| D2-M07 | FutureLog sells hospitality P2P: ordering, approvals, inventory, invoices, BI, audit, e-invoicing; Dubai Novotel case study — Lane A governance not unique | V-E | A, B |
| D2-M08 | ETA submits JSON/XML to `POST /api/v1.0/documentsubmissions/`; ETA assigns UUID/longIds; statuses submitted/valid/invalid/rejected/cancelled | V-E | BOTH |
| D2-M09 | ETA signing needs canonicalisation, SHA256, CADES-BES inserted; document issued by taxpayer — platform "valid" label insufficient | V-E | BOTH |
| D2-M10 | ETA B2B windows: 2 days → 1 day → same-day/real-time from 2023-01-01 — no deferred batch assumption | V-E | BOTH |
| D2-M11 | ETA printout QR points to temporary anonymous validation API; does not prove funder underwriting acceptance | V-E | BOTH |
| D2-M12 | ETA: e-invoice is basic condition for proving costs/VAT recovery; transactions not e-documented unrecognised — evidence is tax constraint, not optional funder artefact | V-E | BOTH |
| D2-M13 | FRA-regulated factoring existed at scale: EGP 74.6B factored 2024 vs 44.0B 2023; 2026 rules require invoice verification via unified system, allow freezing | V-E | B |
| D2-M14 | Egypt copyright protects compilations/databases with originality; databases named under Law 82/2002 — visibility ≠ lawful right to copy/republish | V-E | B |
| D2-M15 | GS1 Egypt: EGS codes free, need GPC + ETA approval; GTIN paid, no ETA approval — scraped SKU not automatically ETA-ready | V-E | B |
| D2-M16 | Egyptian B2B terms 30–60 days formal, 60–90+ actual, late payment common — general B2B, not hotel-specific | V-E | BOTH |
| D2-M17 | No general data-localisation, but PDPL cross-border conditions + CBE payment data-flow rules — funder payloads/PII not freely portable | V-E | BOTH |
| D2-M18 | Arithmetic anchor: 222,716 rooms × 365 × 69.9% × EGP 6,471 ≈ EGP 367.7B room-revenue equivalent/yr — formula, applies branded metrics to total stock, label as scenario | A | BOTH |
| D2-M19 | If 25–40% of that is addressable procurement → EGP 91.9B–147.1B/yr GMV — defensible bottom-up shape, multiplier unverified | A | BOTH |
| D2-M20 | Mordor USD 21.54B "hospitality market" = visitor stays + on-premises consumption, not B2B procurement GMV — forbidden as procurement denominator | V-E | BOTH |
| D2-M21 | Room universe conflict: MOTA/USDA ~220k–222.7k vs UNWTO-derived Statbase 393,570 for 2022 (was D2-U01) | U | BOTH |
| D2-M22 | Occupancy scope conflict: MOTA 54.78% tourist-city Q1 2024 vs CoStar 69.9% branded 2025 (was D2-U02) | U | BOTH |
| D2-M23 | Seasonal occupancy percentages are single-source press claims; direction only, exact figures need PMS evidence (was D2-U03) | U | BOTH |
| D2-M24 | No primary source for universal Egyptian hotel DPO or standard 90-day term — 90-day credit leg is assumption (was D2-U04) | U | BOTH |
| D2-M25 | Cluster counts conflict: 6th Oct 1,853; 10th Ramadan 2,997 vs 5,083 — planning input only (was D2-U05) | U | B |
| D2-M26 | No Egypt-specific source for F&B/housekeeping share of hotel operating cost — procurement-share multiplier unverified (was D2-U06) | U | BOTH |
| D2-M27 | Pipeline conflict: Lodging Econometrics 140 projects/31,104 rooms vs W Hospitality 185 hotels/45,984 rooms — definitions unreconciled (was D2-U07) | U | BOTH |
| D2-M28 | Chain-hotel share 51.20% is proprietary Mordor segmentation, not registry-verified count (was D2-U08) | U | BOTH |
| D2-M29 | No source proves MaxAB-Wasoko serves hotels; do not claim hotel competitor or that hotels are out of reach (was D2-U09) | U | B |
| D2-M30 | FutureLog "zero Egypt presence / no ETA / no local supplier" unprovable; absence claims conceded, verified capability defeats uniqueness (was D2-U10) | U | BOTH |
| D2-M31 | Mass Distribution SKU count self-conflicts (275+ vs 800+) — don't cite as verified market data (was D2-U11) | U | B |
| D2-M32 | Factoring TAM varies by basis: 74.6B 2024 (FRA) vs 132.2B 2025 / 74.5B 2024 — no single number without basis (was D2-U12) | U | B |
| D2-M33 | No dated funder document proves ETA QR/UUID accepted as sufficient to advance money — "necessary-looking but not proven sufficient" (was D2-U13) | U | B |
| D2-M34 | HV ETA legal role unresolved; ETA distinguishes taxpayer issuers vs intermediaries with granted permissions (was D2-U14) | U | BOTH |
| D2-M35 | No EU-style separate sui generis database right found for Egypt; protection via copyright/originality — get Egypt-specific opinion (was D2-U15) | U | B |

### Key consequences for the dual model

- **D2-M03/M04/M05/M06/M07** jointly defeat every uniqueness narrative: local supply chain, e-ordering with embedded financing, public supplier catalogues, horizontal B2B+fintech, and hospitality P2P all already exist. This corroborates D2-D03/D04/D05 and D2-M30's concession.
- **D2-M20** forbids the USD 21.54B headline as a procurement-GMV denominator; D2-M18/M19 offer the only defensible bottom-up shape but rest on unverified multipliers (D2-M26).
- **D2-M08–M12** establish ETA as an external, near-real-time, taxpayer-signed constraint — corroborating the security vetoes and defeating any "HV-generated valid invoice" or deferred-submission claim.
- **D2-M13/M33** show funder regulation exists at scale but funder *acceptance* of ETA evidence remains an open gate.
- **D2-M14/M15/M35** establish rights/coding as gating constraints on the Lane-B data engine: scraped website data is not automatically lawful or ETA-ready.
- **Room/occupancy/pipeline counts conflict by scope (D2-M21/M22/M27)** — no single market-size number may be certified.
