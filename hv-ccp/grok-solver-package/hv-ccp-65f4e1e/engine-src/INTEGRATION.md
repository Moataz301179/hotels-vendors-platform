# HV Cost Control Plane: integration guide (standalone build → HotelsVendors staging)

Status: **ready for integration testing in a staging/lab environment.** It is not ready for production autonomy. This build
lives entirely in `/workspace/hv-ccp/engine`. It has written nothing to the HotelsVendors repo, staging, production, Neon,
Clerk or any HV system. The HV interfaces below were matched by **read-only** reads of `Moataz301179/hotels-vendors-platform`
on 22 Nov 2026 (Cairo time). Anything marked ASSUMED still needs HV-side confirmation.

## 1. Boundaries (non-negotiable behaviour)
- **Recommend / approve-gated.** The CCP decides; humans release. Nothing leaves the CCP without a named-human ledger event.
  This matches HV ADR-0002 (recommend-only).
- **No external writes.** The Tier-3 outbox is a mock: `dispatch()` raises. HV would pull APPROVED intents through its own PO flow.
- **Fail closed.** Floats, nulls, missing fields, bad enums, cross-field breaks and dangling references go to quarantine,
  and a null never becomes 0. Demand that cannot be planned raises a BLOCK. Every solve is re-checked by independent code,
  and a failed check means nothing is released (POSTCHECK_FAILED).
- **Supplier anonymity in hotel views.** Supplier identity is replaced by a salted per-tenant key (`SUP-` + 16 hex).
  A fail-closed assertion mirrors HV `assertSolverRowAnonymous` and `SOLVER_B2_BANNED_FIELDS`. The hotel never sees
  supplier cash prices. This matches the HV solver handover: "Never shows supplier cash price to hotel".

## 2. Deploy
| env var | meaning |
|---|---|
| `HVCCP_DATA_DIR` | state dir (ledger.jsonl, decisions/, outbox.json, ghost/, shadow/). Default `./var` |
| `HVCCP_ANCHOR_DIR` | **external** ledger anchor (signed checkpoints + monotonic counter). Must NOT be inside the data dir (refused with `ANCHOR_NOT_EXTERNAL`). Default: sibling `<data_dir>.anchor` (staging only). Production: separate volume/credentials, or swap in `HvDbRowAnchorBackend` / `TimestampAuthorityAnchorBackend` (interfaces in `hvccp/anchor.py`, not implemented) |
| `HVCCP_API_KEYS_FILE` | JSON `{sha256(api_key): {"tenant", "tier": 1-4, "role": "hotel"\|"ops"\|"funder"\|"auditor", "salt", "hotel_id"?}}` |
| `HVCCP_TRUST_ANCHOR` | **required.** Path to the trust anchor (pinned Ed25519 public-key fingerprints, ledger id, genesis-checkpoint hash; no private key). The ONLY source of identity for verification; missing/invalid fails closed (`TRUST_ANCHOR_MISSING`/`_INVALID`); refused if it resolves inside the data or checkpoint dir. In the lab it is a labelled test fixture; in production the owner must keep it (or the fingerprint) where the CCP host cannot change it |
| `HVCCP_LEDGER_ID` | expected ledger id (default `hvccp-main`); configured, never read from the trust file. A trust file for another ledger gives `TRUST_ANCHOR_MISMATCH` |
| `HVCCP_WRITABLE_DIRS` | `:`-separated dirs the operator declares attacker-writable. The trust anchor is refused inside any of them, and inside the data, checkpoint or signing-key dirs or next to private-key files (symlinks resolved) |
| `HVCCP_SIGNING_KEY` | Ed25519 private PEM for the WRITER role only (signs checkpoints). Must be pinned by the trust anchor (`UNAUTHORIZED_SIGNING_KEY` otherwise). Never generated implicitly; **production key custody is an open owner decision** |
| `HVCCP_SERVE=1` | create the ASGI app at import (`hvccp.api:app`) |
| `HVCCP_LLM_URL`, `HVCCP_LLM_MODEL` | optional LLM endpoint for the executor/validator agents. Unset means deterministic rules only (the tested configuration) |

First-time setup is EXPLICIT and separate from verification (refuses over any existing history):
`python -m hvccp.cli init-ledger --data-dir var --anchor-dir var.anchor --signing-key keys/anchor_dev_ed25519.pem --generate-key --trust-out /owner-controlled/trust_anchor.json`.
Ledger and checkpoint files are strict: one canonical byte form per line (no duplicate keys, NaN or reformatting); any deviation fails closed.
Verify: `python -m hvccp.cli verify-ledger --data-dir var --anchor-dir var.anchor --trust-anchor /owner-controlled/trust_anchor.json [--require-freshness]`.

Run: `make serve` (uvicorn on 127.0.0.1:8080) or `python -m hvccp.cli serve --host 0.0.0.0 --port 8080`.
A Dockerfile is provided **but was not built** (no Docker on the build box).

## 3. API (`openapi.json`; FastAPI 0.165, all under `/v1`)
| endpoint | tiers | roles | purpose |
|---|---|---|---|
| GET `/health` | 1-4 | any | version, pinned solver, ledger verification against the signed head |
| POST `/insights` | 1-4 | any | should-cost, reliability, demand forecast, anomalies (anomalies → Ghost findings) |
| GET `/ghost/findings` | 1-4 | any | GhostFinding-shaped findings for the tenant |
| POST `/verify/hash` | 1-4 | any | JCS sha256 of an object (cross-check for HV's TS side) |
| POST `/decisions` | 2-4 (multi-hotel 3-4) | hotel, ops, auditor | run a decision. The response is role-scoped (hotel view anonymous) |
| GET `/decisions/{id}` | 2-4 | any | fetch a stored decision (role-scoped, tenant-isolated) |
| POST `/shadow/score` | 2-4 | ops, auditor | record a shadow cycle (CCP vs actual) and emit missed-saving findings |
| POST `/autonomy/promote` | 2-4 (capped by tier) | ops | promote a category L0→L1→L2: criteria **and** a named human |
| POST `/releases` | 3-4 | ops | named-human release of a certified artifact |
| POST `/outbox`, GET `/outbox`, POST `/outbox/{id}/approve` | 3-4 | ops | mock PO-draft write-back, human-gated, never sent |
| GET `/evidence/{id}`, POST `/evidence/verify` | 4 | funder, auditor, ops | evidence pack, plus an independent verifier |

Request bodies are parsed without coercion (a JSON float stays a float and is quarantined). Money in responses is EGP
decimal strings or integer piastres (`*_p`). The TypeScript client and verifier are in `ts/hvccp.ts`
(dependency-free, Node ≥ 22.6). Its hashes are tested byte-identical with Python.

## 4. HV → CCP data mapping (verified against the HV prisma schema / libs, read-only)
| HV source (verified) | CCP record | notes |
|---|---|---|
| `ProcurementQuote` (unitPrice, creditPrice, cashPrice, quantity, leadTimeDays, validUntil, status, bufferRateBps) | `offer` | `hvccp/executor/connectors.py::HvQuotes`. creditPrice→unit_price_egp, cashPrice→cash_price_egp, quantity→max_qty_per_period, leadTimeDays→lead_time_periods (ceil by period length) |
| `RfqRequest.normalizedItemKey` | `offer.sku` | must equal the CCP SKU key (HV DNA product id) |
| `ProductTierPrice` (minQty, unitPrice) | `offer_tier` | all-units pooled volume tiers |
| `HotelApprovedVendor` | `approval` | only `APPROVED` is eligible |
| `PaymentTermsCode` | `offer.terms_code` | **GAP: HV enum has no NET_45.** N45 needs an HV schema extension. The mock accepts `NET_45` and flags it |
| `lib/fintech/dual-price-engine.ts` | `finance.resolve_dual_price` | mirrored: buffer default 1200 bps, <800 bps blocks factoring, credit-only needs supplier confirmation, cash-only never factors |
| `factoring-gate.ts` (ETA UUID ACCEPTED, facility ACTIVE, not already factored) | `hotel.facility_status`, line flag `conditional_on_eta_clearance` | FUNDED lines are conditional on ETA clearance at invoice time. The CCP cannot see ETA status pre-invoice |
| `fee-math.ts` (CORE 250 / PREMIER 200 / COASTAL 150 bps, referral 50 bps, EGP 5/doc hypothetical) | `finance.fee_breakdown` | illustrative only, `chargeable: false` |
| `ConsumptionForecast` (**Float fields**) | `demand` | **must be converted to integer quantities HV-side or in an adapter.** Floats are quarantined by design |
| `GoodsReceiptNote` / invoices | `learning.reliability`, `learning.detect_anomalies` | on-time, fill, invoice drift |
| `HotelConnector.adapterType` (FILE_DROP, WEBHOOK, OPERA, GENERIC_REST) | executor connectors | OHIP=OPERA, Materials Control=FILE_DROP, S/4HANA and B1=GENERIC_REST (mock payload shapes ASSUMED) |
| `lib/ghost/types.ts` `GhostFinding` | `integration/ghost.py` | exact field set and enums. **ASSUMED extension:** evidence `source` values `CcpDecision` and `CcpAnomaly` are not in HV's union today. HV also has no ingest route (GET/POST `/api/v2/ghost` only evaluates HV's own records), so HV must either add an ingest path or read CCP `/v1/ghost/findings` |

Full record contracts: `docs/DATA-CONTRACTS.md`. Ghost ACCEPTED is never an expenditure approval (HV rule, preserved).

## 5. Determinism and hash contract
- Canonical JSON is RFC 8785 (JCS) on a float-free value set, hashed with SHA-256. `signalBundleHash` covers the admitted
  records, quarantine refs, profile hash, modelVersions, AI-validator id and tenant/tier scope. `artifactHash` covers the
  full decision.
- HiGHS 1.16.0 is pinned (threads 1, seed 0, integer piastres, exact optimality via an absolute gap < 1 piastre). The
  stage-2 tie-break is chosen by a size rule, never by time.
- Permutation and cross-process byte-identity are tested. **Honest limit:** identity is guaranteed only for the same
  solver build and platform. A different HiGHS build may pick a different optimal plan with the same objective; the
  certificate still holds.

## 6. Staging test plan (lab → replay → shadow → pilot → gradual autonomy)
| stage | what runs | entry | exit criteria (PLACEHOLDER thresholds) | HV provides |
|---|---|---|---|---|
| 0 Lab | `make verify` / `scripts/verify.sh` in CI on HV infra; CCP container in staging, isolated DB-less volume | this build | all gates green on HV infra; TS verifier hashes equal | a staging host, secret store for API keys and the anchor key |
| 1 Replay | historical RFQs, quotes, POs, GRNs (anonymised staging export) through `/v1/decisions` in `exact` and `network` modes | Stage 0 | 0 crashes, 0 POSTCHECK_FAILED, quarantine rate understood per source, plans reviewed by procurement | read-only export of ProcurementQuote, RfqRequest, ProductTierPrice, HotelApprovedVendor, PurchaseOrder/LineItem, GoodsReceiptNote, ConsumptionForecast (≥ 12 months if available) |
| 2 Shadow via Virtual Ghost | live cycles: CCP decides in parallel, `/v1/shadow/score` against actual POs, findings shown in Ghost | Stage 1 sign-off | ≥ 8 cycles per category, CCP not worse in ≥ 90% of comparable cycles, 0 certificate failures | Ghost evidence-source extension (or a read of CCP findings), actual committed cost per cycle |
| 3 Pilot with approval (L1) | one pilot hotel; every release by a named human; outbox intents consumed by HV's PO flow manually | owner picks the pilot hotel; named-human promotion event | ≥ 12 L1 cycles, override share ≤ 10%, realised ≥ 80% of claimed savings | HV PO-draft consumer for APPROVED intents; GRNs to measure realised vs claimed |
| 4 Gradual autonomy (L2) | auto-release inside L2 limits per category (max EGP 25,000 per category order, statuses OPTIMAL/FEASIBLE_CERTIFIED, FFE_OSE excluded); auto-demotion on any certificate or post-check failure | named-human promotion per category | monthly review of the ledger and evidence packs | funder/auditor access to evidence packs (Tier 4) |

## 7. What HV must decide or provide before Stage 1
1. Where the checkpoints live permanently (HV DB, an external service, or both), who holds the trust anchor and the Ed25519 signing key, and what supplies independent freshness evidence. Required properties are listed in `hvccp/anchor.py` (`AnchorBackend`) and RELEASE-READINESS §2c; nothing is chosen or provisioned.
2. Relaxation order confirmation (current: quantity → supplier capacity → finance → budget last; `finance` placement is an engineering placeholder).
3. Autonomy thresholds (`hvccp/config/autonomy.json`) and tier scopes (`hvccp/config/tiers.json`).
4. An N45 terms code in `PaymentTermsCode`, or confirmation that N45 is out of scope.
5. Integer demand from `ConsumptionForecast`.
6. A Ghost evidence-source extension or ingest path.
7. The first pilot hotel.
8. Confirmation that Python is the engine language (HV is TypeScript; the CCP runs as a separate service with a TS client and verifier).

## 8. Known behaviour to watch in staging
- **Network mode quality.** Certified safe at every size tested, but the gap to the proven bound was 1.19% (10 hotels),
  4.22% (100 hotels) and 1.33% (500 hotels). At 100 hotels the status is `GAP_EXCEEDS_TOLERANCE`, so a named human must
  review before release. The 500-hotel run took 829 s on 7 workers.
- **Tight shared supplier capacity** can push network mode into node-limited zone/network MILP fallbacks: slower, with a
  larger gap. A truly infeasible network returns `NO_PRIMAL` without the elastic diagnostics exact mode provides.
- **Whole-decision blocking.** One (hotel, SKU) with no usable offer blocks the whole decision (fail closed). For large
  networks the owner may prefer line-level blocking; this is not built.
