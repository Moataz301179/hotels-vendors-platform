# HV + HOVIN — Founder Framework Commercial & Production Readiness Assessment

**Date:** 2026-12-25 · **Repository:** `/Users/Moatazi/hotels-vendors-new` · **Branch:** `hovin/recovery-audit-20261222` @ `dfe14e6b2` (verified before this assessment; assessment is read-only except skill installation + assessment docs)
**Framework:** Founder Skill (Codex adaptation `Linternas/founder-skill-codex`, upstream `Jakeschincariol/founder-skill`, MIT), installed at `.agents/skills/founder-*`.
**Evidence rule honoured:** every claim is labelled with its evidence class. External web search was unavailable during this session (`websearch` HTTP 402; DuckDuckGo CAPTCHA), so competitor/market claims not directly fetched are marked **NOT VERIFIED / requires source capture** and must not be treated as facts.

---

## 1. Installation report

| Item | Detail |
|---|---|
| Upstream source | `https://github.com/Jakeschincariol/founder-skill` — MIT License (© 2026 Jake Schincariol), default branch `main`, latest commit `fd9385b0cfe1b96bebce3898fbd506d73eff5a9d` ("The Founder skill: 11 Claude skills, v1.0"), 7,085 stars at inspection |
| Codex adaptation | `https://github.com/Linternas/founder-skill-codex` — MIT License (upstream attribution preserved), default branch `main`, commit `d0f2f67160c9212a09e5b4ed08dbae3a265a4f0e` (merge of `codex-migration`), 0 stars |
| Suitability / compatibility | **Codex adaptation selected.** It ships the same 11 skills and four standard-library Python helpers, but replaces Claude plugin/`$ARGUMENTS` conventions with standard `name` + `description` frontmatter and agent metadata (`skills/*/agents/openai.yaml`), includes a collision-checking repo-level installer (`install.py --dest <project>/.agents/skills`), and follows the `.agents/skills` convention **already discoverable in this OpenCode session** (existing `.agents/skills/hv-project-memory`, `hv-system-auditor`, `hv-visual-design-system`, `hv-adaptive-audit-loop` are listed in the session's available skills). The original upstream requires Claude plugin marketplace / `.claude/skills` and contains Claude-specific `$ARGUMENTS` instructions. |
| Compatibility verification | (1) `.agents/skills/founder-*/SKILL.md` frontmatter parses as `name`/`description` (same schema as existing repo skills in `.opencode/skills` and `.agents/skills`); (2) no existing `founder-*` folders in `.agents/skills` (no conflicts/duplicates); (3) `install.py` completed cleanly; (4) installed helper executed successfully outside the checkout; (5) no global installation performed. |
| Installation location | `/Users/Moatazi/hotels-vendors-new/.agents/skills/founder-{board,brand,cfo,competitors,consumer,launch,marketing,offer,ops,plan,pricing}/` (11 folders, unmodified copy as installed by the upstream Codex installer). |
| Modifications | **None** to the skill files. No existing skills, instructions, workflows or project files overwritten. |
| Framework tests | In the Codex adaptation checkout: `python3 -m unittest discover -s tests -v` → **39 tests, OK** (repo/frontmatter/tool/installer/pricing/panel/plan tests). |
| Smoke test from installed path | `python3 .agents/skills/founder-cfo/unit_economics.py .agents/skills/founder-cfo/example.json --out cfo.md` → wrote report (exit 0). |
| Conflicts / duplicates | None. `.agents/skills` now holds 4 pre-existing `hv-*` skills + 11 `founder-*` skills. No duplicate installs; `.claude/skills` and `.opencode/skills` untouched. |
| Discovery | Session-level skill discovery uses the same `.agents/skills` directory for the existing `hv-*` skills; the installed skills are structurally identical (SKILL.md frontmatter + agents metadata). A client restart/skill reload may be required to list `$founder-*` in the current session prompt. |
| Tool limitation observed | `founder-cfo` tool formats currency with `$`; inputs are our EGP assumptions (treat output as EGP, not USD). `founder-consumer`/`founder-pricing` simulations were **not** run as market evidence — simulations are hypotheses, not research (see §5). |

### Founder Skill 11-skill application map

| Skill | Applied? | Output / use in this assessment | Evidence class |
|---|---|---|---|
| founder-board | Applied manually (framework lenses: Offers / Monopoly / Product) | Strategic viability, risks and vote in §2 | Framework application on repo evidence |
| founder-competitors | Partially | FutureLog homepage fetched; MaxAB/Wasoko/Capiter referenced only as named in repo docs, live status unverified (search blocked) | FutureLog VERIFIED via fetch; others NOT VERIFIED |
| founder-consumer | Not run as evidence | Simulated buyer panels would be synthetic hypotheses; real interviews required (§3/§7) | MISSING real customer research |
| founder-pricing | Partial | Illustrative pricing bands only; no real WTP survey | Scenario HYPOTHESIS |
| founder-offer | Applied conceptually | Offer architecture recommendations in §5 | Framework application |
| founder-cfo | Applied via tool | `cfo-report.md` generated from `scenario-numbers.json` (illustrative EGP scenario) | Tool run on HYPOTHESIS inputs |
| founder-marketing | Applied conceptually | Channel/CAC hypotheses in §10 | Framework application |
| founder-brand | Assessed | Existing HV/HOVIN brand and palette must be preserved (owner colour rule) | Repo evidence |
| founder-ops | Applied | Operational readiness and support gaps in §6/§8 | Repo evidence + audit |
| founder-launch | Applied | Minimum viable launch scope and staged validation in §9/§10 | Framework application |
| founder-plan | Not compiled | Plan compiler requires a full founder/ output folder from all skills; this consolidated assessment serves as the evidence-based plan input | Partial |

---

## 2. Business model assessment (Founder Board lens + evidence)

**What HV + HOVIN is (verified in repo):** one integrated hospitality procurement + financial-control ecosystem: HV web workspace (procurement, administration, intelligence, finance) + HOVIN mobile operational layer (purchasing, receiving, GRN evidence, offline queue) sharing one Prisma/PostgreSQL schema, one `/api/v2` backend, one Clerk identity/RBAC/tenant model, one audit/ledger chain.

**Strengths (verified):**
1. **End-to-end procurement lifecycle exists in code and tests** — RFQ → quotes → comparison → server-side acceptance → order → approvals/authority matrix → GRN/variance → invoice → journal posting → AP payables (new) → consolidated reporting (new); root suite 256 files / 1346 tests PASS, integration 9 files / 53 PASS (last verified at `b7cee2e31` stage), plus live staging API/device evidence through order approval.
2. **Governance and financial-control spine**: tenant-scoped RBAC, authority matrix, immutable audit log + append-only network ledger triggers, credit-reservation ledger, payment-guarantee boundary, external-funder-only design (13/13 boundary tests previously verified).
3. **Egypt-native differentiators present in code**: ETA e-invoice bridge (callback auth/replay protection tested), EGP/VAT/tax-ID fields, Arabic translation infrastructure (deferred by decision), multi-property/property scoping, supplier verification/tax review, demand aggregation and par-level reorder, offline GRN outbox + idempotency.
4. **Operational wedge is sharp**: mobile receiving with photo evidence, GPS, partial/rejected quantities and offline sync is a concrete pain point for hotel/restaurant groups; supplier-neutral sealed RFQ avoids channel conflict.

**Weaknesses / assumptions (verified):**
1. **No commercial evidence**: `docs/commercial/EGYPT-PAID-PILOT-PLAN.md` and the audit found **no signed pilot, no customer interviews, no supplier quotations, no willingness-to-pay data**. All pricing/unit economics are hypotheses.
2. **Production readiness gaps** (from the 2026-12-25 audit): branch unpushed/unmerged (11 commits ahead of `origin/main`), `Payables` migration unapplied to staging/production, production version unconfirmed, Android current-source build/device test absent, ASC/TestFlight/Play not linked/submitted, Sentry absent, live delivery/GRN/funding not exercised end-to-end on staging (integration only), real-device offline receiving unverified.
3. **UI/UX gap for new engines**: AP, consolidated reporting, supplier-performance and Solver budget APIs have no premium web/mobile surfaces yet.
4. **Integration reality**: external ERP/accounting connectors limited to `FILE_DROP`/`WEBHOOK` + CSV/XLSX export; SAP/OPERA unavailable; ETA submission disabled until production credentials; payment initiation external/not built.
5. **Arabic/RTL deferred** by release-scope decision; English-only initial release is explicitly recorded (not a hidden assumption).

**Board-lens challenge (no impersonation; framework application):**
- **Offers lens** — the offer must be sold as a measurable outcome ("fewer receiving disputes, faster close, controlled spend"), not as "procurement software". The evidence exists for receiving control; the ROI claim is unmeasured until a pilot.
- **Monopoly lens** — HV's defensible seed is the verified Egyptian supplier/provenance + receiving evidence + ETA-ready records + multi-property control; a generic P2P UI is copyable by FutureLog/ERP vendors. Protect the Egypt-specific moat, avoid horizontal FMCG competition.
- **Product lens** — the product currently has strong backend depth but uneven surface polish and incomplete mobile/Android proof. Focus on the few workflows that win the pilot (receiving/GRN, RFQ/quote, approvals/payables visibility) before breadth.

**Verdict: commercially plausible but UNPROVEN.** The business model is coherent and technically grounded; commercial viability is **NOT VERIFIED** until a paid pilot and real Egyptian operator interviews validate the wedge, price and retention.

---

## 3. Egypt market assessment (evidence-limited)

**Verified inputs (directly fetched in this session):**
- Egypt tourism: 15.7 million tourists and ~$14.4bn tourism revenue in 2024 (Wikipedia, *Tourism in Egypt*, citing Ministry/World Bank figures; https://en.wikipedia.org/wiki/Tourism_in_Egypt). This indicates a large hospitality base but is not a procurement-market-size measure.
- FutureLog (https://futurelog.com/): cloud procure-to-pay for hospitality with ordering, invoicing, inventory, recipe, BI, contract, CAPEX, budgeting/expense modules; native mobile app; ISAE 3402 Type I/II; public case studies include Novotel Dubai, Sofitel Bali, Mövenpick Cam Ranh. **No Egypt-specific customer or EGP pricing evidence observed on homepage.** Status: competitor exists and is mature; Egypt presence NOT VERIFIED.
- Repository strategy doc `docs/strategy/egypt-first-network-benchmark-2026-11-04.md` names Egyptian hospitality hubs and benchmark patterns; it contains no citations.

**Not verified due to tool failure (websearch HTTP 402; DuckDuckGo CAPTCHA; Wikipedia pages for MaxAB/Wasoko/Capiter 404):**
- MaxAB / Wasoko / Capiter current status, pricing, Egypt coverage and any B2B procurement positioning — named in repo docs (`docs/commercial/EGYPT-PAID-PILOT-PLAN.md`/audit) but **must be verified by Astra/owner from live sources**.
- Number of hotels/rooms, restaurants/cafés, catering operators in Egypt, or any credible TAM/SAM/SOM calculation.
- Egyptian WTP, supplier margins, financing/credit terms, adoption rates, mobile data costs or payment method shares.

**Customer segments (target hypotheses to validate):**
1. Cairo/Giza hotel groups (3–20 properties) — control, multi-property consolidation, receiving evidence.
2. Restaurant/café chains and caterers — daily purchasing, GRN, supplier price comparison, reorder.
3. Independent hotels/resorts (Hurghada/Sharm/Alexandria) — seasonal supply and delivery discrepancy control.
4. Hospitality suppliers/distributors — qualified demand, sealed RFQ, on-time performance visibility.

**Adoption barriers (hypotheses requiring interviews):** switching from WhatsApp/Excel habits; staff training on mobile receiving; supplier willingness to respond on the platform; trust in data sharing; cash-flow/credit constraints; Arabic/English workflow reality; IT/accounting incumbents; price sensitivity in EGP; device quality/camera/offline realities on Android.

**Evidence still required:** 5–10 dated discovery interviews with Egyptian hotel/restaurant procurement and finance leads; 3–5 supplier/distributor interviews with real price lists; demo feedback; signed paid-pilot terms; baseline metrics.

---

## 4. Pricing and unit economics (illustrative EGP scenario — NOT market facts)

**Framework run:** `.agents/skills/founder-cfo/unit_economics.py` on `scenario-numbers.json` → `cfo-report.md`. All inputs are **founder assumptions** (price EGP 8,000 per active property-month; variable cost EGP 750; fixed monthly EGP 235,000; startup EGP 100,000; 12-month ramp 4→52 active property-months). The tool renders `$`; values are EGP.

| Metric | Illustrative result |
|---|---|
| Contribution per active property-month | EGP 7,250 (91% of price) |
| Break-even | ~33 active property-months per month |
| Plan at 50 active property-months | 32% margin; EGP 127,500 monthly operating profit |
| Year 1 operating profit | −EGP 775,500 (ramp; cumulative cash need ~EGP 1,182,500) |
| Sensitivities | Price −10% → break-even 37, margin 24%; volume −20% → margin 17%; unit cost +15% → margin 30% |

**Interpretation (honest):** at an assumed EGP 8k/property/month the SaaS model only breaks even at ~33 paying properties with that fixed-cost base; reaching that requires a real sales pipeline and/or a leaner cost base. **These are scenario mechanics, not forecasts.** Real price must be validated (Van Westendorp survey / paid pilot), and cost base (Egyptian salaries, hosting in USD/EGP, support load) must be sourced in EGP.

**Monetization paths (all require validation; boundaries preserved):**
- Per-property SaaS subscription (primary candidate for hotel/restaurant groups).
- Enterprise/multi-property contract with consolidated reporting + governance.
- Transaction fee on completed orders (repo roadmap mentions 1.5–2.5%; **internal assumption, not market-validated**; must respect external-funder boundary).
- Implementation/accounting-integration services (file-drop/webhook/CSV export real today; direct ERP integration effort priced separately).
- Supplier premium services / qualified supplier visibility / volume deals (only with real supplier demand and no buyer-confidentiality breach).
- External-funder referral fee (contractual only; HV must not lend or guarantee).

---

## 5. Product assessment (HV + HOVIN)

**Value proposition (evidence):** a single operational + financial-control layer for hospitality procurement where web (HV) and phone (HOVIN) share real transaction records: sealed RFQ, anonymous quote comparison, approval/authority control, receiving evidence + partial/rejected quantities, GRN, invoice matching/journal posting, new AP payables lifecycle and consolidated multi-property reporting, plus explainable Solver briefs (orders/funder/wastage, department budget/commitment/approval thresholds, supplier performance).

**Differentiation (verified vs. hypotheses):**
- **Verified code differentiators:** tenant-scoped RBAC/authority matrix; sealed supplier-neutral RFQ grants; mobile receiving evidence with EXIF stripping + GPS + offline outbox + server idempotency; ETA e-invoice bridge hooks; double-entry journals + append-only audit/ledger; explicit external-funder boundary; Egypt-first EGP/VAT/tax-ID model.
- **Unverified commercial claims:** "cheaper than offline", savings %, supplier response rates, adoption conversion — must be measured in pilot.
- **Competitive reality:** FutureLog is a mature global hospitality P2P suite (verified homepage). HV must not compete on broad global features; the viable wedge is Egypt-specific local supplier network + Arabic-ready/ETA-native records + mobile receiving + priced for Egyptian mid-market.

**Gaps in product surface:** no web UI for AP payables/consolidated reporting/Solver supplier-performance/budget; no mobile variance-approval screen or supplier PO confirmation; push notifications not implemented; external accounting/ERP connectors incomplete; Arabic/RTL deferred.

**Monetization opportunity:** package the verified receiving/GRN + approvals + payables/reporting control as a paid hotel-group pilot; keep premium Solver intelligence and multi-property reporting for tiered pricing after validation.

---

## 6. Operational assessment

| Area | State | Evidence / gap |
|---|---|---|
| Buyer onboarding | Implemented & verified (staging) | onboarding API/device flows; manual verification gating works |
| Supplier onboarding/verification | Implemented & verified (API/tests) | `/api/v2/onboarding`, `/suppliers/verification`, ownership/media checks; real supplier recruitment not done |
| Catalogue maintenance | Implemented (review workflow); freshness/pipeline unverified at scale | `/api/v2/catalog`, admin reviews, evidence gates; stub excel-import/manual-entry |
| Ordering/RFQ/quote | Implemented & verified (tests + staging device) | sealed RFQ, grants, quotes, comparison, acceptance; mobile acceptance intentionally disabled |
| Receiving/GRN/evidence | Server + integration verified; real-device offline workflow NOT CONFIRMED | GRN idempotency + `/evidence/files` exist; device receiving blocked by guarantee/carrier gate; offline outbox unit-tested only |
| Exceptions/returns/disputes | Partial | returns/disputes/variance routes exist; mobile variance approval missing; refunds/credit notes routes missing |
| AP/reconciliation | Implemented backend, no UI; migration unapplied to staging/prod | G-02 tests 16/16; payment initiation external/blocked |
| Support/ownership | **MISSING / commercial gap** | no support tier, SLAs, onboarding playbook, incident rota evidenced; Sentry absent |
| Delivery/carrier | Partial | carrier assignment/shipment routes exist; live carrier flow not exercised |
| Financial control | Strong internal controls | credit reservation, guarantee gate, journals, audit chain verified by tests; production env/DB unverified |

---

## 7. Engineering cross-reference

**Verified capabilities (do not redo):** unified tenant/RBAC/auth; catalogue/review; RFQ/quotes/order/approval; GRN/variance/journal posting (integration 53/53); accounting posting/CoA/three-way match/ledger; notifications/deep links; funding boundary 13/13; device-staging buyer/supplier core journeys; Solver budget/commitment + supplier-performance briefs (9 + 6 tests); consolidated reporting (6 tests); AP payables core (16 tests); G-12/G-12b budget modules; unit/solver test configs; root suite 256 files / 1346 tests PASS at last verified stage.

**Additional gaps from this assessment (commercial/operational, complementing the 27-gap audit):** no customer validation; no legal/privacy terms or Egyptian counsel review recorded; support/incident process missing; pricing/packaging absent; competitor evidence stale/uncited; production migration/deploy/ASC/Android gaps unchanged; documentation drift (mobile checklist vs code); local `.env.local` mixed prod-DB+test-Clerk risk; no push notifications; no Arabic launch scope (deferred knowingly).

---

## 8. Pre-production gap register

| ID | Severity | Gap | Evidence | Business impact | Dependencies | Recommended resolution | Acceptance criteria | Blocker? |
|---|---|---|---|---|---|---|---|---|
| PG-01 | Critical | Branch not pushed/merged; production not deployed; production version unconfirmed | 11 commits ahead of `origin/main`; deployment plan prepared not executed | Cannot launch or get CI evidence | Owner approval; Neon backup; `APPLY_AFTER_NEON_BACKUP` | Owner-approved PR → green main CI → backup branch → protected deploy workflow | Same-SHA green CI; health `sourceCommit`/`releaseId` match; smoke pass | **Yes** |
| PG-02 | Critical | `20261224150000_accounts_payable` migration unapplied; staging DB 89 migrations vs repo 90 (`payable_exists=false`) | psql query; migration file | Deploying code without migration breaks AP queries | Owner migration approval | Apply on staging then production via guarded workflow; verify columns | Schema check + staging health + AP smoke | **Yes** |
| PG-03 | Critical | Live staging delivery→GRN→invoice→funding not executed; real-device offline receiving not verified | staging blocked at guarantee; integration only; offline unit tests only | Core procurement promise unproven under real operations | Funder sandbox/owner test policy; device test | Controlled staging funder test (no simulated money) + real-device airplane-mode matrix | One complete lifecycle with evidence + no duplicate GRN | **Yes** (for launch claim; pilot can run with controlled workaround per owner decision) |
| PG-04 | Critical | Android has no current-source build or functional evidence | EAS AAB at old `f221cace`; no emulator run for HEAD | Android users cannot be supported; Play launch impossible | Build credentials/owner; merge | Build current HEAD (EAS/local), install on emulator/device, run receiving/auth/offline smoke | Build artefact + emulator/device evidence | **Yes** (if Android in launch scope) |
| PG-05 | High | ASC `6835421009` not linked; TestFlight/Play submission not done | Expo `appStoreConnectApp: null`; build 29 unsubmitted | iOS distribution blocked | Owner dashboard/submit approval | Link ASC app; TestFlight internal build; device acceptance | TestFlight install + smoke evidence | **Yes** (for iOS launch) |
| PG-06 | High | No production monitoring/crash reporting (Sentry DSN absent); no alerting/support rota | env/file search; audit | Cannot detect/respond to production failures | Owner DSN + ops decision | Configure Sentry + alerts + on-call/support process | Event delivery proof + documented alert route | **Yes** |
| PG-07 | High | No customer validation, paid pilot, or real Egyptian WTP evidence | `EGYPT-PAID-PILOT-PLAN.md`; no interviews/signed terms | Commercial viability unknown; pricing risk | Owner/field access | Run discovery + paid pilot per plan; record dated notes | 5+ interviews, signed pilot, baseline KPIs | **Yes** before scale (pilot gate) |
| PG-08 | High | Legal/privacy/contracts not evidenced (Egypt data protection, customer/supplier terms, privacy notice, retention) | No legal review artefacts found | Regulatory/contractual exposure | Egyptian counsel/owner | Legal review, DPA/privacy notice, terms, retention policy | Signed-off policy + in-app links | **Yes** |
| PG-09 | High | Payables/reporting/Solver APIs have no UI; partial-invoice/credit-note/payment PSP missing | Audit + code inspection | Users cannot operate AP/reporting from UI; finance workflow incomplete | Product design; external PSP | Build web UIs; define invoice-line matching/credit-note workflow (G-02b); keep PSP external | UI workflow + E2E evidence; no fake payments | High (AP scope decision) |
| PG-10 | Medium | Solver alternatives/outcomes missing; Arabic/RTL deferred; multi-property cost-centre schema gap | G-05b/G-06b not started; Arabic deferred | Reduces premium value and local-language fit | Owner scope decisions | Prioritise after pilot; schema migration for cost-centre; Arabic post-launch | Documented acceptance evidence | No (deferrable for pilot) |
| PG-11 | Medium | Test/lint/coverage/Playwright gates incomplete | lint 309 errors; unit config fixed but stale specs excluded; browser suite unrun; coverage unmeasured | Release quality risk | OpenCode | Clean lint, run Playwright in CI, add coverage threshold report | Green CI report on main SHA | No (before scale) |
| PG-12 | Medium | Competitor/market research insufficient; search tool unavailable this session | No cited competitor data beyond FutureLog homepage; MaxAB/Wasoko unverified | Positioning/pricing risk | Research access (Astra/owner) | Astra competitor + customer research from live sources | Cited evidence pack | No |

---

## 9. Launch recommendation

**Is HV/HOVIN commercially ready for a controlled Egyptian market launch?**
**NO — not for an open/self-serve launch.** It is technically substantive and has a credible Egypt wedge, but it is **not commercially validated** (no interviews, no paid pilot, no WTP evidence), **not production-deployed**, and missing mobile/observability/legal gates.

**Genuine production blockers:** PG-01 (merge/deploy/production identity), PG-02 (pending migration), PG-03 (live lifecycle + real-device offline receiving proof), PG-04/PG-05 (Android current build + iOS TestFlight/ASC), PG-06 (monitoring/support), PG-07 (paid-pilot validation), PG-08 (legal/privacy/terms), plus lint/browser/coverage gates.

**Minimum viable launch scope (after blockers):** English-only, owner-supervised, single Egyptian hotel-group/restaurant-group pilot; HV web for onboarding/catalogue/RFQ/quote/approval/orders/GRN/receiving/journals/AP payables/consolidated report (with UI where ready); HOVIN on iOS TestFlight and one validated Android build for receiving/GRN/evidence/offline sync and supplier RFQ/quote; export CSV/XLSX for accounting; external funding/ETA submission disabled until credentials/contracts; manual onboarding/support; no mobile quote acceptance.

**Can be deferred without unacceptable risk:** Arabic/RTL full experience (deferred by recorded decision; disclose to pilot users), self-serve billing/payment PSP, direct SAP/Opera/Odoo connectors, Solver alternatives/expected-outcome optimisation, volume-deal marketplace, supplier paid services, mobile payables/reporting screens.

**Three actions with greatest six-month impact on adoption and monetization:**
1. **Close one real paid Egyptian pilot group** (hotel or restaurant group) with baseline KPIs: receiving-time reduction, discrepancy capture, GRN completeness, approval cycle time, invoice-match rate — validates WTP and generates the case study.
2. **Make receiving + offline GRN reliable on both iOS and Android** (current-source Android build, real-device airplane-mode/retry/conflict tests) — the sharpest operational pain point and the adoption wedge.
3. **Ship the financial-control trust loop visible to finance**: AP payables UI + invoice/GRN matching/discrepancy holds + consolidated multi-property report + CSV/ETA-ready invoice records — converts operator use into management willingness to pay.

---

## 10. Prioritized execution roadmap

**Critical blockers (must resolve before any production release):** PG-01 deploy/merge, PG-02 migration, PG-03 live lifecycle + offline device proof, PG-04 Android current build, PG-05 ASC/TestFlight, PG-06 observability, PG-07 paid-pilot validation, PG-08 legal/privacy.

**High-impact improvements (before or during pilot):** AP/reporting/Solver UI surfaces; real-device offline receiving matrix; push notifications; pricing/packaging validation (Van Westendorp with real buyers); supplier recruitment/activation plan; support/SLA process; competitor evidence refresh (Astra); clean lint/Playwright/coverage gates.

**Later-stage enhancements:** G-02b invoice lines/partial matching + credit-note lifecycle + external PSP; G-05b Solver alternatives/consolidation/expected outcomes; G-06b cost-centre/per-property budget schema; Arabic/RTL full localisation; direct ERP/accounting connectors (OPERA/SAP/local packages); volume deals/supplier premium services; self-serve onboarding/billing.

**Approval gate:** No production change, merge, migration, deployment or store submission is authorised by this assessment. Review the gaps/priorities/dependencies and explicitly approve the scope before implementation or launch actions begin.
