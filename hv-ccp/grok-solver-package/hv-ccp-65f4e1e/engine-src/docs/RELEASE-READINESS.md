# HV Cost Control Plane: release readiness (`1.0.0-rc1`)

Date: 22 Nov 2026, 18:05 Cairo time; updated 18:25 Cairo time after the Phase-B audit (§2b); updated 18:40 Cairo time after the audit-history-integrity pass (§2c); **updated 18:58 Cairo time after closing the reviewer's Phase-B3 Low findings V1-V3 (§2d)**. Code: `/workspace/hv-ccp/engine` (local git `engine/.git`; nothing pushed anywhere).
Verdict: **suitable only for further lab / integration testing (lab → replay → shadow).** It is **NOT ready for
funders, production or autonomous use**. The ledger protections described in §2c are lab simulations against a
stated threat model, not production security. Every
number below comes from a real run on the build box (8 vCPU, Python 3.13.5, HiGHS 1.16.0 pinned). Runs marked
**reused** were produced earlier today and not re-run in the closing stage.

## 1. What is built
- **Executor agents:** mock connectors for OPERA/OHIP, Materials Control, SAP S/4HANA, SAP B1 and HV quotes. AI-assisted
  cleaning: Arabic/English matching, units/cases/dozens, categorisation, cross-source duplicates, suggested-but-quarantined values.
- **Validator:** 3 fail-closed gates, an AI validator pass that can only quarantine, an independent post-solve
  certificate on every decision, and plain-language explanations for hotel and funder.
- **Solver core:**
  - (a) award (v1) and joint plan MILP;
  - (b) Lagrangian network decomposition, benchmarked against monolithic;
  - (c) joint procurement + finance routes TERMS / FUNDED / CASH with HV dual-price rules;
  - (d) expected/robust scenarios;
  - (e) certificate checked by separate code;
  - (f) elastic infeasibility diagnostics in the profile's relaxation order.
- **Learning layer:** should-cost, reliability (Beta prior), demand ratio, anomalies, warm starts, cold-start fallback,
  walk-forward backtest and a promotion gate (named human).
- **Ledger:** hash chain, fcntl lock and Ed25519-signed head checkpoints, with the signed head in every evidence pack.
  Quarantine is anonymous in hotel views.
- **Virtual Ghost shadow adapter**, scoreboard, per-category autonomy ladder L0/L1/L2, tiers 1-4 as config, mock outbox,
  Tier-4 evidence pack plus verifier.
- **Interfaces:** FastAPI `/v1` (13 endpoints, `openapi.json`), CLI, TypeScript client and hash/evidence verifier,
  Dockerfile (not built), README, INTEGRATION.md, DATA-CONTRACTS.md, and `make verify` (= `scripts/verify.sh`).

## 2. Verification results (real)
**`make verify` gates:** captured in `engine/var/verify-output.txt`. I ran it via `scripts/verify.sh` because `make` is
not installed on the box (the Makefile target calls the same script). **Latest run (after the V1-V3 fixes, code commit
`cb91f18`): 18:53:23-18:54:26 Cairo time, exit 0, "ALL GATES PASSED"**: pytest **100 passed, 2 skipped** (46.9 s); TS 16/16;
stress 2,000 → 971 OPTIMAL / 231 INFEASIBLE / 798 BLOCKED, 0 invariant violations (11.2 s); regression 5 cases, 0
regressions; OpenAPI fresh. Then at 18:54 Cairo time: **stress 5,000 → 2,385 OPTIMAL / 605 INFEASIBLE / 2,010 BLOCKED, 0
invariant violations (21.4 s)**, the same counts as every earlier run. No test was weakened. Three existing tests that
*simulate an attacker editing files* now write lines in the canonical form, as a real attacker would; otherwise the new
strict reader would reject them before the rewrite check they exist to exercise. Their assertions are unchanged. Previous
run (audit-integrity pass, `25ecaee`): 96 passed; stress 5,000 the same counts (22.4 s). Existing ledger tests
keep their attacks and now verify through the trust anchor. The Phase-B run (commit `2c86b9a`, 88 passed) and the pre-audit run follow: The earlier pre-audit run (18:01:39-18:02:30, commit
`6e45c2e`) is kept below for reference:

| gate | result |
|---|---|
| pytest | **75 passed, 2 skipped** (36 s). Includes the 26 PoC v1 tests, re-run unchanged |
| TS ↔ Python | **16/16** checks: 9 canonical-hash vectors (Arabic, emoji, escapes, UTF-16 key order, big ints, real bundle) byte-identical; artifact hash; pack VERIFIED; tamper, truncation and wrong key all REJECTED |
| stress (2,000) | 971 OPTIMAL, 231 INFEASIBLE, 798 BLOCKED, **0 invariant violations** (10.1 s) |
| regression gate | 5 fixed decisions, **0 regressions** (status, objective, bundle hash, artifact hash) |
| OpenAPI freshness | `openapi.json` matches the code |

**Known-answer tests:** the MILP optimum equals an exhaustive brute-force optimum that uses only the certifier as
oracle. Result: **7/7 pass.** Six have non-trivial optima (EGP 54.90, 89.68, 32.60, 41.12, 104.45, 161.98) and one has
optimum 0 (nothing to buy). Two cases were skipped because 8 eligible lines are too many to enumerate.

**Stress (reused):**
- 5,000 small scenarios across 18 fault types (nulls, floats, missing fields, bad enums, conflicting duplicates,
  suppliers down, approvals revoked, budget cuts, demand spikes, missing offers, garbage strings, combinations):
  2,385 OPTIMAL, 605 INFEASIBLE, 2,010 BLOCKED, **0 violations** (23.7 s).
- 500 medium scenarios (6 SKUs × 4 periods): 330 OPTIMAL, 74 INFEASIBLE, 96 BLOCKED, **0 violations** (66.2 s; `bench/results/stress_medium.json`).
- Invariants checked: no crash, count parity, certified ⇒ certificate PASS with matching objective, hotel-view
  anonymity, shuffle determinism on every 10th scenario, no float ever admitted.

**Determinism:**
- Permutation: 3 shuffles give identical artifact hashes.
- Two separate processes give byte-identical artifact hashes.
- A warm start gives the same objective.
- The regression baseline reproduces the same hashes across runs.

**Single-hotel exact (reused):** seed 1: OPTIMAL, EGP 34,155.63, certificate PASS. Seed 3: OPTIMAL, EGP 34,420.24,
2 FUNDED lines.

**Scaling** (6 SKUs, 4 periods, 10 hotels per zone, seed 8, `bench/results/scale.jsonl`; reused from 17:32-18:01 Cairo time):

| hotels | decomposition (7 workers, full engine incl. certificate) | monolithic MILP (1 thread, rel. gap 0.5%, time-limited) |
|---|---|---|
| 10 | FEASIBLE_CERTIFIED, EGP 260,032.02, bound gap 1.19%, cert PASS, **6.2 s** | OPTIMAL (within 0.5%) EGP 259,693.45, 4.1 s. Decomposition **0.13% more expensive** |
| 100 | GAP_EXCEEDS_TOLERANCE, EGP 2,867,322.95, own bound gap 4.22%, cert PASS, **157 s** | LIMIT_REACHED after 720.8 s: incumbent EGP 3,734,226.06, bound EGP 2,797,939.07. Decomposition **23.2% cheaper** than the monolithic incumbent; true gap ≤ **2.42%** against the best known bound |
| 500 | FEASIBLE_CERTIFIED, EGP 14,056,793.33, bound gap 1.33%, cert PASS, **829 s** | **not run.** Stopped to fit the session limit; the 100-hotel run already hit its limit |

**Learning (synthetic data):**
- Should-cost walk-forward MAPE **4.38%** over 24 forecasts.
- A deliberately worse candidate is refused.
- Promotion needs zero feasibility regressions and a named human.

**Live API:** the TS client against a running uvicorn server gave health VERIFIED → decision OPTIMAL → local artifact
hash matches → release → evidence pack VERIFIED → server hash matches TS.

## 2b. Independent verifier audit (Phase-B, commit `6e45c2e`) and fixes

The independent verifier's report (`/workspace/hv-ccp-verify/results/PHASE-B-REPORT.md`) found the defects below. All of
them are fixed in code commits `4ee15b7` (D1) and `2c86b9a` (D2-D5). Each has a regression test, and the verifier's own repros were re-run against the
fixed engine (from a /tmp copy; the verifier's directory was not modified).

| # | severity | finding | fix | regression test | repro after fix |
|---|---|---|---|---|---|
| D1 | High | rolling back the ledger **and** its co-located checkpoint log together passed `verify()`; `verify()` with no anchor passed a truncated log | anchor is now **external and pluggable**: `AnchorBackend` interface; reference `FileAnchorBackend` (must live outside the ledger dir, else `ANCHOR_NOT_EXTERNAL`) with a **monotonic counter** (publishing a lower count → `ANCHOR_COUNTER_REGRESSION`); interface-only `HvDbRowAnchorBackend` and `TimestampAuthorityAnchorBackend` (raise NotImplementedError until the owner picks one). `Ledger.verify()` **fails closed**: `ANCHOR_REQUIRED` with no anchor; `ANCHOR_MISSING`, `ANCHOR_ROLLBACK`, `LEDGER_ROLLBACK`, `LEDGER_TRUNCATED/REWRITTEN`, `LEDGER_UNANCHORED_TAIL`. Chain-only check is the explicit `verify_chain()`. `append()` checks the anchor before writing. API default anchor dir is the sibling `<data_dir>.anchor` (`HVCCP_ANCHOR_DIR` overrides) | `tests/test_ledger_anchor.py::test_d1_*` (5 tests) | covered by the tests (the verifier's ledger driver targets the old constructor) |
| D2 | High | hotel view leaked supplier identity through quarantined raw records (brand "ACME_TEXTILES_CAIRO", `x_contact` email) | hotel view is now a strict **allow-list** at every level. Quarantine entries carry only `quarantine_id, occurrence, gate, reason_code, reason, record_type, field`, with `field` only if it is a known non-identity profile field; no raw, no detail. A fail-closed guard also rejects any non-listed key and any supplier reference found anywhere in the JSON | `tests/test_phaseb.py::test_d2_*` | `anon.py`: leaks=[] for tenant and per-hotel views, exact and network |
| D3 | Medium | `hotel_view(hotel_id="P1")` showed P2 in the explanation and the network objective | per-hotel view builds its explanation from that hotel's lines only, shows `hotel_total_egp` instead of the network objective/savings, and lists only that hotel's quarantine (others as `other_quarantined_count`) | `test_d3_*` | `anon.py`: P2 visible = False |
| D4 | Medium | int > 2^53 crashed `build_bundle` | gate 2 quarantines ints and minor-unit amounts beyond ±(2^53−1) as `G2_INT_OUT_OF_SAFE_RANGE` (count parity kept); quarantine evidence stores such ints as `{"$int": "..."}` so hashing never crashes | `test_d4_*` | `a29.py`: `G2_INT_OUT_OF_SAFE_RANGE`, bundle ok |
| D5 | Low | Feb 30 accepted; `"12"` accepted as int; qty-0-only quotes → bare `MODEL_EMPTY`; unscored supplier penalty 0; duplicate JSON keys last-wins; one bad line rejected the whole file | real calendar check (`G2_BAD_DATETIME`); strings never coerced (`G2_BAD_INT`); `MODEL_EMPTY` now runs elastic diagnostics → `INFEASIBLE` with `diagnosis: NO_USABLE_OFFER_CAPACITY` and a named-approver blocker; `cold_start_penalty_bps` = **300 (PLACEHOLDER)** in solver and certifier; strict JSON loader: duplicate key → `G1_DUPLICATE_KEY`, invalid line → `G1_MALFORMED_JSON`, **only that line** quarantined; API returns 400 on duplicate keys | `test_d5_*` (5 tests incl. API) | `a29.py`: Feb 30 → `G2_BAD_DATETIME`, `"12"` → `G2_BAD_INT` |

**Profile bumped to `hv_plan_v2` 2.1.0** (new `cold_start_penalty_bps`). Because the profile is hashed into every
artifact, the 5 regression-baseline hashes changed; **statuses and objectives are identical for all 5 cases**
(e.g. single_seed1 3,415,563 p, network_4h 1,799,824 p), and the baseline was re-pinned. KAT 7/7 still pass.
Not re-run after the fixes (**reused** numbers): 5,000/500 stress, scale 10/100/500, should-cost backtest.

## 2c. Audit-history integrity pass (reviewer N1, N3): what is protected in the lab, what is not

**Change.** Signing and trust are now separate. The private Ed25519 key only *signs* (writer role). Verification takes
its identity **only** from an explicitly configured `TrustAnchor` (`HVCCP_TRUST_ANCHOR` / `--trust-anchor`): ledger id,
pinned public-key fingerprints and the hash of the genesis checkpoint. It never learns or replaces that identity from the
log, the checkpoints or any key file it checks. Verification re-checks the **whole** checkpoint chain: every signature
with a pinned key, the genesis hash, `prev_checkpoint_hash` links, non-decreasing counts, each checkpoint's head against
the log, and the counter. It fails closed with `TRUST_ANCHOR_MISSING/_INVALID/_MISMATCH/_NOT_INDEPENDENT`,
`UNAUTHORIZED_KEY_REPLACEMENT`, `UNAUTHORIZED_SIGNING_KEY`, `GENESIS_MISMATCH`, `ANCHOR_MISSING`,
`CHECKPOINT_CHAIN_BROKEN`, `LEDGER_REWRITTEN`, `LEDGER_ROLLBACK`, `ANCHOR_ROLLBACK`, `LEDGER_UNANCHORED_TAIL`,
`FRESHNESS_*`. First-time initialisation is a separate explicit step (`hvccp init-ledger` / `initialize_ledger`). It
refuses if any history, checkpoint, counter or trust file exists, and nothing generates keys or initialises implicitly
(the API `State` used to auto-generate a key; it no longer does). An empty or missing checkpoint store is reported as
`ANCHOR_MISSING`, **never as a fresh install**. N3 is closed: every inside/outside check resolves symlinks (`realpath`).
Commits: `4ba1357` (code), `25ecaee` (tests + docs).

**Lab threat model (an assumption, not a guarantee).** The simulated attacker can write the ledger dir, the
checkpoint/counter dir and the signing-key dir. The trust anchor is a **labelled test fixture**
(`owner-trust/trust_anchor.json`, label "LAB TEST FIXTURE … NOT real external pinning") that stands in for an
owner-controlled external trust anchor and is *assumed* to be outside the attacker's writable state, together with the
verifier code and its configuration. On this box nothing enforces that; it is a directory layout. **This is not real
external pinning, and it gives no protection against an attacker who can also change the verifier, its configuration or
the trust file.**

| attack (tests/test_audit_integrity.py) | result in the lab |
|---|---|
| 1. delete the checkpoints, substitute a new key and forged history (N1) | **detected.** Deleting the checkpoints alone gives `ANCHOR_MISSING: history exists …`; re-initialising over the existing history is refused (`INIT_REFUSED_EXISTING_HISTORY`); a new key, genesis, checkpoints and forged log give `UNAUTHORIZED_KEY_REPLACEMENT`; the new key cannot act as a writer (`UNAUTHORIZED_SIGNING_KEY`) |
| 2. replace ALL attacker-writable state (log, checkpoints, counter, keys, even an attacker-written trust file) while the test anchor is unchanged | **detected** (`UNAUTHORIZED_KEY_REPLACEMENT`). Pointing the verifier at the attacker's trust file is refused (`TRUST_ANCHOR_NOT_INDEPENDENT`) |
| 3. restore an OLDER valid log + matching checkpoints + counter under the original key | **NOT detectable from local evidence.** Everything is validly signed and chained, so `verify()` returns VERIFIED with `freshness: NOT_PROVEN` (the test asserts this honestly). Detection needs **independent freshness evidence**: the latest checkpoint count (ideally plus head hash) read from a source the attacker cannot write or rewind. With such evidence (`StaticFreshnessWitness`, a test-held value) it is caught as `FRESHNESS_ROLLBACK`; `--require-freshness` refuses to vouch without it (`FRESHNESS_REQUIRED`). **The lab does not supply real freshness evidence**: the checkpoint counter sits in attacker-writable state, and the witness exists only inside the test |
| 4. missing or incorrect trust configuration | **fails closed**: none or nonexistent → `TRUST_ANCHOR_MISSING`; malformed, duplicate-key, wrong schema, fingerprint mismatch or no keys → `TRUST_ANCHOR_INVALID`; wrong ledger → `TRUST_ANCHOR_MISMATCH`; wrong genesis → `GENESIS_MISMATCH`; another valid owner's anchor → `UNAUTHORIZED_KEY_REPLACEMENT`; trust file inside writable state, directly or via symlink → `TRUST_ANCHOR_NOT_INDEPENDENT`; API `State` and CLI `verify-ledger` refuse to start or exit 1 |
| extra: a middle checkpoint deleted; the log rewritten and re-chained | `CHECKPOINT_CHAIN_BROKEN`; `LEDGER_REWRITTEN` |
| documented LIMIT: the attacker can READ the original private key | not stopped locally. They can replay the deterministic genesis and sign a replacement history; only independent freshness evidence catches a shorter one, and a longer forged one needs a witnessed head hash. Key custody is therefore part of the trust setup |

Mutation check: when key pinning was temporarily disabled (trust whatever key the checkpoint carries, the old N1
behaviour), attacks 1, 2 and 4 failed. The tests bite.

**Still unprotected in the lab:** rollback to an older validly signed state (no real freshness source); theft of the
signing key (it is a dev key on the same box); an attacker who controls the verifier, its config or the trust file;
deletion of everything (detected as missing, but not recoverable); availability.

**External trust setup still required (owner decision; nothing chosen or provisioned):**
1. **Trust anchor custody.** The owner keeps the trust anchor (fingerprints and genesis hash) where the CCP host cannot
   write it, e.g. distributed out-of-band to auditors and funders, or held in owner-controlled config. Key rotation is an
   owner edit to that anchor.
2. **Signing-key custody.** A key store or HSM that the checkpoint writer can use but not export.
3. **Permanent checkpoint host with freshness.** Whether an HV database or an external service, it must provide:
   - **access separation:** the CCP role can append or compare-and-swap only, with no delete, rewrite or rewind, and
     no restore-from-backup by CCP operators;
   - **a monotonic counter enforced by the store:** a count lower than the stored high-water mark is refused;
   - **verifier reads with separate read-only credentials:** that high-water read is the freshness evidence;
   - **retention/immutability:** enforced by the store itself.

   A database the CCP operators can restore, or a timestamp service on its own, **does not** prove freshness; a TSA
   proves existence-at-time, not "latest". `HvDbRowAnchorBackend` and `TimestampAuthorityAnchorBackend` remain
   interfaces only.
4. **Verifier integrity.** Auditors run the verifier and its configuration outside the CCP host's control.

## 2d. Phase-B3 Low findings (reviewer report `PHASE-B3-AUDIT-INTEGRITY.md`, commit `0cf2d8e`) and fixes

Code and tests are in commit `cb91f18`. Each fix has a regression test in `tests/test_audit_integrity.py`.

| # | finding | fix | regression test |
|---|---|---|---|
| V1 | a trust file inside the signing-key dir (attacker-writable in the lab model) was accepted | `check_trust_independent` refuses, with symlinks resolved, a trust file inside: the data dir, the checkpoint dir, **the signing-key dir**, or any dir in **`HVCCP_WRITABLE_DIRS`** (operator-declared attacker-writable dirs). It also refuses one **in a directory holding PEM private-key material**, which catches the reviewer's verification-only case where no signing key is configured. Applied in `TrustAnchor.load`, `AnchorStore`, `initialize_ledger` and the API `State` | `test_v1_*`: key dir (verify-only and writer State), symlink into the key dir, declared writable dir, init refusing to write there, owner fixture still accepted |
| V2 | ledger and checkpoint lines were parsed with plain `json.loads`, so a hidden duplicate key verified | both files are read by `read_canonical_jsonl`. The strict parser rejects duplicate keys and NaN/Infinity, and **each line's bytes must equal the writer's canonical line form** (ledger: `json.dumps(sort_keys=True, ensure_ascii=False)`; checkpoints: `json.dumps(sort_keys=True)`). Blank lines and a non-newline-terminated (torn) last line also fail closed (`LEDGER_/CHECKPOINT_MALFORMED_LINE`, `_NONCANONICAL_LINE`). This is **deliberate**: the format allows exactly one byte form per record, so any reformatting is treated as tampering. A crash mid-write therefore makes the ledger unverifiable until someone repairs it, which is fail-closed by design | `test_v2_*`: hidden duplicate key (the reviewer's case), NaN, -Infinity, extra whitespace, reordered keys, compact separators, blank line, torn last line; writers refuse too; checkpoint duplicate key / NaN / reformatted. A mutation check confirmed the tests fail when the strict reader is disabled |
| V3 | a wrong `ledger_id` in the trust file was reported as `ANCHOR_MISSING` | the ledger id is now **configured** (`HVCCP_LEDGER_ID`, CLI `--ledger-id`, default `hvccp-main`) and never taken from the trust file, so a mismatch is `TRUST_ANCHOR_MISMATCH` | `test_v3_*`: API `State` (both directions) and CLI `verify-ledger` (exit 1, message contains `TRUST_ANCHOR_MISMATCH`, not `ANCHOR_MISSING`) |

**The reviewer's repro `run_builder3.py` against `cb91f18`** (run from a /tmp copy; the reviewer's directory was not
modified): 63-64 of 65 PASS, varying by run because some cases depend on the random key. The non-PASS results, honestly:
- `checkpoint_reformatted_same_canonical (expect VERIFIED)`: now **rejected** (`CHECKPOINT_NONCANONICAL_LINE`). This is
  the deliberate V2 behaviour change; the harness expectation predates V2.
- `checkpoint_pubkey_alt_b64_spelling` and `trust_pubkey_urlsafe_b64` show VERIFIED in some runs. They swap in URL-safe
  base64, which differs from standard base64 only when the key contains `+` or `/`. When it does not, the "attack" leaves
  the bytes unchanged, so VERIFIED is correct. When it does, both are rejected (`UNAUTHORIZED_KEY_REPLACEMENT` /
  `TRUST_ANCHOR_INVALID`). This is not an engine defect.
- The new V1, V2 and V3 cases (key-dir trust file, hidden duplicate key in event or checkpoint, wrong ledger id) all PASS.

Still lab-only, as in §2c. `HVCCP_WRITABLE_DIRS` and the private-key-adjacency rule are heuristics that rest on the operator
declaring the layout correctly. They do not make the trust fixture a real external anchor.

## 3. Defects found and fixed during this build (by our own checks)
1. **Network supplier-capacity overrun at 100 hotels.**
   - Found by the independent certifier, which blocked release (POSTCHECK_FAILED).
   - Cause: residual capacity was applied per variable instead of per supplier-period sum.
   - Fixed with aggregate residual rows, plus a regression test.
2. **Fail-open: demand for a quarantined SKU was silently dropped.**
   - Found by stress via the certifier.
   - Now raises a `BLK_UNKNOWN_SKU` blocker.
3. **Hotel-view leaks of `offer_id`/`supplier_ref` inside raw quarantine records, and null supplier refs.**
   - Caught by the fail-closed anonymity guard.
   - Fixed.
4. **Floats (timings) in NO_PRIMAL artifacts.**
   - Rejected by the canonical hasher.
   - Timings are now removed from hashed artifacts.
5. **Infinite Lagrangian bound when one hotel subproblem was infeasible.**
   - Now handled.
6. **Phase-1 defects closed:**
   - D3-F1 High: tail truncation is now detected via the signed head checkpoint (test: LEDGER_TRUNCATED).
   - D3-F2 Medium: locking; 4 processes × 25 concurrent appends give a valid 100-event chain.
   - D3-F5: quarantine identity is anonymous.

## 4. Per-component verdicts
Verifier = independent or property checks. Validator = behavioural acceptance against this brief.

| component | Verifier | Validator | basis / limits |
|---|---|---|---|
| Canonical hashing (JCS) | VERIFIED | PASS | Python ↔ TS byte-identical; floats rejected |
| Gates + quarantine law + parity | VERIFIED | PASS | tests plus 5,500 stress scenarios; null never becomes 0 |
| Executor connectors (mock) | VERIFIED (fixtures) | PASS (mock only) | payload shapes ASSUMED; not run against real OHIP/MC/SAP |
| AI-assisted cleaning | VERIFIED (fixtures) | PASS | 10 fixture rows → 6 clean, 4 quarantined as expected; small lexicon; placeholder thresholds |
| AI validator (rules; LLM stub) | VERIFIED | PASS | can only quarantine; flagged a 10× unit-confusion price; no LLM on box |
| Single-hotel exact MILP (award + joint finance) | VERIFIED | PASS | 7/7 KAT vs brute force, certificate on every solve, determinism |
| Network decomposition | VERIFIED (safety: every output certified or blocked) | **FAIL (quality target)** | gap 4.22% > 1.5% tolerance at 100 hotels; slow fallbacks under tight capacity; 500 hotels takes 829 s |
| Robust/scenario model | VERIFIED (property tests only) | PASS | robust worst case ≤ expected-mode worst case; no independent certifier for recourse; scenario weights are placeholders |
| Certificate checker | VERIFIED | PASS | catches 7/7 injected violation types; caught 2 real defects |
| Infeasibility diagnostics | VERIFIED | PASS | lexicographic order respected (budget kept, quantity relaxed) |
| Learning layer | VERIFIED (logic) | PASS (synthetic) | not validated on real HV history |
| Ledger + checkpoints + trust anchor + lock | VERIFIED **in the lab threat model** (§2c) | PASS (lab) | truncation, rewrite, forged checkpoint, key substitution (N1), full attacker-state replacement, missing/invalid trust config, missing checkpoints, concurrency. **Rollback to an older validly signed state is NOT detected without independent freshness evidence, which the lab does not supply.** Trust anchor is a labelled test fixture; not production security |
| Hotel-view anonymity + scoping | VERIFIED (after Phase-B D2/D3) | PASS | allow-list projection + key/reference guard; per-hotel scope. Was **FAIL** at `6e45c2e` |
| Virtual Ghost adapter | VERIFIED (shape vs HV `types.ts`) | PASS | `CcpDecision`/`CcpAnomaly` evidence sources are an ASSUMED HV extension |
| Autonomy ladder + tiers | VERIFIED | PASS | thresholds are PLACEHOLDERS |
| Outbox (Tier 3) | VERIFIED | PASS | human-gated; `dispatch()` refuses; mock only |
| Evidence pack + verifier (Tier 4) | VERIFIED | PASS | Python and TS reject tamper, truncation and wrong key |
| API (FastAPI) | VERIFIED (7 tests + live smoke) | PASS | no load or security testing; API-key auth only |
| CLI | n/a | PASS | smoke runs |
| TS client/verifier | VERIFIED | PASS | the certificate re-run stays Python-side |
| Dockerfile | **REJECTED (unverified)** | **FAIL (not built)** | no Docker daemon on the box |

## 5. Known gaps and stubs
- **Audit-history integrity is lab-only** (§2c): no real external trust anchor, no real freshness source, dev signing key
  on the same box, permanent checkpoint host not chosen. Not production security.
- No real tenant data. All benchmarks, stress and learning used synthetic generators. Connectors are mocks.
- **LLM:** a stub only (no endpoint or keys on the box). The deterministic rules are the tested path.
- **Network mode:** quality is below target at 100 hotels. Under tight shared capacity it relies on node-limited
  fallbacks (one instance took 85 s and found the optimum). When the network is genuinely infeasible it returns
  `NO_PRIMAL` without elastic diagnostics. The 500-hotel monolithic comparison was not run.
- **Blocking scope:** one unservable (hotel, SKU) blocks the whole decision. Line-level blocking is not built.
- **Flagged offer tiers:** when the AI validator flags an offer, its `offer_tier` rows stay admitted but are unused.
  Cascade-quarantine is not built.
- **Determinism:** identity is guaranteed only for the same HiGHS build and platform.
- **Not built:** Dockerfile build, load tests, real key custody, and production API auth (OAuth/mTLS).
- **HV-side gaps** (from read-only repo reads):
  - no `NET_45` in `PaymentTermsCode`;
  - `ConsumptionForecast` uses Float fields;
  - Ghost has no CCP evidence source or ingest route;
  - Ghost is findings-based, not a shadow comparator, so the shadow contract here is assumed.
- **Python as engine language:** pending owner confirmation.

## 6. Planned stage: Lean 4 formal verification (post-stabilisation, NOT built)
Lean 4 is a proof assistant. It will not run the MILP solver; it will prove that the small pure checking code is
correct, so every solver answer passes through a checker that is proven correct. Targets, all already pure functions
kept small for 1:1 mirroring:
- **L1:** certificate checker soundness (`validator/certify.py`). PASS implies every constraint family holds, the
  objective is recomputed exactly, and bound ≤ objective.
- **L2:** quarantine law (`gates.py`). Null or missing never becomes 0 or any other value.
- **L3:** admitted + quarantined parity (`gates.run_gates`, `executor/cleaning.clean`).
- **L4:** ledger tamper detection given a SHA-256 collision-resistance axiom (`ledger.verify_events`,
  `anchor.check_against_anchor`).
- **L5:** fee and payment-split math (`finance.py`). Early vendor payment (cash at settlement + 2 days via funder) vs
  hotel paying credit at N45/N60; spread ≥ 0; 800 bps buffer gate; rounding within 1 piastre; fees never chargeable.

Out of scope: proving HiGHS optimal (the dual bound is trusted; exporting LP dual certificates is a possible follow-up).
Details: `PHASE2-ARCHITECTURE.md` §14.

## 7. Open owner decisions
1. **Permanent checkpoint host, trust-anchor custody, signing-key custody and freshness source** (see §2c for the required
   access-separation and freshness guarantees; still open, nothing provisioned). Earlier note: implement `HvDbRowAnchorBackend` (HV DB row, separate credentials) and/or `TimestampAuthorityAnchorBackend` (RFC 3161), or keep the file backend on a separate volume. Until then rollback resistance is only as strong as the separation of `HVCCP_ANCHOR_DIR`.
1b. **Cold-start penalty value** for unscored suppliers (placeholder 300 bps).
2. **Relaxation order.** Current: quantity → supplier capacity → finance → budget last. `finance` placement is a placeholder.
3. **Autonomy thresholds and L2 limits** (`config/autonomy.json`), tier scopes (`config/tiers.json`), and the network
   gap tolerance (currently 1.5%).
4. **Ghidra Mac run:** still pending from Phase 1; not addressed in this build.
5. **First pilot hotel.**
6. **Confirm Python as the engine language** (it runs as a separate service with a TS client and verifier).
7. **HV changes:** NET_45, integer demand, the Ghost evidence source or ingest path, and whether blocking should be per line.
8. **When to start the Lean 4 stage.**
