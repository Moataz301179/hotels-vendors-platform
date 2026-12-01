# HV Cost Control Plane (standalone engine) — `1.0.0-rc1`

A deterministic decision engine for HotelsVendors procurement and finance:
fail-closed ingestion → AI-assisted cleaning → hard gates + AI validator → exact MILP / network decomposition →
independent certificate → plain-language explanation → hashed artifact → signed, locked ledger → role-scoped views,
Virtual-Ghost-shaped findings, autonomy ladder, human-gated outbox and funder evidence packs.

Built separately from all HotelsVendors workspaces. Nothing here writes to HV systems.

## Quick start
```bash
python3.13 -m venv .venv && .venv/bin/pip install -r requirements.lock
make verify                      # == ./scripts/verify.sh (use the script where `make` is absent, as on the build box)
                                 # tests + TS cross-check + 2,000-scenario stress + regression gate + OpenAPI freshness
python -m hvccp.cli gen --seed 3 > /tmp/s3.jsonl
python -m hvccp.cli decide /tmp/s3.jsonl                      # status, objective, certificate, hashes, explanation
# recording into a ledger (--data-dir var) needs HVCCP_TRUST_ANCHOR + HVCCP_SIGNING_KEY from init-ledger
python -m hvccp.cli init-ledger --data-dir var --anchor-dir var.anchor --signing-key keys/dev.pem --generate-key --trust-out owner-trust/trust_anchor.json   # explicit, once
python -m hvccp.cli verify-ledger --data-dir var --anchor-dir var.anchor --trust-anchor owner-trust/trust_anchor.json
make serve                       # API on 127.0.0.1:8080 (needs HVCCP_API_KEYS_FILE)
make bench                       # 10/100/500-hotel scaling benchmark (~45-60 min; results in bench/results/scale.jsonl)
```

## Layout
| path | what |
|---|---|
| `hvccp/canonical.py`, `gates.py`, `reasons.py` | JCS hashing, 3-gate quarantine, reason codes, anonymity guard |
| `hvccp/problem.py`, `finance.py` | problem builder (eligibility, routes TERMS/FUNDED/CASH, dual price, PV), finance math |
| `hvccp/models/plan.py` | joint procurement + finance MILP, stage-2 tie-break, elastic infeasibility diagnostics |
| `hvccp/models/network.py` | Lagrangian decomposition + zone master bound + primal recovery |
| `hvccp/models/scenario.py` | expected / robust scenario model with spot recourse |
| `hvccp/models/quote_award_v1.py` | Phase-1 award model (v1 compatibility) |
| `hvccp/validator/certify.py` | **independent** certificate checker (pure; Lean-mirrorable) |
| `hvccp/validator/ai_validator.py`, `explain.py` | AI validator pass (can only quarantine), explanations |
| `hvccp/executor/` | mock connectors (OHIP, Materials Control, S/4HANA, B1, HV quotes), AR/EN cleaning, LLM stub |
| `hvccp/learning/models.py` | should-cost, reliability, demand, anomalies, warm start, backtest + promotion gate |
| `hvccp/ledger.py`, `anchor.py`, `labinit.py` | hash-chained, fcntl-locked ledger; Ed25519-signed checkpoint chain verified against an explicitly configured TrustAnchor (lab fixture); explicit init |
| `hvccp/integration/` | Ghost adapter, autonomy gate + scoreboard, outbox, evidence pack + verifier |
| `hvccp/api.py`, `cli.py`, `views.py` | FastAPI app, CLI, role-scoped views |
| `hvccp/config/tiers.json`, `autonomy.json` | service tiers 1-4, autonomy ladder (placeholders) |
| `ts/hvccp.ts` | TypeScript client + JCS/SHA-256/Ed25519 evidence verifier |
| `bench/` | generators, stress harness, scaling benchmark, regression gate, results |
| `tests/` | pytest suite (incl. brute-force known-answer tests) |

See `INTEGRATION.md`, `docs/DATA-CONTRACTS.md`, `../RELEASE-READINESS.md`, `../PHASE2-ARCHITECTURE.md`.

Last verification run: `var/verify-output.txt` (22 Nov 2026, 18:01-18:02 Cairo time): ALL GATES PASSED.
