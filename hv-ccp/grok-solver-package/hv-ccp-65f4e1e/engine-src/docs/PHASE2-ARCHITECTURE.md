# Phase 2: Fail-closed ingestion, deterministic solver core, ledger

**Owners:** the MLP/OR Engineer and the Agentic Builder. The CTO sequences the work; the Verifier and the Validator gate every step.
**Versioning:** `profileVersion` (constraint and data contract), `solverSemVer` (CCP solver wrapper), the pinned solver library version, and, once the learning layer exists, `modelVersion`. All four go into `signalBundleHash` or `artifactHash`.
**PoC:** `poc/` implements steps B1–B8 below at minimal scope; 26/26 tests pass (see `VERIFICATION-REPORT.md`).

---

## 1. Language decision: Python 3.12+ (PoC ran on 3.13.5)

| Factor | Python | TypeScript |
|---|---|---|
| HiGHS bindings | `highspy`, official, MIT, wheels for macOS arm64 and Linux | `highs` npm (WASM build): slower and lags behind upstream |
| OR-Tools CP-SAT / GLOP | official `ortools` wheels | no official binding |
| Exact money arithmetic | `decimal.Decimal` in stdlib | needs a library (decimal.js / big.js) |
| ML layer (forecasts, scoring) | pandas / scikit-learn / statsmodels / LightGBM | weak |
| HV web stack (Next.js/TS) | separate service | same language |

**Decision: Python for the CCP core and the learning layer.** Expose it to the TypeScript HV platform through a narrow contract (JSON over HTTP or a job queue) whose payloads are the canonical artifacts defined here. TypeScript never re-implements solver or hash logic; it only verifies hashes, and the RFC 8785 rules below are the shared contract.

## 2. Module layout

```
hvccp/
  reasons.py      # reason-code catalog (stable codes, gate-scoped)
  canonical.py    # RFC 8785 JCS subset, sha256, decimal-string encoding
  gates.py        # normalise + gate1/gate2/gate3 + quarantine records + parity assert
  pipeline.py     # bundle assembly -> signalBundleHash -> model -> artifactHash
  solver.py       # pinned HiGHS wrapper, status map, quote_award_v1 model, elastic diagnostics
  ledger.py       # append-only hash-chained JSONL, idempotency, human release gate
  cli.py          # `ccp run`, `ccp verify-ledger`  (daemon = same entrypoint behind a queue, Phase 4)
  connectors/     # (future) read-only OPERA / Materials Control / SAP adapters -> raw records
  learn/          # (future) versioned ML producers -> frozen signal records
profiles/hv_procurement_v1.json   # first profile: HV quote award
tests/                            # unit, property/permutation, boundary, infeasible, smoke
```
The core (canonical, gates, pipeline, ledger) is **domain-neutral**: it knows record types, fields, keys and types only through the profile. HV-specific logic lives in one model function (`quote_award_v1`) that is selected by `profile.model`.

## 3. Data flow

```
sources (HV RFQ/quotes/receipts, hotel ERP/PMS read-only, ML layer outputs)
  -> ingest (raw JSON records, floats parsed as floats so they can be rejected)
  -> Gate 1 structural: object? known record_type? strict field set? required present, not null, not blank
  -> Gate 2 types/bounds: decimal strings (no binary floats, no bools), ints, enums, RFC 3339 UTC, min/max, money scale
  -> Gate 3 set-level: stale watermark, conflicting duplicates (all copies out), exact duplicates (one kept)
  -> quarantine records (evidence, reason code, gate, field) | admitted records
  -> parity assert: admitted + quarantined == input (else hard stop)
  -> canonicalisation: sort admitted by content hash, decimals as canonical strings, JCS
  -> signalBundleHash = SHA-256(JCS(bundle))
  -> pre-solve blockers (missing budget, no quotes, no demand) -> BLOCKED
  -> solver wrapper (pinned version, threads=1, parallel=off, seed=0, mip_rel_gap=0, time limit,
     integer money, stage-2 lexicographic tie-break, exact post-check) -> status map
  -> artifact (status, allocation, objective, diagnostics, solver meta)
  -> artifactHash = SHA-256(JCS(artifact))
  -> ledger: BUNDLE_SEALED, RUN_COMPLETED, [BLOCKER_RAISED], [EXTRACTION_RELEASED by named human]
```

## 4. Schemas

### 4.1 Profile (abridged; the full file is `poc/profiles/hv_procurement_v1.json`)
```json
{"profile_id":"hv.procurement.quote_award","profileVersion":"1.0.0","solverSemVer":"0.1.0",
 "model":"quote_award_v1","pinned_solver":{"name":"highs","version":"1.16.0"},
 "solver_options":{"threads":1,"random_seed":0,"parallel":"off","presolve":"on","mip_rel_gap":"0","time_limit":"30"},
 "money_scale":2,"elastic_weights":{"demand":1000000,"supplier_capacity":1000,"budget":1},
 "watermark":"2026-11-01T00:00:00Z",
 "record_types":{"quote":{"key":["quote_id"],"fields":{"unit_price_egp":{"type":"decimal","scale":2,"min":"0.01"}, "...":"..."}}}}
```
Field types: `string`, `int`, `decimal` (canonical string `^-?(0|[1-9]\d*)(\.\d+)?$`, optional `scale`), `enum`, `datetime` (`YYYY-MM-DDTHH:MM:SSZ`). `required` defaults to true. Optional absent fields stay absent and are never defaulted. Floats inside the profile itself are also encoded as strings, because the canonicaliser rejects floats. The PoC caught exactly this on its first run (12 tests failed until it was fixed).

### 4.2 HV profile record types (v1)
| record_type | key | fields |
|---|---|---|
| demand | line_id | property_id, category, qty_required int≥1, observed_at |
| quote | quote_id | rfq_id, line_id, supplier_ref, unit_price_egp decimal(2)≥0.01, qty_available int≥0, payment_terms enum{N45,N60}, observed_at, note? |
| budget | (property_id, category) | cap_egp decimal(2)≥0, observed_at |
| supplier_capacity | supplier_ref | max_units int≥0, observed_at |

Planned for v1.1+: `inventory_period` (multi-period balance: opening + receipts − consumption = closing ≥ par_min), `par_level`, `approved_brand`, `sku_map`, `occupancy_forecast`, `price_forecast`, `supplier_score` (see §10–§12). **Multi-period inventory is not in the PoC.**

### 4.3 Quarantine record
```json
{"quarantine_id":"sha256(JCS{gate,reason_code,field,record_hash})","occurrence":0,
 "gate":1,"reason_code":"G1_NULL_REQUIRED","field":"unit_price_egp","detail":"null",
 "record_hash":"sha256(JCS(raw))","raw":{"...original record, floats as {\"$float\":\"99.5\"}..."}}
```

### 4.4 Signal bundle and artifact
```json
bundle   = {"schema":"ccp.signal_bundle/1","profile_id","profileVersion","solverSemVer","profile_hash",
            "counts":{"input","admitted","quarantined"},"admitted":[...sorted...],"quarantine_refs":[[id,occ],...]}
artifact = {"schema":"ccp.artifact/1","ccp_version","signalBundleHash","profileVersion","solverSemVer",
            "status","solver":{"name","version","options"},"allocation":[{quote_id,line_id,supplier_ref,qty,
            unit_price_egp,payment_terms,line_total_egp}],"objective_egp","diagnostics":{...}}
```
Wall-clock timestamps and runtimes are **excluded** from both hashes. They live only in ledger events.

### 4.5 Ledger event
```json
{"seq":0,"prev_hash":"000…0 | previous event_hash","event_type":"BUNDLE_SEALED|RUN_COMPLETED|BLOCKER_RAISED|EXTRACTION_RELEASED|...",
 "idempotency_key":"bundle:<sbh>|artifact:<ah>|blocker:<ah>|release:<ah>","actor":"system|human:<name>",
 "recorded_at":"RFC3339Z","payload":{...},"event_hash":"sha256(JCS(event minus event_hash))"}
```

## 5. Interfaces (Python)
```python
run_gates(raw_records: list, profile: dict) -> tuple[list[dict], list[dict]]   # admitted, quarantined (parity asserted)
build_bundle(raw_records, profile) -> (bundle, quarantined, signalBundleHash)
run(raw_records, profile) -> {"bundle","quarantine","signalBundleHash","artifact","artifactHash"}
solve_quote_award(admitted, profile) -> result dict (status, allocation, objective_egp, diagnostics, solver)
Ledger(path, clock).append(event_type, idempotency_key, payload, actor) -> (event, created: bool)
Ledger.verify() -> True | raises LedgerError
record_run(ledger, run_output); release_extraction(ledger, artifactHash, approver)
```
CLI: `python -m hvccp.cli run --profile P --input X.jsonl --ledger L.jsonl --out A.json` (exit 0 = OPTIMAL, 2 = any other status), and `python -m hvccp.cli verify-ledger --ledger L.jsonl`.

## 6. Reason-code catalog

| Gate | Code | Meaning |
|---|---|---|
| 1 | G1_NOT_OBJECT | record is not a JSON object |
| 1 | G1_UNKNOWN_RECORD_TYPE | record_type missing or not in the profile |
| 1 | G1_MISSING_REQUIRED | required field absent |
| 1 | G1_NULL_REQUIRED | required field null (**never coerced to 0**) |
| 1 | G1_EMPTY_REQUIRED | required string blank |
| 1 | G1_UNEXPECTED_FIELD | field not declared (strict schema) |
| 2 | G2_FLOAT_NOT_ALLOWED | binary float where decimal string or int is required |
| 2 | G2_BOOL_NOT_NUMBER | boolean in a numeric field |
| 2 | G2_BAD_DECIMAL / G2_BAD_INT / G2_BAD_STRING / G2_BAD_ENUM / G2_BAD_DATETIME | type errors |
| 2 | G2_BELOW_MIN / G2_ABOVE_MAX | outside profile bounds |
| 2 | G2_TOO_MANY_DECIMALS | exceeds money scale (e.g. 1.005 EGP) |
| 3 | G3_STALE_WATERMARK | observed_at < profile watermark |
| 3 | G3_CONFLICTING_DUPLICATE | same natural key, different content: **all** copies quarantined |
| 3 | G3_EXACT_DUPLICATE | identical to an admitted record |
| pre-solve | BLK_MISSING_BUDGET / BLK_NO_QUOTES / BLK_NO_DEMAND | blocker, status BLOCKED, no math run |
| post-solve | POSTCHECK_FAILED | exact integer re-check found a violated hard constraint |
| connectors (planned) | G1_UNMAPPED_SKU, G2_UNIT_MISMATCH, G3_SOURCE_WATERMARK_REGRESSION | see §12 |

Codes are append-only: a retired code is never reused with a new meaning.

## 7. Determinism rules (and the honest limit)
1. **Input order:** gates 1 and 2 are per-record; gate 3 groups by natural key and picks survivors by raw-record hash; admitted records are sorted by content hash and quarantine by `(quarantine_id, record_hash)`. Shuffling records or object keys changes nothing.
2. **Numbers:** decimal strings canonicalised (`"80"`, `"80.00"` and `80` → `"80"`). Floats are banned from hashed payloads. Integers must be within ±(2^53−1).
3. **JSON:** RFC 8785 subset: keys sorted by UTF-16 code units, no whitespace, ES6 string escaping. The RFC §3.2.3 key-ordering vector is a test.
4. **Solver:** pinned version (the wrapper refuses a mismatch), `threads=1`, `parallel=off`, `random_seed=0`, `mip_rel_gap=0`, and the model is built from sorted records. Money is in integer piastres, so the costs and caps are exact integers. Stage 2 picks a unique cost-optimal award by minimising canonical rank. An exact integer post-check of every row, plus an objective equality check, fails closed.
5. **Limits:** only OPTIMAL is accepted. A time-limited incumbent depends on machine speed, so it maps to LIMIT_REACHED, which produces no decision. A future option is a `max_deterministic_time`-style work limit.
6. **Honest limit:** a multi-threaded MILP can legitimately return *different equally optimal* solutions from run to run, and even single-threaded runs can differ **across CPU architectures or solver versions** (FMA/SIMD paths). Our guarantees are therefore scoped to *same canonical inputs + same profileVersion + same solverSemVer + same pinned solver build + same architecture*. Cross-architecture equality (macOS arm64 vs Linux x86_64) is expected for this integer model but is **not yet verified**. Stage-2 rank weights reduce ties but don't mathematically eliminate them (two awards can share a rank sum); a strict lexicographic multi-stage solve is the v1.1 fix if a Validator ever finds one.

## 8. Build steps: acceptance, Verifier checks, Validator tests

| Step | Build | Acceptance criteria | Verifier checks | Validator tests | PoC |
|---|---|---|---|---|---|
| B1 | Reason catalog + profile loader | every emitted code is in the catalog for its gate | grep for string-literal codes outside the catalog; gate/code assertion present | unknown-type and bad-field fixtures | done |
| B2 | Canonicaliser + hash | JCS key order, floats rejected, unsafe ints rejected | no `json.dumps(sort_keys=True)` hashing anywhere else; one hash function | RFC 8785 key vector; float/NaN/2^60 rejected | done |
| B3 | Gate 1 | null/missing/blank never admitted | no `or 0`, `get(x, 0)`, `fillna(0)`, `default=0` in gate code | null price → G1_NULL_REQUIRED; missing qty; blank category | done |
| B4 | Gate 2 | type/bounds/scale enforced | bool-is-int trap handled; floats rejected before Decimal | float 99.5, `True`, `"1.005"`, `"N90"` | done |
| B5 | Gate 3 + parity | conflicts quarantine all copies; parity assert hard-stops | parity check cannot be disabled; survivor choice is order-free | 20-record dirty fixture: 8 admitted + 12 quarantined, exact code counts; 200 permutations | done |
| B6 | Bundle + signalBundleHash | identical under permutation; any content change changes the hash | profile hash included; no timestamps in bundle | 200 shuffles (records + keys), decimal-form equivalence, mutation test | done |
| B7 | Solver wrapper + model | pinned, single-thread, full status map, exact post-check, INFEASIBLE never yields allocation | `STATUS_MAP` covers every enum member; no allocation on non-OPTIMAL | OPTIMAL exact award; INFEASIBLE with elastic diagnostics; BLOCKED on missing budget; tie-break determinism; pin mismatch raises | done |
| B8 | artifactHash + ledger | hash chain verifies; replay is a no-op; tamper detected; release only by named human for OPTIMAL | no update/delete API; fsync on append; idempotency conflict raises | tamper a payload → verify fails and append refuses; replay → no new events; release of INFEASIBLE refused | done |
| B9 | Ledger anchoring | tail truncation detectable | head hash anchored externally (Postgres row, signed checkpoint, or funder-visible digest) | truncate the last N lines → detected | **open** (PoC verified that truncation is *not* detected) |
| B10 | Concurrency + daemon | single writer, file lock or DB sequence | lock covers read+append | parallel appenders test | open |
| B11 | Multi-period inventory + par levels | balance rows exact | — | infeasible par fixture | open |
| B12 | Connectors (read-only) | §12 | — | — | open |

## 9. Human gates and co-pilots
Humans test, approve constraint changes (new profileVersion), resolve blockers (BLOCKED/INFEASIBLE events), and release extractions (`EXTRACTION_RELEASED` requires a named human; `system` and `agent:*` are refused). Co-pilots (diagnostic or benchmark agents) get read-only ledger copies and frozen fixtures. They can propose a candidate profile but cannot append to the production ledger or change a profile in place.

---

## 10. Moat and data capture

The solver is commodity; **the signals and the decision record are the moat.** Capture these from day one, keyed by `(sku_canonical, property_id, supplier_ref, period)` and hashed into bundles:

| Signal | Source | Why it compounds |
|---|---|---|
| Historical price per SKU / property / season / supplier | HV quotes, awarded POs, receipts; ERP purchase history (§12) | should-cost baseline; seasonality (Ramadan, Eid, summer Red Sea peak, winter Upper Egypt) |
| Quote-vs-invoice drift | quote → PO → receipt → invoice match in HV | exposes suppliers who quote low and invoice high; becomes a cost penalty |
| On-time rate and fill rate per supplier | delivery confirmation code + receipt quantities | reliability scores (§11) |
| Budgets, par levels, approved brands, brand-substitution rules | hotel finance and F&B / housekeeping setup, ERP | hard constraints: the solver encodes real policy, which makes it sticky |
| Occupancy-driven demand | PMS occupancy/forecast (§12) × consumption per occupied room | demand forecasts drive timing and consolidation |
| Payment terms realised (N45/N60) and early-payment uptake | HV + funder events | cost of capital is part of total landed cost |
| Quarantine statistics per source | gates | data-quality scorecard per hotel and supplier; also a sales tool |

**Pre-spend savings (computed before money moves, recorded in the artifact):**
- `savings_vs_history = Σ qty × (baseline_unit_price − awarded_unit_price)`, where the baseline is the trailing-N-period median price for the same canonical SKU, property cluster and season. Report it with the baseline window and count; if the count is below a threshold, report "insufficient history" rather than a number.
- `savings_vs_should_cost` uses the learning layer's frozen should-cost forecast (§11) as the baseline, with its `modelVersion`.
- `consolidation_savings`: solve once per property vs once jointly across properties or group hotels (shared supplier capacity, volume tiers). The difference in objective is the consolidation value. This needs volume-tier quote records (v1.1).
- `timing_savings`: buy-now vs buy-at-forecast-price across periods in the multi-period model (B11), within par and storage constraints.
- Every savings figure is computed in exact decimals and is **claimed, not realised**, until the receipt and invoice match. Realised savings = claimed − drift.

**Autonomy ladder** (per hotel, per category, versioned in the profile):
1. **L0 Recommend:** the CCP produces an award; a human approves every PO.
2. **L1 Auto-approve routine:** auto-approve when *all* hold: OPTIMAL; value ≤ the per-category limit; existing approved supplier; SKU and brand on the approved list; price within the X% band of the should-cost baseline; no quarantine on the line. Everything else escalates.
3. **L2 Autonomous with gates:** standard runs execute end-to-end. Human gates remain **always** for new suppliers, limit or budget changes, BLOCKED/INFEASIBLE resolution, any money movement or funder release, and write-back to hotel systems.
   Promotion between levels is per category and needs a backtest (§11) plus the owner's explicit approval, recorded as a ledger event.

**Ledger as funder evidence:** each decision chain `BUNDLE_SEALED → RUN_COMPLETED → EXTRACTION_RELEASED → (PO, receipt, delivery code, invoice events)` gives a licensed funder hash-linked proof of four things: what inputs were admitted and what was quarantined, that the award obeyed the budget and caps (exact post-check), who approved it, and that goods were received. Once the head hash is externally anchored (B9), a funder can re-verify `artifactHash` from the evidence pack without access to HV systems. HV stays the evidence provider, not the lender.

## 11. Learning layer (separate from the solver)

The solver stays **deterministic and non-learning**. A separate, versioned ML layer produces *inputs* to it:

| Model | Output record (new record types) | How the solver uses it |
|---|---|---|
| Should-cost / price forecast per SKU × property × season | `price_forecast{sku, property_cluster, period, p50_egp, p90_egp}` | baseline for savings; optional price-band constraint for L1 auto-approve |
| Supplier reliability (on-time, fill rate, invoice drift) | `supplier_score{supplier_ref, category, on_time, fill_rate, drift_pct}` (decimal strings) | effective cost = price × (1 + drift_pct) + risk penalty; or a hard constraint such as "fill_rate ≥ 0.9 for critical categories" |
| Demand forecast from occupancy × consumption | `demand_forecast{property, sku, period, qty_p50, qty_p90}` | generates demand records (human-approved at L0/L1) |
| Anomaly detection ("Virtual Ghost") | `anomaly_flag{entity, rule_or_model, score, reason}` | flagged records quarantined or routed to a blocker; never silently dropped |

**Interface contract:**
- Model outputs are **frozen** records that pass through the same three gates and carry `modelVersion`, the training-data snapshot hash and the feature-set version.
- `signalBundleHash` covers `{profileVersion, solverSemVer, modelVersion[s], admitted records incl. forecasts}`, so a decision can be replayed bit-for-bit without re-running the ML.
- **Feedback:** ledger outcomes (award, receipt quantity and date, invoice amount) are the labels for retraining. Training reads ledger exports, never live mutable tables.
- **Promotion:** a retrained model is a candidate. The Verifier checks lineage (data snapshot hash, no leakage of future data, schema). The Validator runs a walk-forward backtest on frozen history against the incumbent: forecast error (MAPE/pinball), realised-savings delta, and **zero feasibility regressions** (no previously OPTIMAL bundle turns INFEASIBLE or BLOCKED). Promotion needs VERIFIED + PASS, then a human approval event; the old model stays replayable.
- **Cold start (little data):** (1) seed baselines from read-only hotel ERP purchase history (§12). (2) Use simple transparent baselines first: median of the last N quotes, category-level seasonal indices, supplier scores with Bayesian priors (e.g. Beta(8,2) on-time shrunk toward the category mean until about 20 deliveries). (3) Pool across properties by cluster (city, star rating, room count). (4) Below the minimum evidence, output "insufficient history" and keep the hotel at L0. (5) Every RFQ is designed to generate three comparable quotes, which builds the market dataset fast.

## 12. Hotel system connectors (cold-start data source)

**Primary cold-start source: read-only integrations.** These are *to be confirmed per hotel and per licence*; API availability, scopes and costs are assumptions until tested with a hotel's IT.

| System | Data (read-only) | Assumed access path (verify) |
|---|---|---|
| Oracle OPERA PMS via OHIP (Oracle Hospitality Integration Platform) | occupancy actuals and forecast, room nights, events/groups | OHIP REST APIs with the hotel's OHIP app registration |
| Oracle Hospitality Materials Control | purchase orders, receipts, stock counts, par levels, article and supplier master, cost centres | export/interface files or DB views provided by the hotel; API varies by version |
| SAP S/4HANA | POs, goods receipts, material master, vendor master, invoice (MIRO) data | OData APIs (e.g. purchase order and goods-receipt services) under the hotel's authorisation |
| SAP Business One | POs, goods receipt PO, items, business partners, stock | Service Layer (REST) |

Rules:
- Every connector emits **raw records** tagged `source_system`, `source_instance`, `source_record_id` and `source_watermark` (the system's change timestamp or sequence). These records pass through the **same three gates**.
- **Normalisation before gate 2:** a `sku_map` profile maps each hotel's article code and unit (case of 12, kg, litre, pack) to a canonical SKU and base unit. Unmapped SKUs are quarantined (`G1_UNMAPPED_SKU`), and incompatible units go to `G2_UNIT_MISMATCH`. **Blank quantities or prices never become 0.**
- **Watermarks:** each source keeps a high-water mark; records older than it, or a watermark that moves backwards, are quarantined (`G3_SOURCE_WATERMARK_REGRESSION`). Connector runs are ledger events with the source watermark range.
- **Write-back** (creating POs or approvals in OPERA/MC/SAP) is a **separate, later, human-gated phase**, never in the read-only connectors.
- **ERP data is one-sided:** it shows only *this hotel's* purchases, prices and suppliers. **Cross-hotel market benchmarks and supplier performance come from HV's own RFQ, quote, receipt and delivery-code data.** That cross-sided dataset is the moat; ERP data only seeds the per-hotel baseline. Hotel data stays tenant-isolated, and any cross-hotel benchmark is aggregated and anonymised, consistent with HV's anonymous catalog and the supplier disclosure gate.

## 13. As built (v2, 22 Nov 2026)
The standalone engine in `engine/` (`1.0.0-rc1`) implements and extends this design. See `engine/README.md`,
`engine/INTEGRATION.md` and `RELEASE-READINESS.md` for real test and benchmark numbers. Key v2 additions on top of
sections 1-12:
- Joint procurement + finance MILP (`plan_v2`). Routes: TERMS (credit price on N45/N60), FUNDED (hotel pays credit on
  terms; supplier is paid cash by the funder at settlement + 2 days, subject to HV dual-price and factoring gates), CASH.
  The objective is hotel PV cost + reliability penalty + consolidated zone delivery fees, with all-units pooled volume tiers.
- Network decomposition: Lagrangian per-hotel subproblems, a zone-aggregated master problem giving a valid lower bound,
  primal recovery (zone construction, Gauss-Seidel sweeps, node-limited zone and network MILP fallbacks), benchmarked
  against the monolithic model.
- Robust/expected scenario model with spot recourse, and elastic lexicographic infeasibility diagnostics
  (relaxation order is a profile setting).
- An independent certificate checker that runs on every solve; nothing is released without PASS.
- Signed ledger head checkpoints (Ed25519) plus fcntl locking. This fixes VERIFICATION-REPORT D3-F1 (High) and
  D3-F2 (Medium).
- Anonymous quarantine in hotel views (D3-F5), executor connectors and AR/EN cleaning, an AI validator that can only
  quarantine, a learning layer with backtest-gated promotion, a Virtual Ghost adapter, an autonomy ladder, tiers 1-4,
  an outbox, evidence packs, the API, CLI and TS client.

## 14. Planned stage: Lean 4 formal verification (post-stabilisation, NOT built)

**Why.** Tests and stress runs show the engine behaves correctly on the cases we tried. A Lean 4 proof shows that certain
properties hold for **every** input. The plan is not to run the MILP solver inside Lean: Lean is a proof assistant, not a
solver. Lean proves that the small, pure **checking** code is correct. Every solver answer then passes through a checker
that is proven correct.

**Scope: what will be proven** (each target is a pure function in the engine, kept small and free of I/O, floats and
solver imports so it can be mirrored 1:1 in Lean):

| # | property | engine code mirrored | statement (informal) |
|---|---|---|---|
| L1 | certificate checker soundness | `hvccp/validator/certify.py::certify` | if `certify(...)` returns PASS, the allocation satisfies every constraint family of the formal model (eligibility, inventory/par/storage, budget, supplier capacity, offer max, MOQ, split, MOV, pooled tiers, facility, cash budget, drop consistency), the recomputed objective equals the claimed objective, and `bound ≤ objective` |
| L2 | quarantine law | `hvccp/gates.py::gate1/_coerce/gate2` | a null or missing required value is never admitted, and is never coerced to 0 (or to any value) |
| L3 | admitted + quarantined parity | `hvccp/gates.py::run_gates` (+ `executor/cleaning.py::clean`) | `|admitted| + |quarantined| = |input|`, and every input record ends in exactly one of the two |
| L4 | ledger tamper detection | `hvccp/ledger.py::verify_events`, `hvccp/anchor.py::check_against_anchor` | assuming SHA-256 is collision-resistant (an axiom) and signatures are unforgeable: any modification, reordering, deletion or tail truncation of anchored events makes verification fail |
| L5 | fee and payment-split math | `hvccp/finance.py::resolve_dual_price, pv_piastres, apply_bps, fee_breakdown` | integer-piastre identities: funder outlay = cash price; hotel pays the credit price at N45/N60; spread = credit − cash ≥ 0; buffer bps = ⌊(credit−cash)·10⁴/credit⌋, and factoring is allowed only if buffer ≥ 800 bps; early vendor payment (cash at settlement + 2 days) vs N45/N60 PV ordering; rounding error ≤ 1 piastre; fees are never marked chargeable |

**What it will not prove.** That HiGHS found the true optimum. Optimality claims rest on the dual bound HiGHS reports.
L1 proves that the gap check against that bound is computed correctly, not that the bound is valid. A follow-up option is
to export LP dual certificates and verify them in Lean too.

**Design rules that apply now** (already followed): the checker, gates, ledger verification and finance math are pure
functions with integer or exact-decimal arithmetic. They do not import the model builder. Changes to them must keep them
small and mirrorable. The Lean mirror would live in a separate `lean/` package with a differential test harness that runs
the Python and Lean checkers on the same corpus (stress scenarios plus known-answer cases).

**Entry criteria:** pilot stabilised (interfaces frozen for one release), owner approval. **Estimated effort:** L2/L3/L5
are small; L4 needs a hash axiom; L1 is the largest (one lemma per constraint family).
