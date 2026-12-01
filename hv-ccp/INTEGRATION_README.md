# HV CCP Lab Production Module v1 (isolated)

Self-contained lab module around hv-ccp 1.0.0-rc1 (65f4e1e). Does not modify HotelsVendors production.

## Contents
- `grok-solver-package/hv-ccp-65f4e1e/` — engine export (read-only)
- `lab/profiles/hv_plan_v2_lab_hardfill.json` — lab overlay (mip_rel_gap=0.01, threads=1)
- `lab/src/` — calibrated_gen, g0_metric (period-accurate perishable/dry fill), option_a_adapter, presolve_descoping, executive_summary, benches, tests

## Guardrails
- Recommend-only; no production push/deploy
- Metric is not a billing base
- FUNDED requires etaTaxUuid (lab rule); native credit rejected; outbox needs named approver

## Run
```bash
pip install highspy==1.16.0  # pinned
PYTHONPATH=lab/src:grok-solver-package/hv-ccp-65f4e1e/engine-src python3 -m pytest lab/src/test_invariants.py -q
PYTHONPATH=lab/src:grok-solver-package/hv-ccp-65f4e1e/engine-src python3 lab/src/run_period_fill_bench.py
```

## Option A
milli-units: 18.5 kg → 18500 with per-SKU scale metadata (`option_a_adapter.py`).
