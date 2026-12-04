# Solver Wiring Research — R&D Read-Only Notes

- **Date (UTC):** 2026-12-03T03:11:30Z (from `date -u` in this run)
- **Owner:** R&D Lead
- **Scope:** Read-only research for wiring HV solver into procurement autopilot, cashflow management, inventory control, and HOVIN receipts and camera counts.
- **Constraints observed:** No download/clone/install/run. No production changes. No pushes/sends. No invented dates/versions/licences/figures. Sources cited; unread items marked UNVERIFIED.
- **Context inputs:** Mozi request relayed by Dino CTO; HOVIN described as offline-first field app (branch `codex/hovin-mobile-rebuild`, `hovin/` folder) with SQLite outbox, barcode scan, camera shelf counts, GRN receipts against `/api/v2`. This context was provided in-task; I did not inspect branch/folder code in this run.

## Evidence method

- GitHub repo metadata gathered via `curl https://api.github.com/repos/<owner>/<repo>` (read-only; fields captured: license SPDX, pushed_at, updated_at, archived where returned).
- npm registry metadata gathered via `curl https://registry.npmjs.org/<pkg>/latest` for selected packages.
- Repo READMEs/pages read via `webfetch` on GitHub URLs listed per find.
- Web search used for discovery; claims included only when supported by a page I read or API/registry data I captured. Search snippets alone are treated as discovery, not proof.

---

## 1) Inventory demand forecasting with seasonality and events, with prediction intervals

### Best-practice techniques (from read sources)

| Technique | Seasonality/events handling | Prediction intervals | Evidence read | Notes / HV fit signal |
|---|---|---|---|---|
| Seasonal naive / moving-average baselines | Seasonality via seasonal lag; events not intrinsic | Usually empirical/quantile bands from residuals; not shown as built-in on cited page | Read: GitHub repo page `wavde/demand-forecasting` README via webfetch (described seasonal-naive baseline, ETS/SARIMA/LightGBM, rolling-origin backtest; "Probabilistic evaluation: score the prediction intervals directly..." listed as future/consideration) | Good baseline discipline; production use requires explicit interval method. |
| ETS / SARIMA / state-space time series | ETS/SARIMA model seasonality; events require exogenous regressors/extensions | Can produce intervals from model; not fully detailed on page read | Read: `wavde/demand-forecasting` README; `bravo2024/DemandForecast` search snippet showed ARIMA/SARIMA/GARCH diagnostics (page not fully read beyond snippet - treat details as UNVERIFIED) | Classical, interpretable; fit depends on data volume and TS/Node implementation path. |
| Gradient-boosted trees (LightGBM) with lag/seasonal features | Seasonality/events encoded as features | Intervals via quantile regression or conformal/residual methods; implementation-specific | Read: `wavde/demand-forecasting` README; `chipidaza23/ForecastHub` README excerpt via search (read partially in snippet; full page not fetched) | Flexible for events/promos; needs careful backtesting and interval calibration. |
| Foundation model zero-shot forecasting (TimesFM) | Learns temporal patterns; explicit event regressors not native in core package read | Quantile forecast outputs (q10-q90) documented | Read: `AgentiX-E/timesfm-ts` README via webfetch; repo metadata via GitHub API | TS/Node-native candidate; heavy model/runtime; event handling would need external design. |

### Candidate libraries / finds

#### Find 1.1 — AgentiX-E/timesfm-ts
| Field | Value |
|---|---|
| Verdict ID | RND-SOLVER-2026-12-03-001 |
| Date (UTC) | 2026-12-03T03:11:30Z |
| Related request ID | Mozi/Dino CTO solver-wiring R&D request (2026-12-03) |
| Tool/skill/library/dependency | `@agentix-e/timesfm-core` / `timesfm-ts` (Node/TS TimesFM 2.5 port) |
| Repo/source URL | https://github.com/AgentiX-E/timesfm-ts |
| Reviewer (R&D) | R&D Lead |
| Verdict | **REJECTED** (for immediate solver wiring as default path) |
| Better alternative (if any) | For near-term HV solver wiring, use a lighter statistical/feature-based forecasting service in Node/TS with explicit backtesting and calibrated intervals; evaluate foundation models only after a measured spike. No specific alternative library fully verified as TS/Node + seasonality + events + intervals in this run. |
| Licence | Apache-2.0 (GitHub API `license.spdx_id`: Apache-2.0; README also states Apache 2.0) |
| Last commit/date evidence | GitHub API: `pushed_at=2026-07-06T15:47:36Z`, `updated_at=2026-07-05T15:00:13Z`, `archived=false` |
| Maintenance/activity | Recent push date visible on GitHub API (2026-07-06T15:47:36Z). Activity present; long-term maintenance not assessed beyond API/readme. |
| Code/dependency review notes | Read README: Node.js/TS reimplementation of TimesFM 2.5 using ONNX Runtime; "Model (885 MB zip / ~928 MB ONNX) are downloaded on-demand"; Node >=22; RAM 4GB min / 8GB+ recommended; disk 2GB for model; univariate only; no fine-tuning API; browser memory caveat. Did not read source code, package manifests, or benchmark scripts. |
| HV fit | Partial technical fit: TS/Node-native and has quantile intervals. Poor fit for immediate HOVIN/offline or lightweight backend solver path due to model size, runtime/memory footprint, and univariate/no-native-event-regressor limitations stated in README. |
| Risks | Large model artifact distribution; runtime memory/latency; operational complexity; univariate limitation; model/license terms for weights need separate legal review before use; no install approved. |
| Security second check required | Yes - Data Security and Cyber Security before any install |
| Security second check verdict | Pending |
| Mozi approval required | Yes |
| Approval inbox ID | Pending (not submitted this run) |

**Evidence**
- Links: https://github.com/AgentiX-E/timesfm-ts
- What was read: README via webfetch (Overview, Key Features, Packages, Quick Start, ForecastConfig, Output Shape, Known Limitations, System Requirements, License). GitHub API metadata via curl.
- Exact findings: README states "zero-shot time series forecasting", "Point forecasts + 10 quantile bands (mean, q10–q90)", "Univariate only", "Model (885 MB zip / ~928 MB ONNX) are downloaded on-demand", "Node.js ≥ 22.x", "RAM 4 GB / 8 GB+ recommended", "Disk (model) 2 GB".

#### Find 1.2 — Nixtla/statsforecast (reference, not TS/Node)
| Field | Value |
|---|---|
| Verdict ID | RND-SOLVER-2026-12-03-002 |
| Date (UTC) | 2026-12-03T03:11:30Z |
| Related request ID | Mozi/Dino CTO solver-wiring R&D request (2026-12-03) |
| Tool/skill/library/dependency | Nixtla `statsforecast` |
| Repo/source URL | https://github.com/Nixtla/statsforecast |
| Reviewer (R&D) | R&D Lead |
| Verdict | **REJECTED** (for direct TypeScript/Node solver wiring) |
| Better alternative (if any) | If HV accepts Python microservice sidecar, evaluate separately; for in-process TS/Node solver, find not a fit. No verified TS/Node equivalent selected this run. |
| Licence | Apache-2.0 (GitHub API `license.spdx_id`: Apache-2.0) |
| Last commit/date evidence | GitHub API: `pushed_at=2026-11-23T21:14:45Z`, `updated_at=2026-12-03T02:03:28Z` |
| Maintenance/activity | Recently updated per GitHub API (pushed 2026-11-23T21:14:45Z; updated 2026-12-03T02:03:28Z). |
| Code/dependency review notes | Read only GitHub API metadata in this run; did not read README/source. Known as Python forecasting library from ecosystem context, but Python/runtime details not verified from read docs in this run. |
| HV fit | Low for requested TypeScript/Node backend in-process fit. Possible only as separate service architecture, which adds operational complexity and is outside "nothing installed" scope. |
| Risks | Language/runtime mismatch; service boundary complexity; unverified feature details for seasonality/events/intervals in this run. |
| Security second check required | Yes - Data Security and Cyber Security before any install |
| Security second check verdict | Pending |
| Mozi approval required | Yes |
| Approval inbox ID | Pending (not submitted this run) |

**Evidence**
- Links: https://github.com/Nixtla/statsforecast
- What was read: GitHub API metadata only (license, pushed_at, updated_at). README/source not read.
- Exact findings: Apache-2.0; pushed_at 2026-11-23T21:14:45Z. Feature-level claims UNVERIFIED.

---

## 2) Procurement optimisation and supplier allocation under budgets, credit limits and payment terms

### Approaches (best-practice)

| Approach | Fits budgets / credit limits / payment terms | Strengths | Limitations | Evidence read |
|---|---|---|---|---|
| Linear Programming (LP) | Budgets, linear credit caps, simple blended cost constraints; payment terms can be modeled as cost coefficients or period cash constraints in extended model | Fast, explainable, mature solvers | Cannot natively enforce integrality/min-order/MOQ without MILP | Read: jsLPSolver README, YALPS README, HiGHS/highs-js README, glpk.js README |
| Mixed-Integer Linear Programming (MILP) | Yes for MOQ/minimum-order-quantity/pack sizes/yes-no supplier selection; budgets/credit limits as linear constraints; payment terms via time-phased cashflow constraints | Handles discrete procurement decisions | Can become hard/slow at scale; needs careful modeling and solver limits | Read: jsLPSolver README (integer/binary), YALPS README (integer/mixed integer), highs-js README (LP/MILP), glpk.js README (LP/MILP) |
| Constraint Programming (CP) | Good for logical/combinatorial constraints; can model allocation rules | Flexible for complex logical rules | Different solver ecosystem; no CP solver evaluated in TS/Node in this run | UNVERIFIED - no CP library read in this run. |
| Heuristics/metaheuristics (greedy, local search, GA) | Can encode business rules and non-linearities | Useful fallback when exact MILP too slow/complex | No optimality guarantee; harder to audit | UNVERIFIED - no specific heuristic library read in this run. |

### Candidate libraries / finds

#### Find 2.1 — HiGHS / highs-js
| Field | Value |
|---|---|
| Verdict ID | RND-SOLVER-2026-12-03-003 |
| Date (UTC) | 2026-12-03T03:11:30Z |
| Related request ID | Mozi/Dino CTO solver-wiring R&D request (2026-12-03) |
| Tool/skill/library/dependency | `highs` (highs-js), WebAssembly build of HiGHS |
| Repo/source URL | https://github.com/lovasoa/highs-js (npm: https://www.npmjs.com/package/highs); upstream solver https://github.com/ERGO-Code/HiGHS |
| Reviewer (R&D) | R&D Lead |
| Verdict | **APPROVED** (for R&D validation / spike candidate; install still requires Mozi approval) |
| Better alternative (if any) | None identified among TS/Node-accessible options read in this run for combined LP/MILP capability and active upstream. |
| Licence | MIT (highs-js README badge/page and npm registry `license: MIT`; HiGHS GitHub API `license.spdx_id: MIT`) |
| Last commit/date evidence | highs-js GitHub API via `lovasoa/highs-js` returned no repo data in this run (UNVERIFIED via that path); npm registry showed `highs@1.16.0`. HiGHS upstream GitHub API: `pushed_at=2026-12-02T22:18:41Z`, license MIT. highs-js README viewed on GitHub `ERGO-Code/highs-js` page. |
| Maintenance/activity | HiGHS upstream very active per API push date (2026-12-02T22:18:41Z). highs-js npm latest 1.16.0 observed; highs-js repo push date not confirmed due API lookup miss. |
| Code/dependency review notes | Read highs-js README: "compiles HiGHS to WebAssembly and solves linear, mixed-integer, and convex quadratic models in Node.js and modern browsers"; no native add-on/service; supports LP/MILP/convex QP; async load, solve synchronous after init; model dispose guidance. Did not read source/build scripts. |
| HV fit | Strong fit for Node/TS procurement allocation prototypes: can express budgets/credit caps/min-max/quantity constraints; MILP supports discrete supplier/package decisions. Payment-term timing needs modeling layer (multi-period cash constraints/objective), not a turnkey procurement module. |
| Risks | WASM size/load behavior; MILP solve time on large instances; modeling correctness risk; browser/main-thread blocking if misused; license/provenance check for bundled binaries before install. |
| Security second check required | Yes - Data Security and Cyber Security before any install |
| Security second check verdict | Pending |
| Mozi approval required | Yes |
| Approval inbox ID | Pending (not submitted this run) |

**Evidence**
- Links: https://github.com/lovasoa/highs-js, https://github.com/ERGO-Code/HiGHS, https://www.npmjs.com/package/highs
- What was read: highs-js README via webfetch (features, quick start, API, solver types, WASM loading, versioning). npm registry metadata via curl (`name highs`, `version 1.16.0`, `license MIT`). HiGHS API metadata via curl.
- Exact findings: README states "solves linear, mixed-integer, and convex quadratic models in Node.js and modern browsers"; "no native add-on and no solver service to operate"; "package major and minor version match the embedded HiGHS version".

#### Find 2.2 — glpk.js
| Field | Value |
|---|---|
| Verdict ID | RND-SOLVER-2026-12-03-004 |
| Date (UTC) | 2026-12-03T03:11:30Z |
| Related request ID | Mozi/Dino CTO solver-wiring R&D request (2026-12-03) |
| Tool/skill/library/dependency | `glpk.js` |
| Repo/source URL | https://github.com/jvail/glpk.js |
| Reviewer (R&D) | R&D Lead |
| Verdict | **REJECTED** (as primary recommendation) |
| Better alternative (if any) | `highs-js` (Find 2.1) for more permissive license and stronger active upstream signal observed in this run. |
| Licence | GPL-3.0 (GitHub API `license.spdx_id`: GPL-3.0) |
| Last commit/date evidence | GitHub API: `pushed_at=2025-12-24T07:42:19Z`, `updated_at=2026-09-06T17:52:20Z`, `archived=false` |
| Maintenance/activity | Last push 2025-12-24T07:42:19Z per API; older activity than other candidates reviewed. |
| Code/dependency review notes | Read README: GLPK/WASM for browser/node; LP/MILP JSON interface; async API; Docker/emsdk build notes. Did not read source. |
| HV fit | Technically capable for LP/MILP, but GPL-3.0 is a high-friction licence for HV product integration and requires legal/compliance review before any consideration. |
| Risks | GPL-3.0 copyleft obligations; older push date; integration/legal review burden. |
| Security second check required | Yes - Data Security and Cyber Security before any install |
| Security second check verdict | Pending |
| Mozi approval required | Yes |
| Approval inbox ID | Pending (not submitted this run) |

**Evidence**
- Links: https://github.com/jvail/glpk.js
- What was read: README via webfetch (overview, install, API, build). GitHub API metadata via curl.
- Exact findings: README states "JavaScript/WebAssembly port of GLPK... for browser & node"; API supports LP/MILP structures (`binaries`, `generals`).

#### Find 2.3 — jsLPSolver
| Field | Value |
|---|---|
| Verdict ID | RND-SOLVER-2026-12-03-005 |
| Date (UTC) | 2026-12-03T03:11:30Z |
| Related request ID | Mozi/Dino CTO solver-wiring R&D request (2026-12-03) |
| Tool/skill/library/dependency | `javascript-lp-solver` (jsLPSolver) |
| Repo/source URL | https://github.com/JWally/jsLPSolver |
| Reviewer (R&D) | R&D Lead |
| Verdict | **REJECTED** (as primary solver for procurement optimization) |
| Better alternative (if any) | `highs-js` (Find 2.1) for stronger solver capability/performance positioning; `YALPS` (Find 2.4) for lighter TS LP/MIP cases where appropriate. |
| Licence | Unlicense (GitHub API `license.spdx_id`: Unlicense; README badge "License: Unlicense") |
| Last commit/date evidence | GitHub API: `pushed_at=2026-11-28T14:38:50Z`, `updated_at=2026-11-30T10:44:50Z`, `archived=false` |
| Maintenance/activity | Recent push in 2026 per API; active repo signals. |
| Code/dependency review notes | Read README: pure JS/TS, zero deps, LP/MIP/multi-objective; browser/node/workers; integer/binary support; performance section compares to HiGHS-WASM with mixed results. Did not audit source. |
| HV fit | Possible for small/simple allocation models; less suitable as primary solver where larger MILP procurement models may emerge. Easy integration but capability/performance ceiling needs benchmarking before use. |
| Risks | Performance/scale limits on harder MILP; modeling/validation burden; no independent benchmark run in this repo. |
| Security second check required | Yes - Data Security and Cyber Security before any install |
| Security second check verdict | Pending |
| Mozi approval required | Yes |
| Approval inbox ID | Pending (not submitted this run) |

**Evidence**
- Links: https://github.com/JWally/jsLPSolver
- What was read: README via webfetch (features, install, constraints, integer programming, performance, testing). GitHub API metadata via curl.
- Exact findings: README states "LP... MIP... Multi-Objective Optimization... Zero Dependencies... Works in Node.js, browsers, and Web Workers"; integer/binary via `ints`/`binaries`.

#### Find 2.4 — YALPS
| Field | Value |
|---|---|
| Verdict ID | RND-SOLVER-2026-12-03-006 |
| Date (UTC) | 2026-12-03T03:11:30Z |
| Related request ID | Mozi/Dino CTO solver-wiring R&D request (2026-12-03) |
| Tool/skill/library/dependency | `yalps` |
| Repo/source URL | https://github.com/IanManske/YALPS |
| Reviewer (R&D) | R&D Lead |
| Verdict | **APPROVED** (for small/medium LP-MILP spike candidate; install still requires Mozi approval) |
| Better alternative (if any) | `highs-js` (Find 2.1) may be better for harder/larger MILP; YALPS may be better for lightweight TS-native integration where problem size is controlled. |
| Licence | MIT (GitHub API `license.spdx_id`: MIT) |
| Last commit/date evidence | GitHub API: `pushed_at=2026-03-02T07:23:29Z`, `updated_at=2026-11-30T10:44:49Z`, `archived=false`, `open_issues=2` |
| Maintenance/activity | Push date 2026-03-02T07:23:29Z; repo updated 2026-11-30T10:44:49Z per API. Maintenance appears present but less recent push than HiGHS upstream. |
| Code/dependency review notes | Read README: TS rewrite of jsLPSolver; supports non-integer/integer/mixed integer LP; "geared towards small LP problems"; warns large problems (few thousand vars/constraints, few hundred integer vars at most) need benchmarking; no multiobjective/unrestricted/external solvers. Did not read source. |
| HV fit | Good TS ergonomics for small allocation models (budget/credit cap constraints, simple integer decisions). Must be size-bounded and benchmarked against real HV procurement data shapes before use. |
| Risks | Scale limits; no built-in multi-period cash/payment-term modeling; performance uncertain for real procurement complexity. |
| Security second check required | Yes - Data Security and Cyber Security before any install |
| Security second check verdict | Pending |
| Mozi approval required | Yes |
| Approval inbox ID | Pending (not submitted this run) |

**Evidence**
- Links: https://github.com/IanManske/YALPS
- What was read: README via webfetch (what/usage/examples/performance/maintenance). GitHub API metadata via curl.
- Exact findings: README states "solve non-integer, integer, and mixed integer LP problems"; "geared towards small LP problems"; "few thousand or less... integer variables should be a few hundred at the most" as general rule.

#### Find 2.5 — lp-model
| Field | Value |
|---|---|
| Verdict ID | RND-SOLVER-2026-12-03-007 |
| Date (UTC) | 2026-12-03T03:11:30Z |
| Related request ID | Mozi/Dino CTO solver-wiring R&D request (2026-12-03) |
| Tool/skill/library/dependency | `lp-model` |
| Repo/source URL | https://github.com/DominikPeters/lp-model |
| Reviewer (R&D) | R&D Lead |
| Verdict | **REJECTED** (standalone; potential adjunct only, not verified) |
| Better alternative (if any) | Use `highs-js` or `YALPS` directly for solver spike; consider modeling helpers only after code/read review. |
| Licence | MIT (GitHub API not captured in this run; README badge shows MIT on npm - UNVERIFIED via API) |
| Last commit/date evidence | GitHub repo page read showed created/commits metadata in header snippet? README/webfetch did not expose pushed_at; GitHub API not queried. **UNVERIFIED**. |
| Maintenance/activity | UNVERIFIED - no push date captured. |
| Code/dependency review notes | Read README: JS package for modeling LP/ILP, exports to CPLEX LP format, can solve with highs-js/glpk.js/jsLPSolver. Did not read source/tests. |
| HV fit | Possible modeling convenience layer; adds dependency/abstraction. Not necessary for initial solver spike. |
| Risks | Maintenance unknown; abstraction mismatch; extra dependency. |
| Security second check required | Yes - Data Security and Cyber Security before any install |
| Security second check verdict | Pending |
| Mozi approval required | Yes |
| Approval inbox ID | Pending (not submitted this run) |

**Evidence**
- Links: https://github.com/DominikPeters/lp-model
- What was read: README via webfetch. No API metadata captured.
- Exact findings: README states it can "read from and exported to .lp CPLEX LP format, and solved using highs-js... glpk.js... jsLPSolver".

---

## 3) Cashflow projection from purchase orders and payment terms

### Standard modelling approach (evidence-based)

| Approach component | Description | Evidence read |
|---|---|---|
| Direct receipts-and-payments forecast | Build period-by-period cash in/out from operational documents (invoices, POs, payroll, taxes, debt service, capex) rather than only accrual P&L. | Read: Model Reef "Receipts & Payments Forecasting..." (web search result opened via excerpt; page content partially read in search excerpts). |
| Collections timing / payment terms conversion | Convert AR/AP due dates and terms into expected cash weeks; use terms-based, aging-based, or behavior-based timing; model partial payments and delays. | Read: Model Reef "AR Collections Forecasting..." excerpt. |
| PO / procurement timing | Place outflows on payment month based on PO/order, delivery/receipt, invoice, and supplier terms; separate deposits and balances when decision-useful. | Read: Zmartly cash flow forecast guide excerpt; FoxPlan project cash flow excerpt. |
| Tax treatment as cash timing | Include VAT/tax as actual cash in/out in the period paid/received; keep assumptions visible. | Read: Zmartly excerpt (VAT registered business: forecast actual cash amounts including VAT; show expected VAT payment/refund separately). |
| Rolling horizon / scenario sensitivity | Use rolling short-term horizon (13-week common) and scenario ranges for timing uncertainty. | Read: Cleverence 13-week cash flow article excerpt; Capitalise/Zmartly excerpts. |

### Inputs needed (minimum practical set for HV/solver)

| Input | Why needed | Source / evidence |
|---|---|---|
| PO header/line totals (gross, net, tax, currency) | Drives expected outflow magnitude | PO is source of commitment; cashflow guides emphasize operational drivers/PO schedules (Model Reef receipts/payments excerpt; FoxPlan). |
| Supplier payment terms (net days, deposit %, milestone, due-on-receipt) | Converts PO/invoice dates to expected cash date | Model Reef collections/receipts timing; Oracle Cash Management doc excerpt shows payment terms/date options for PO forecasting. |
| PO dates: order date, promised/expected delivery, receipt/GRN date, invoice date | Determines when obligation becomes payable and when inventory/expense recognized operationally | Oracle Cash Management user guide excerpt (shipment promised/need by/release due/created + payment terms options). FoxPlan "place every amount on its payment month". |
| Tax/VAT rates, tax recoverability, tax payment schedule | VAT/tax affects cash timing and amount | Zmartly excerpt explicitly calls out VAT cash timing and separate VAT payment/refund. |
| Delivery schedule / partial shipments | Splits cash outflows by shipment milestone | FoxPlan payment schedule/installments; PO partial receipts common operationally - **specific HV schema UNVERIFIED**. |
| Partial receipts / GRN quantities and acceptance status | Only received/accepted quantities may trigger invoice/payment depending on terms | HOVIN context includes GRN receipts; payment timing often tied to receipt/invoice - **HV rule UNVERIFIED**. |
| Credit limits / available credit / supplier credit terms | Constrains procurement plan and cash impact; affects whether purchases possible | Request context; modeling implication. No external doc read specifically for HV credit-limit schema - **UNVERIFIED**. |
| Opening cash/bank balance, credit facility draw rules | Starting point and liquidity constraint | Zmartly/Capitalise excerpts. |
| Expected customer receipts / marketplace payout delays (if relevant) | Offsets outflows in net cash forecast | Zmartly excerpt. |

### Candidate libraries / finds

#### Find 3.1 — No turnkey TS/Node "PO cashflow projection" library approved
| Field | Value |
|---|---|
| Verdict ID | RND-SOLVER-2026-12-03-008 |
| Date (UTC) | 2026-12-03T03:11:30Z |
| Related request ID | Mozi/Dino CTO solver-wiring R&D request (2026-12-03) |
| Tool/skill/library/dependency | No specific library selected; modelling pattern only |
| Repo/source URL | Evidence sources read: https://modelreef.com/blog/how-to-forecast-collections-from-invoices-ar-and-payment-terms (search-discovered; content partially seen in excerpts), https://modelreef.com/blog/receipts-payments-forecasting-building-a-cash-projection-from-operational-drivers (excerpt), https://zmartly.co.uk/news-insights/cash-flow-forecast, https://fox-plan.com/articles/project-cash-flow, https://docs.oracle.com/cd/E18727_01/doc.121/e13483/T359831T359838.htm |
| Reviewer (R&D) | R&D Lead |
| Verdict | **REJECTED** (for adopting an external library now) / **APPROVED** (for internal model-pattern spike only, no install) |
| Better alternative (if any) | Build an internal deterministic cash-timing model in HV backend using PO/GRN/payment-term/tax inputs; keep formulas auditable and scenario-driven. |
| Licence | N/A - no library selected |
| Last commit/date evidence | N/A |
| Maintenance/activity | N/A |
| Code/dependency review notes | Read web excerpts/pages for Zmartly, FoxPlan, Model Reef, Oracle Cash Management docs. Did not find a verified TS/Node library specialized for PO/payment-term cash projection in this run. |
| HV fit | Internal model pattern fits HV because inputs already exist conceptually (POs, payment terms, GRN/HOVIN receipts, tax). Avoids unnecessary dependency. |
| Risks | Model assumptions can be wrong; partial receipts/tax/payment-term edge cases; needs reconciliation to actual bank movements. |
| Security second check required | Yes - if any external library later proposed |
| Security second check verdict | Pending |
| Mozi approval required | Yes - for any implementation/install decision |
| Approval inbox ID | Pending (not submitted this run) |

**Evidence**
- Links: as above.
- What was read: Zmartly article excerpt/content via websearch; FoxPlan excerpt; Model Reef excerpts; Oracle Cash Management page excerpt.
- Exact findings: Oracle doc indicates PO cash activity dates can be based on shipment/promised/need-by/release/invoice dates and optionally payment terms. Zmartly/FoxPlan/Model Reef emphasize timing by payment dates/terms, not just accruals.

---

## 4) On-device object counting for retail and stock shelves on iOS and Android

### Constraints applied

- On-device only (no cloud vision API).
- Candidate must be usable from Expo/React Native app, or have a clear RN bridge path; native-only options marked accordingly.
- Licence and maintenance status required.

### Candidate libraries / finds

#### Find 4.1 — react-native-fast-tflite
| Field | Value |
|---|---|
| Verdict ID | RND-SOLVER-2026-12-03-009 |
| Date (UTC) | 2026-12-03T03:11:30Z |
| Related request ID | Mozi/Dino CTO solver-wiring R&D request (2026-12-03) |
| Tool/skill/library/dependency | `react-native-fast-tflite` |
| Repo/source URL | https://github.com/margelo/react-native-fast-tflite |
| Reviewer (R&D) | R&D Lead |
| Verdict | **APPROVED** (for technical spike candidate; install still requires Mozi approval) |
| Better alternative (if any) | `onnxruntime-react-native` may be better if model ecosystem/ONNX portability is preferred; `react-native-fast-tflite` is strong for TFLite + VisionCamera integration. |
| Licence | MIT (GitHub repo page read; README/license section visible; GitHub API not captured in this run - UNVERIFIED via API) |
| Last commit/date evidence | GitHub API: `pushed_at=2026-09-11T09:33:15Z`, `updated_at=2026-12-01T21:38:24Z`, `archived=false` |
| Maintenance/activity | Recent update metadata present per API (updated 2026-12-01T21:38:24Z; push 2026-09-11T09:33:15Z). |
| Code/dependency review notes | Read README: high-performance TFLite for React Native via Nitro Modules; on-device inference; GPU delegates (CoreML/Metal/OpenGL); supports loading .tflite from bundle/URL; VisionCamera integration example; input/output as ArrayBuffers; no cloud requirement stated. Did not read source/native code. |
| HV fit | Good fit for HOVIN on-device shelf counting if a TFLite object-detection/counting model is selected. Expo compatibility needs verification (Nitro Modules/config plugin/prebuild/dev client implications) - **UNVERIFIED**. |
| Risks | Model accuracy on dense shelves; Expo managed workflow compatibility uncertain; device performance/thermal; model update/distribution; need evaluation dataset. |
| Security second check required | Yes - Data Security and Cyber Security before any install |
| Security second check verdict | Pending |
| Mozi approval required | Yes |
| Approval inbox ID | Pending (not submitted this run) |

**Evidence**
- Links: https://github.com/margelo/react-native-fast-tflite
- What was read: README via webfetch (features, installation, usage, VisionCamera example, GPU delegates). GitHub API metadata via curl.
- Exact findings: README states "High-performance TensorFlow Lite library for React Native... GPU-accelerated delegates (CoreML/Metal/OpenGL)"; shows local model loading and VisionCamera frame processing.

#### Find 4.2 — onnxruntime-react-native
| Field | Value |
|---|---|
| Verdict ID | RND-SOLVER-2026-12-03-010 |
| Date (UTC) | 2026-12-03T03:11:30Z |
| Related request ID | Mozi/Dino CTO solver-wiring R&D request (2026-12-03) |
| Tool/skill/library/dependency | `onnxruntime-react-native` |
| Repo/source URL | https://www.npmjs.com/package/onnxruntime-react-native (npm registry); https://github.com/microsoft/onnxruntime (upstream repo) |
| Reviewer (R&D) | R&D Lead |
| Verdict | **APPROVED** (candidate for evaluation; install still requires Mozi approval) |
| Better alternative (if any) | `react-native-fast-tflite` may be simpler for TFLite-only path; ONNX Runtime may be better for ONNX model portability and broader operator/runtime options. |
| Licence | MIT (npm registry metadata `license: MIT` for `onnxruntime-react-native@1.24.3`) |
| Last commit/date evidence | npm registry: `onnxruntime-react-native@1.24.3` observed via curl. Upstream `microsoft/onnxruntime` GitHub API returned no data in this run (UNVERIFIED). |
| Maintenance/activity | Package version present on npm registry (1.24.3). Release cadence/commit recency UNVERIFIED due inability to read upstream repo API/page in this run. |
| Code/dependency review notes | Read npm registry metadata only (name/version/license/homepage/repository). npm page webfetch returned 403; GitHub README path returned 404. No README/source reviewed. |
| HV fit | Potentially good for on-device ONNX model inference in RN/Expo dev-client contexts, but Expo compatibility, model format, delegates, and performance are UNVERIFIED. |
| Risks | Insufficient evidence read; integration complexity unknown; Expo managed workflow compatibility unknown; model/operator support unknown. |
| Security second check required | Yes - Data Security and Cyber Security before any install |
| Security second check verdict | Pending |
| Mozi approval required | Yes |
| Approval inbox ID | Pending (not submitted this run) |

**Evidence**
- Links: https://www.npmjs.com/package/onnxruntime-react-native, https://github.com/microsoft/onnxruntime
- What was read: npm registry metadata via curl. npm page and GitHub README were not readable in this run (403/404).
- Exact findings: registry reports `onnxruntime-react-native@1.24.3`, license MIT. Functional/runtime claims UNVERIFIED.

#### Find 4.3 — Ultralytics YOLO (model/export ecosystem) for on-device counting
| Field | Value |
|---|---|
| Verdict ID | RND-SOLVER-2026-12-03-011 |
| Date (UTC) | 2026-12-03T03:11:30Z |
| Related request ID | Mozi/Dino CTO solver-wiring R&D request (2026-12-03) |
| Tool/skill/library/dependency | Ultralytics YOLO ecosystem (model/export path; e.g. YOLO11/YOLO26 exports) |
| Repo/source URL | https://github.com/ultralytics/ultralytics |
| Reviewer (R&D) | R&D Lead |
| Verdict | **REJECTED** (for direct HV bundling/use without legal/product review) |
| Better alternative (if any) | Use permissively licensed model/runtime path after verification (e.g., MIT-licensed model artifacts such as ShelfSet detector Find 4.4 as a starting spike candidate), or obtain appropriate commercial/licensing path if Ultralytics is desired. |
| Licence | AGPL-3.0 (GitHub API `license.spdx_id: AGPL-3.0`) |
| Last commit/date evidence | GitHub API: `pushed_at=2026-12-03T02:36:50Z`, `updated_at=2026-12-03T03:06:37Z` |
| Maintenance/activity | Very active per API timestamps on 2026-12-03. |
| Code/dependency review notes | Read GitHub API metadata; read Ultralytics yolo-ios-app README earlier in discovery? (yolo-ios-app page read indicated AGPL-3.0 and app/store packaging; core ultralytics repo README not fully read). AGPL-3.0 is a strong copyleft licence with network-use implications; legal/compliance review required. |
| HV fit | Technically strong for object detection models/exports, but licence is a major blocker for HV product integration without explicit legal/compliance decision. |
| Risks | AGPL-3.0 compliance obligations; legal review needed; model export/runtime integration complexity. |
| Security second check required | Yes - Data Security and Cyber Security before any install |
| Security second check verdict | Pending |
| Mozi approval required | Yes |
| Approval inbox ID | Pending (not submitted this run) |

**Evidence**
- Links: https://github.com/ultralytics/ultralytics
- What was read: GitHub API metadata. Ultralytics iOS app page also read during discovery (AGPL-3.0 noted). Core repo README not fully read.
- Exact findings: GitHub API reports AGPL-3.0; recent push 2026-12-03T02:36:50Z.

#### Find 4.4 — ShelfSet/shelf-object-detector (model artifact candidate)
| Field | Value |
|---|---|
| Verdict ID | RND-SOLVER-2026-12-03-012 |
| Date (UTC) | 2026-12-03T03:11:30Z |
| Related request ID | Mozi/Dino CTO solver-wiring R&D request (2026-12-03) |
| Tool/skill/library/dependency | `ShelfSet/shelf-object-detector` (pretrained shelf detector model artifacts) |
| Repo/source URL | https://github.com/ShelfSet/shelf-object-detector |
| Reviewer (R&D) | R&D Lead |
| Verdict | **APPROVED** (as R&D evaluation candidate only; no install/download) |
| Better alternative (if any) | None verified as MIT-licensed shelf-specific model in this run; general YOLO exports are alternatives but licence/fit differ. |
| Licence | MIT (GitHub API `license.spdx_id: MIT`; README states MIT) |
| Last commit/date evidence | GitHub API: `pushed_at=2026-09-09T15:30:20Z`, `updated_at=2026-09-09T15:42:30Z`, `archived=false` |
| Maintenance/activity | Last push 2026-09-09T15:30:20Z per API; limited recent activity. |
| Code/dependency review notes | Read README: provides shelf detection models (`shelf_server.pt`, `shelf_android.tflite`, `shelf_ios.mlpackage`); claims 1280x1280 input and end-to-end mobile exports with top 300 boxes; dataset/benchmark described in README; authors listed. Did not validate model files, benchmarks, dataset, or run inference. |
| HV fit | Promising for HOVIN shelf-count spike because it targets retail shelf CPG detection and provides mobile formats. Requires validation on HV-specific shelf conditions, counting accuracy, latency on target devices, and Expo/RN integration path. |
| Risks | Benchmark claims unverified by R&D; model may not generalize to HV inventory; file provenance/download integrity; integration work needed; no recent maintenance signal beyond 2026-09-09. |
| Security second check required | Yes - Data Security and Cyber Security before any install/download |
| Security second check verdict | Pending |
| Mozi approval required | Yes |
| Approval inbox ID | Pending (not submitted this run) |

**Evidence**
- Links: https://github.com/ShelfSet/shelf-object-detector
- What was read: README via webfetch (structure, dataset/benchmarks, mobile integration, training config). GitHub API metadata via curl.
- Exact findings: README states MIT; provides `.tflite` and `.mlpackage` mobile models; "trained to detect products on shelves with high density"; benchmark table included in README (not independently verified).

---

## 5) Reconciling physical count variance into forecast feedback

### Best-practice pattern (evidence-based synthesis)

| Practice | How variance feeds forecast/safety stock/reorder point | Evidence read |
|---|---|---|
| Count, reconcile, classify root cause | Physical count produces variance (book vs counted). Variance must be classified (shrink, mis-pick, receiving error, UoM, mislabel, unposted movement) before adjusting planning inputs. | Read: Cleverence "Physical inventory count..." and "Inventory count procedure..." excerpts (variance analysis, root-cause classification, approvals/audit trail). |
| Post approved adjustments to system of record | Approved adjustments correct on-hand/inventory position; planning must use corrected position, not stale book qty. | Read: Cleverence physical inventory count excerpt ("Post adjustments with proper approvals. Keep the ERP as the system of record"). |
| Close the feedback loop to forecast | Use variance history as signal: persistent negative bias may indicate shrink/loss or demand under-capture; persistent positive may indicate receipts/process errors. Adjust forecast inputs or add loss/shrink factor only after root-cause analysis. | Read: Cleverence inventory management best practice excerpts ("Close the loop. Compare forecast vs. actual, track bias... recalibrate safety stock"); general planning practice. Specific quantitative shrink-to-forecast formula UNVERIFIED. |
| Recalibrate safety stock / reorder point | Reorder point = demand during lead time + safety stock. Safety stock should reflect demand and supply variability; if variance reveals higher supply uncertainty, shrink, or count unreliability, review safety stock/service level and data quality. | Read: Cleverence best-practice excerpts (ROP/safety stock definitions; cycle counting and ABC cadence; recalibrate safety stock based on bias/stockouts/holding cost). |
| Improve count cadence by ABC/velocity | High-value/high-velocity items get more frequent cycle counts, reducing planning error propagation. | Read: Cleverence cycle counting excerpts; LogCluster A-B-C/cycle counting guidance excerpt. |

### Candidate libraries / finds

#### Find 5.1 — No external library recommended; internal feedback policy/model
| Field | Value |
|---|---|
| Verdict ID | RND-SOLVER-2026-12-03-013 |
| Date (UTC) | 2026-12-03T03:11:30Z |
| Related request ID | Mozi/Dino CTO solver-wiring R&D request (2026-12-03) |
| Tool/skill/library/dependency | Internal variance-to-planning feedback rules (no external library) |
| Repo/source URL | Evidence read: https://www.cleverence.com/articles/for-business/physical-inventory-count-4837, https://www.cleverence.com/articles/for-business/inventory-count-procedure-4381, https://www.cleverence.com/articles/for-business/inventory-management-best-practice-4821, https://www.cleverence.com/articles/for-business/best-practice-inventory-management-4827, https://log.logcluster.org/en/monitoring-and-counting |
| Reviewer (R&D) | R&D Lead |
| Verdict | **APPROVED** (internal policy/model design spike; no install) |
| Better alternative (if any) | N/A - no external library needed for the core feedback rule; any future analytics tool requires separate validation. |
| Licence | N/A |
| Last commit/date evidence | N/A |
| Maintenance/activity | N/A |
| Code/dependency review notes | Read web excerpts/pages listed above. No code/library evaluated. |
| HV fit | Strong fit: HOVIN camera/GRN counts can produce count events; solver can consume approved variance adjustments as inventory-position corrections and separately track bias/shrink signals for safety-stock/reorder review. |
| Risks | Feeding raw/unapproved count noise into forecasts can destabilize planning; root-cause misclassification; double-counting adjustments. Needs governance: approved count -> inventory adjustment -> planning signal. |
| Security second check required | Yes - if any external tool later proposed |
| Security second check verdict | Pending |
| Mozi approval required | Yes - for any workflow/product changes |
| Approval inbox ID | Pending (not submitted this run) |

**Evidence**
- Links: as above.
- What was read: Cleverence and LogCluster excerpts/pages via websearch/webfetch results.
- Exact findings: Sources support cycle counting/ABC cadence, variance root-cause investigation, approved adjustments to system of record, and recalibrating safety stock/ROP based on observed bias/variability.

---

## How this wires into the solver

### A. Procurement autopilot
- **Demand signal:** Use forecast output (point + interval) per SKU/location/time bucket. Intervals inform safety stock and conservative buy quantity; do not feed raw noisy counts directly into demand model.
- **Optimization:** Model supplier allocation as LP/MILP (Find 2.1 highs-js or 2.4 YALPS spike candidates). Constraints: budget, supplier credit limit, MOQ/pack size (integer/binary where needed), lead time, service level, inventory capacity. Objective: minimize landed cost/risk-adjusted cost while meeting demand/service constraints.
- **Payment terms / cash constraint:** Extend model with period cash caps using cashflow projection inputs (Find 3.1 pattern): PO totals, terms, tax, delivery/receipt schedule. Payment terms become time-phased cash outflows, not only unit price.
- **Feedback:** Approved count variances update on-hand and create exception signals; repeated variances adjust safety stock/reorder parameters, not ad-hoc one-off forecast overrides.

### B. Cashflow management
- **Inputs:** PO totals, payment terms, VAT/tax, delivery schedules, partial receipts/GRN acceptance, supplier credit limits, opening cash. HOVIN GRN receipts provide actual receipt timing/quantity events.
- **Model:** Deterministic receipts-and-payments projection by day/week. Map each PO line/milestone to expected payment date using terms and receipt/invoice rules. Include VAT/tax cash dates separately.
- **Solver wiring:** Procurement autopilot should query cash projection as a constraint ("can we afford this buy in week W under terms?") and/or co-optimize cost + cash feasibility. Start with sequential check; consider joint optimization only after measured spike.
- **Uncertainty:** Scenario bands for receipt timing, partial deliveries, and payment delays; do not present as certainty.

### C. Inventory control
- **Baseline:** Maintain on-hand, on-order, allocated, available, safety stock, reorder point per SKU/location.
- **Forecast + intervals:** Use prediction intervals to set service-level-aware safety stock. Seasonality/events should be features/inputs where data supports them.
- **Count variance feedback:** Physical/camera count creates variance record. After approval, adjust inventory position. Track variance bias by SKU/location/cause; feed into safety stock and reorder review cadence (ABC). 
- **Reorder logic:** ROP = expected demand during lead time + safety stock. Recompute on lead-time/demand variability changes and approved variance-driven adjustments.

### D. HOVIN receipts and camera counts
- **Receipts/GRN:** HOVIN offline-first GRN events (SQLite outbox, later synced to `/api/v2`) become receipt confirmations feeding cash timing (partial receipts) and inventory position updates.
- **Camera counts:** On-device object counting (Find 4.1/4.2 runtime candidates; 4.4 model candidate) produces count observations, not authoritative inventory by itself. Require confidence thresholds, user confirmation/review flow, and exception handling.
- **Variance loop:** Camera count vs book -> variance candidate -> review/approval -> inventory adjustment -> planning feedback. Keep raw model output auditable.
- **Offline-first constraint:** Model/runtime must support on-device inference and local persistence; avoid cloud vision APIs. Large model downloads/runtimes must be evaluated against mobile storage/perf and Expo packaging constraints (UNVERIFIED in this run).

---

## Unverified / gaps

| Item | Why unverified | What is needed before relying on it |
|---|---|---|
| highs-js repo push date via `lovasoa/highs-js` GitHub API | API lookup returned null in this run; used npm + ERGO-Code/highs-js README and HiGHS upstream API instead | Confirm canonical repo metadata/push date from GitHub page/API successfully. |
| onnxruntime-react-native functional behavior, Expo compatibility, delegates, maintenance | npm page 403; GitHub README 404; upstream microsoft/onnxruntime API returned null | Read official README/docs/release notes; verify RN/Expo support matrix and on-device delegates. |
| Expo/React Native compatibility for react-native-fast-tflite in HV HOVIN stack | README read, but no Expo-specific compatibility audit performed | Verify against HOVIN Expo SDK/version, dev-client/prebuild requirements, and device targets. |
| ShelfSet model benchmark claims and real-world HV accuracy | README benchmarks read but not independently validated; no model run | Evaluate on representative HV shelf images/devices with measured precision/recall/count error. |
| Any TS/Node library that natively covers seasonality + events + prediction intervals end-to-end for HV | timesfm-ts read but heavy/univariate; no other TS library fully verified | Run focused R&D spike comparing lightweight TS options and service-side Python options with measured backtests. |
| CP/heuristic solver libraries for procurement allocation in TS/Node | Not researched/read in depth | Separate read-only survey with licence/activity/code review. |
| HV-specific schemas/rules for partial receipts, credit limits, VAT/tax timing, payment-term semantics | Not inspected in code/DB; HOVIN context only provided in prompt | Read HV schema/API/docs and confirm business rules before implementation. |
| Legal/compliance implications of AGPL-3.0 / GPL-3.0 / model weights | R&D is not legal authority; licences noted only | Security/legal/compliance review before any install/use decision. |

## No-install / approval statement

This document is R&D research only. No package/tool/model was downloaded, cloned, installed, or run. No production system was touched. Any candidate adoption requires Mozi approval, R&D verdict routing through `docs/org/approval-inbox.md`, and Security second check before install.
