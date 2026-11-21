# Debate V2 — Round 4 final verdict register

**Round:** 4 (dual-model re-run). Source session: `ses_e05987299ffeqM6c7HpxdKXUaX`. Applies accumulated rulings from Rounds 1–3 to every claim in `docs/debate-v2-round0-intake.md`. Void single-RFQ run never cited as findings. Read-only.

**Verdict key:** VAL (VALIDATED — may enter reconstruction; tagged blocker / constraint / control / capability) · COND (CONDITIONAL — real gate, enumerated in Round 3 §5) · REJ (REJECTED — killed, conceded, vetoed, veto-dependent, unsupported, or unstaffed).

**Claim total correction:** the intake contains **203** claim IDs (defensibility 32 + GTM 20 + security 29 + architecture 33 + design 27 + economics 27 + market 35). Earlier "193" was a miscount.

**Rules applied:** failing one track is fatal; binding concessions not resurrected (G11, E02, E06, E09, E25, D25, D27, M30 absence, D24, D01-as-evidence, D15, D21, D28); CRO absolute vetoes cannot be VALIDATED and enter only as MUST-REMEDIATE blockers; conflicts surfaced never averaged (the *conflict* may be VALIDATED, any *single value* REJ); D2-A11 vs D2-S14 resolved in Round 3 (cosmetic mirror, dead `Guard`, no live G2 breach).

---

## 1. Final verdict by seat

### Economics (D2-E##) — 27 claims

| ID | Verdict | Cause / role |
|---|---|---|
| E01 | REJ | Planning target; cited docs absent |
| E02 | REJ | Binding concession — circular fixed-cost base |
| E03 | REJ | Inherits conceded F; 2.7008% not fact |
| E04 | REJ | Back-solved GMV as operating input |
| E05 | VAL (constraint) | Tier rates in code; BE numbers inherit conceded F |
| E06 | REJ | Binding concession — self-inconsistent |
| E07 | REJ | `chargeable:false` makes condition false today |
| E08 | VAL (blocker) | Zero-revenue **state only**; −1,325 point estimate REJ (no formula) |
| E09 | REJ | Binding concession — discarded |
| E10 | REJ | Hypothesis on unprovisioned funder; VETO-DEPENDENT |
| E11 | REJ | Invented price × density; rights gate unmet |
| E12 | REJ | Invented licence price on rights-uncleared data |
| E13 | COND (gate) | Owner defines Lane-B revenue before any number booked |
| E14 | REJ | Books three unapproved alternative lines; F conceded; VETO-DEPENDENT |
| E15 | REJ | 20× LTV:CAC on negative contribution |
| E16 | VAL (constraint) | Conflict surface only; two CACs never averaged |
| E17 | REJ | 88-day gap on [U] 90-day leg; veto-dependent |
| E18 | COND (gate) | Owner signs one rate ≤ 2.5% ceiling; four rates surfaced |
| E19 | VAL (blocker) | `chargeable:false` + `FeeApplicationBlockedError` verified |
| E20 | VAL (constraint) | 12-vs-18 payback conflict; no single value |
| E21 | VAL (constraint) | CAC 8,000 vs 4,500 conflict only |
| E22 | VAL (constraint) | GMV conflict only; no single value certified |
| E23 | VAL (blocker) | Fixed-cost base in no repo doc |
| E24 | REJ | Already discarded |
| E25 | REJ | Binding concession — undisclosed attach |
| E26 | VAL (blocker) | No funder/ETA/signer/legal opinion |
| E27 | COND (gate) | Owner gates open (rate, Lane-B revenue, term sheet, ETA opinion) |

### Defensibility (D2-D##) — 32 claims

| ID | Verdict | Cause / role |
|---|---|---|
| D01 | REJ | 15/100 unreproduced; no named reproducers |
| D02 | VAL (blocker) | 94 records / 0 provenance-tagged; file scan not SQL |
| D03 | VAL (blocker) | Local vendors already bundle hotel supply |
| D04 | VAL (constraint) | MaxAB capability verified; scale/hotel focus not |
| D05 | VAL (blocker) | FutureLog hospitality P2P verified |
| D06 | VAL (blocker) | ETA-native downgraded to hypothesis |
| D07 | REJ | UltraHospitality unknown both directions |
| D08 | VAL (blocker) | Banned copy ships EN+AR; VETO-DEPENDENT S03 |
| D09 | VAL (blocker) | No provenance-reviewed pipeline; gate exit 2 |
| D10 | REJ | VETO-DEPENDENT (S08/S09/S10) |
| D11 | VAL (blocker) | No per-property consumption asserted |
| D12 | VAL (blocker) | No /ar route; VAT 14% hardcoded |
| D13 | REJ | Lane-A network effects pure assertion |
| D14 | VAL (constraint) | Lane B no demand effect; public sites non-rival |
| D15 | REJ | Moat thresholds unmet/unmeasured |
| D16 | VAL (blocker) | No switching-cost enforcement |
| D17 | REJ | Thresholds unmet; no reproducers |
| D18 | REJ | VETO-DEPENDENT (S08/S09) |
| D19 | VAL (blocker) | Funder bridge proposal, not facility |
| D20 | REJ | Neutrality drift held open but unmeasured |
| D21 | REJ | Time-to-replicate no method |
| D22 | VAL (blocker) | No production telemetry; WAPE unconfirmable |
| D23 | REJ | UltraHospitality unknown |
| D24 | REJ | Binding concession — ETA differentiator defeated |
| D25 | REJ | Binding concession — unprovable absence |
| D26 | REJ | Unverified scale; conflicts M06 |
| D27 | REJ | Binding concession — absence framing |
| D28 | REJ | Data flywheel contradicted by D11/A24 |
| D29 | REJ | Funder ETA requirement no dated doc |
| D30 | REJ | Reseller/cash-custody drift kill-if-true, unverified |
| D31 | COND (gate) | Supplier consent / rights-cleared catalogue (external) |
| D32 | REJ | No live counts |

### GTM / cold start (D2-G##) — 20 claims

| ID | Verdict | Cause / role |
|---|---|---|
| G01 | VAL (constraint) | 8 candidate URLs only; not permissioned supply |
| G02 | VAL (blocker) | Four premise-fixed zeros |
| G03 | REJ | Nice-to-have live artefact; not load-bearing |
| G04 | COND (gate) | Rights-cleared catalogue gate definition; staffing unassigned |
| G05 | VAL (constraint) | 4 / 209 / 100-68 count conflict only |
| G06 | VAL (constraint) | Honest cold start: sell nothing executable day one |
| G07 | REJ | Unstaffed activation sequence (G20) |
| G08 | REJ | Unstaffed hotels-first rejection |
| G09 | REJ | Day-one floor contradicts zeros; chv000 referral only |
| G10 | VAL (blocker) | Day-one actuals all zero |
| G11 | REJ | Binding concession — Cairo wedge |
| G12 | REJ | VETO-DEPENDENT (S07) |
| G13 | REJ | Hotel decision unit unverified |
| G14 | VAL (constraint) | Partner lists are targets only |
| G15 | REJ | Shadow-mode gate definition VAL, staffing unassigned |
| G16 | REJ | Same as G03 |
| G17 | REJ | Cluster counts unsupported planning input |
| G18 | VAL (blocker) | Lane-B revenue undefined; 2% doc vs 0.5% code vs chargeable:false |
| G19 | REJ | VETO-DEPENDENT (S27) |
| G20 | VAL (blocker) | Only owner named anywhere; kills timelines |

### Data security (D2-S##) — 29 claims

| ID | Verdict | Cause / role |
|---|---|---|
| S01 | REJ | Absolute CRO veto — active supplier-name disclosure; MUST-REMEDIATE |
| S02 | REJ | Absolute veto — latent compare-drawer disclosure; MUST-REMEDIATE |
| S03 | REJ | Absolute veto — banned copy ships EN+AR; MUST-REMEDIATE |
| S04 | VAL (control) | Anonymisers applied; do not cure S01 |
| S05 | REJ | Absolute veto — `etaToken` in funder URL; uncurable; MUST-REMEDIATE |
| S06 | REJ | Absolute veto — names/email/invoice/taxId in funder URL; MUST-REMEDIATE |
| S07 | REJ | Absolute veto — CHV000 copy vs `HOTELSVENDORS_GLOBAL_001` |
| S08 | REJ | Absolute veto — unconditional `{allowed:true}` |
| S09 | REJ | Absolute veto — adminOverride bypass/hash/tenant check |
| S10 | REJ | Absolute veto — audit verifier never scheduled |
| S11 | REJ | Absolute veto — unscoped tenant-owned reads |
| S12 | REJ | Absolute veto — RBAC 35/106; blanket ADMIN |
| S13 | VAL (constraint) | Onboarding actor in operational alerts route |
| S14 | VAL (control) | R3 resolved: cosmetic mirror/inert; never wire dead `Guard` |
| S15 | REJ | Absolute veto — ETA host in browser `connect-src` |
| S16 | REJ | Absolute veto — encryption-at-rest false (zero callers) |
| S17 | REJ | TLS unverifiable from source; not gate-eligible |
| S18 | VAL (control) | Secret hygiene holds; HMAC fails closed |
| S19 | REJ | Conditional-on-use denylist finding; not a gate |
| S20 | VAL (constraint) | Contact email logged when SMTP unconfigured |
| S21 | VAL (constraint) | No `api/v1/` yet proxy names v1; dead CTAs |
| S22 | VAL (constraint) | `hv-release.tgz` present/ignored; stray `.gitignore` line |
| S23 | VAL (constraint) | Chain sound in `appendAuditEntry`; S09 bypass remains |
| S24 | VAL (control) | Funder/ETA keys server-only; ETA fails closed |
| S25 | REJ | "Inspected code" scope only; cannot cure S05/S06 |
| S26 | REJ | Absolute veto — no dated funder confirmation; MUST-REMEDIATE |
| S27 | COND (gate) | External transaction-specific ETA legal opinion; mechanism not buildable |
| S28 | REJ | Absolute veto — dual-model amendment unsigned (`CONTEXT.md:23`) |
| S29 | REJ | Favourable claims unevidenced |

### Architecture + DB truth (D2-A##) — 33 claims

| ID | Verdict | Cause / role |
|---|---|---|
| A01 | VAL (capability) | Distinct sealed-RFQ path; caveated by S01; non-load-bearing |
| A02 | VAL (capability) | Intake path design/intent only |
| A03 | VAL (control) | Provenance/rights gate design/intent only |
| A04 | VAL (blocker) | Buyer view still anonymises; Lane B identity not built |
| A05 | REJ | Funder code fact, veto-tainted, no live rail |
| A06 | VAL (blocker) | No provisioned funder adapter; `EXTERNAL_FUNDER_PULL_REQUIRED` |
| A07 | VAL (blocker) | Required G11 plan file absent |
| A08 | VAL (blocker) | Directories inverted: `(app)/` + `api/v2/`; no `api/v1/` |
| A09 | VAL (blocker) | No root `middleware.ts`; `proxy.ts` no permission decision |
| A10 | VAL (blocker) | Universal per-route RBAC absent (35/105 v2 routes) |
| A11 | REJ | R3 resolved: G2-breach conclusion killed; observation stands |
| A12 | REJ | VETO-DEPENDENT (S15) |
| A13 | VAL (blocker) | No decision plane / solver / auditor models |
| A14 | VAL (blocker) | ADR-0002 untracked; authorizes no runtime behaviour |
| A15 | VAL (capability) | Positive: PostgreSQL `schema.prisma` + 72 migrations + PrismaPg authoritative |
| A16 | REJ | PG-version dependent; clean build never run |
| A17 | VAL (blocker) | "209 published" = doc filter, not live query |
| A18 | VAL (blocker) | "4 products" = restrictive code filter |
| A19 | VAL (blocker) | "94/0" = file scan, gate exit 2, not SQL |
| A20 | VAL (blocker) | "100/68" no code path; retire or source |
| A21 | VAL (blocker) | Only `NetworkTransactionEvent` DB append-only |
| A22 | VAL (blocker) | Mutable-evidence map; 225 `deletedAt` occurrences |
| A23 | VAL (blocker) | `verifyAuditChain()` never scheduled |
| A24 | VAL (blocker) | No occupancy/event/reservation series; no planning codes |
| A25 | REJ | VETO-DEPENDENT (S11) |
| A26 | REJ | Conceded: no provisioned funder/draw-repay |
| A27 | REJ | Conceded: no live DB counts |
| A28 | REJ | Conceded: ETA disabled; no ACCEPTED/VALIDATED docs |
| A29 | COND (gate) | Owner defines Lane-B revenue/rate/dual-price split |
| A30 | REJ | Conceded: ADR authorizes nothing |
| A31 | REJ | Conceded: `store.tsx` never hydrates a user |
| A32 | REJ | Conceded: clean PG build not run |
| A33 | REJ | Conceded: no proof 209 rows render |

### Design (D2-C##) — 27 claims

| ID | Verdict | Cause / role |
|---|---|---|
| C01 | VAL (constraint) | Brief rules concrete; shots not embedded |
| C02 | VAL (constraint) | Marketing/dashboard rules separated; separate gates |
| C03 | VAL (blocker) | Harness conflates; 4 unreachable panels, broken vars/JSX |
| C04 | VAL (blocker) | `(dashboard)/` absent; brief targets non-existent directory |
| C05 | VAL (blocker) | Four named screens have no matching routes |
| C06 | VAL (blocker) | No dashboard task completes on its own screen |
| C07 | REJ | Rendered-state claim; locked until owner signoff |
| C08 | VAL (blocker) | Lane B identity only in public storefront |
| C09 | VAL (constraint) | No lane switch / provenance / rights state |
| C10 | VAL (constraint) | Carrier surface lacks lane provenance / HOVIN receipts |
| C11 | VAL (constraint) | Funder ETA evidence on separate route; no origin trail |
| C12 | VAL (control) | Admin scope lock — unchanged |
| C13 | REJ | DoD target not achievement; locked pending signoff |
| C14 | VAL (blocker) | Harnesses cannot prove DoD (390px-only, env-skipped, no evidence JSON) |
| C15 | VAL (blocker) | No `DEMO FIXTURE` literal in active tree |
| C16 | VAL (blocker) | Empty-state copy silently mixed with numbers/Supplier X/Y |
| C17 | VAL (blocker) | 191 ACTIVE = 166 fixtures + 25 MANUAL; unlabelled buyer rows |
| C18 | VAL (blocker) | "No fabricated data" mockup emits fake IDs/ETA/48h |
| C19 | VAL (constraint) | Generic consumer nav; four procurement steps not enforced |
| C20 | VAL (constraint) | Receiving preview violates design-taste rules |
| C21 | VAL (constraint) | Anti-slop source patterns; no certified rendered pass |
| C22 | COND (gate) | Owner signs one G7 direction after preview; no build before |
| C23 | REJ | Disguised rejection: screens unchosen, Lane B absent, reviewer unnamed |
| C24 | REJ | No navigable Lane A vs B state; locked |
| C25 | REJ | Demo/real mixing unverifiable from source |
| C26 | REJ | Anti-slop certification is assertion |
| C27 | REJ | Unobservable by construction: no funder, ETA disabled |

### Egypt market (D2-M##) — 35 claims

| ID | Verdict | Cause / role |
|---|---|---|
| M01 | REJ | Single room count; scope conflict M21 |
| M02 | REJ | Single branded-sample value; conflict M22 |
| M03 | VAL (blocker) | Hotels buy via Egyptian importers/distributors |
| M04 | VAL (blocker) | Horeca Star/One Order already distribute with financing |
| M05 | VAL (blocker) | Local supplier websites already publish HORECA catalogues |
| M06 | VAL (blocker) | MaxAB-Wasoko: verified target informal retail |
| M07 | VAL (blocker) | FutureLog hospitality P2P + Dubai case verified |
| M08 | VAL (constraint) | ETA submission endpoint; UUID/longIds assigned |
| M09 | VAL (constraint) | Canonicalisation/SHA256/CADES-BES; taxpayer-issued |
| M10 | VAL (constraint) | B2B windows → same-day/real-time from 2023-01-01 |
| M11 | VAL (constraint) | QR → anonymous validation API, not underwriting proof |
| M12 | VAL (constraint) | e-invoice = tax/cost-recognition condition |
| M13 | VAL (constraint) | FRA factoring at scale; single TAM not certified |
| M14 | VAL (constraint) | Copyright/originality; visibility ≠ right to republish |
| M15 | VAL (constraint) | GS1 Egypt coding / ETA approval distinction |
| M16 | REJ | General B2B terms; not hotel-specific |
| M17 | VAL (constraint) | PDPL cross-border + CBE payment-flow rules |
| M18 | REJ | Conceded as TAM; branded→total transfer |
| M19 | REJ | Conceded as TAM; 25–40% multiplier unverified |
| M20 | VAL (constraint) | Forbids USD 21.54B as procurement denominator; that use REJ |
| M21 | VAL (constraint) | Room-universe **conflict only** |
| M22 | VAL (constraint) | Occupancy **conflict only** |
| M23 | REJ | Conceded: single-source press seasonality |
| M24 | VAL (blocker) | No primary source for universal 90-day hotel term |
| M25 | REJ | Conceded: cluster counts planning input only |
| M26 | VAL (constraint) | No Egypt F&B/housekeeping cost-share source |
| M27 | VAL (constraint) | Pipeline **conflict only** |
| M28 | REJ | Conceded: 51.20% chain share not registry-verified |
| M29 | VAL (blocker) | No source proves MaxAB-Wasoko serves hotels |
| M30 | REJ | Binding concession — unverifiable absence claim |
| M31 | REJ | Conceded: self-conflicting SKU count |
| M32 | VAL (constraint) | Factoring-TAM **basis conflict only** |
| M33 | COND (gate) | External dated funder document proving ETA UUID/QR accepted |
| M34 | COND (gate) | External transaction-specific ETA legal opinion |
| M35 | REJ | Absence claim; Egypt-specific opinion required |

---

## 2. Verdict counts

**203 claim IDs.**

| Verdict | Count | Split |
|---|---|---|
| VALIDATED | **100** | blocker 50 · constraint 41 · control 6 · capability 3 |
| CONDITIONAL | **10** | E13, E18, E27, D31, G04, S27, A29, C22, M33, M34 |
| REJECTED | **93** | incl. 16 CRO-veto mechanisms and 7 VETO-DEPENDENT claims |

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

Role split: blockers E4·D11·G2·S0·A16·C10·M7 = 50; constraints E5·D2·G6·S5·A0·C8·M15 = 41; controls S4·A1·C1 = 6; capabilities A3 = 3. CRO-veto findings are REJECTED as capabilities but enter as MUST-REMEDIATE blockers; not counted in the 50.

---

## 3. Final survivor set (VALIDATED only)

**A. Remediation blockers — must fix before any build (50):**
E08 (zero-revenue state), E19, E23, E26 · D02, D03, D05, D06, D08, D09, D11, D12, D16, D19, D22 · G18, G20 · A04, A06, A07, A08, A09, A10, A13, A14, A17, A18, A19, A20, A21, A22, A23, A24 · C03, C04, C05, C06, C08, C14, C15, C16, C17, C18 · M03, M04, M05, M06, M07, M24, M29.
**Plus fatal CRO-veto mechanisms (REJECTED as capabilities, MUST-REMEDIATE):** S01, S02, S03, S05, S06, S07, S08, S09, S10, S11, S12, S15, S16, S26, S28; plus S27's external legal-role gate.

**B. Starting constraints / facts (41):**
E05, E16, E20, E21, E22 · D04, D14 · G01, G02, G05, G06, G10, G14 · S13, S20, S21, S22, S23 · C01, C02, C09, C10, C11, C19, C20, C21 · M08, M09, M10, M11, M12, M13, M14, M15, M17, M20, M21, M22, M26, M27, M32. Conflicts enter as *conflicts only* — no single value.

**C. Holding controls (6):** S04, S14, S18, S24, A03, C12. S14 carries a standing prohibition: never wire `Guard`/client `roleMap` into a live route.

**D. Narrow positives (3 capabilities, cross-referenced):** A15 (PostgreSQL/Prisma authoritative), A01 (sealed-RFQ path caveated by S01), A02/A03 (intake/provenance gate intent only); G01's 8 candidate URLs are a candidate list only. **None validates Lane B, monetization, governance, moat, or repeat behaviour.**

---

## 4. Consolidated DO NOT BUILD

- **All 93 REJECTED IDs:** E01, E02, E03, E04, E06, E07, E09, E10, E11, E12, E14, E15, E17, E24, E25 · D01, D07, D10, D13, D15, D17, D18, D20, D21, D23, D24, D25, D26, D27, D28, D29, D30, D32 · G03, G07, G08, G09, G11, G12, G13, G15, G16, G17, G19 · S01, S02, S03, S05, S06, S07, S08, S09, S10, S11, S12, S15, S16, S17, S19, S25, S26, S28, S29 · A05, A11, A12, A16, A25, A26, A27, A28, A30, A31, A32, A33 · C07, C13, C23, C24, C25, C26, C27 · M01, M02, M16, M18, M19, M23, M25, M28, M30, M31, M35.
- **CRO veto mechanisms (fatal, remediate before any build):** S01, S02/S03, S05/S06, S07, S08/S09, S10, S11, S12, S15, S16, S26/S27, S28 — S27 CONDITIONAL as external legal gate only; mechanism not buildable.
- **VETO-DEPENDENT — dead as VALIDATED:** E10, G12, G19, D10, D18, A12, A25.
- **Binding concessions:** G11, E02, E06, E09, E25, D25, D27, M30, D24, D01-as-evidence, D15, D21, D28.
- **Unsupported/undisclosed-input artifacts:** −1,325 EGP (E08 magnitude), E03/E14 BE and −3,376,584, 826,546/843,794 GMV, 165.3/202.6/137.3/207.7 properties, 2.7008%/2.2501% as facts, B1 330/month and 66,000 base, 286.4M and 660,000/month basis, 20.04×/16.67×, E25's attach.
- **Conflicts — never average, never certify single value:** E22 GMV, E18 rate (gated), E16/E21 CACs, M21/M22/M27 scope, M32 TAM basis; USD 21.54B forbidden as procurement GMV (M20).
- **Design locked until owner signoff:** C07, C13, C22 (COND gate only), C23, C24, C25, C26, C27; no redesign, build-out or deployment; Admin unchanged (C12).
- **Other prohibitions:** no client-side role gate in `components/AppShell.tsx` (`Guard`/`RequireAuth`) or live wiring of `roleMap` from `lib/store.tsx`; no Lane-B identity disclosure before S28 signed; no funder URL carrying credentials/PII (S05/S06).

---

## 5. Final verdict on the dual-model business model

**REJECTED as presently constituted.** The premise relocates defects rather than resolving them: Lane B has no lawful catalogue (G01/G04/D02/D09/M14/M35), no provisioned funder or live ETA rail (A06/E26), no ETA legal role (M34/S27), an unsigned disclosure amendment (S28), an allow-all Authority Matrix (S08/S09), credentials/PII in funder URLs (S05/S06), zero encryption callers (S16), ETA in browser CSP (S15/A12). Chargeable revenue is EGP 0 (E08/E19) → break-even infinite; every BE, take-rate, LTV and working-capital figure rests on a conceded cost base (E02/E23) and three unapproved alternative Lane-B revenue lines (E13/E14); uniqueness defeated on every external front (M03–M07, M29, D03–D05); no moat, network effect, repeat behaviour or Lane-B revenue definition survives (D01/D13/D17, E13/E18/E27, G20). Only a blocker backlog and five narrow technical prerequisites may enter reconstruction — not a buildable business case. **The pivot remains a labelled hypothesis, not a strategy.**
