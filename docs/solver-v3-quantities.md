# Job 1: versioned exact quantities

V2 profile is byte-identical to `1f62e7ae`. The existing HTTP request's
`profile_id` selects `hv_plan_v2` or `hv_plan_v3`; no new endpoint was added.
V3 inherits v2's commercial rules and adds explicit SKU `quantity_precision`
alongside existing `base_unit`, and supplier `capacity_unit`.

Quantities are exact decimal strings or integers. A declared precision of 1
means 0.1 base-unit atoms; demand, inventory, MOQ, tiers and capacity are scaled
exactly, with prices divided by the same scale. No quantity rounding occurs.
The independent certificate checks atomic quantities. Full artifacts label that
basis and include natural quantities and natural unit prices. Hotel projection
shows natural quantities, prices and UOM. Source records are hash-bound.

Current refusals: mixed SKU precisions in one run; a supplier capacity spanning
incompatible units; missing UOM/precision or explicit supplier score; binary
floats; quantities beyond declared precision or safe integer range; atomic
prices below a piastre; financing facilities, nonzero capital-cost or reliability
adjustments; input quarantine. These restrictions prevent existing v2 monetary
rounding rules from silently changing fractional economics. No production/database
schema, adapter, route.ts, approval or harness was changed.

Delivery code is unchanged. A synthetic two-hotel, one-SKU, one-supplier,
one-zone/period case buys 2 units per hotel at EGP 10 and incurs one EGP 15 fee:
objective EGP 55, one drop, certificate PASS. V3 buys 1.5 kg per hotel instead:
objective EGP 45, one drop, certificate PASS. A one-period lead time against
period-one demand produces no allocation and `N_OFFER_NO_FEASIBLE_PERIOD`.

V2 baseline rerun with existing `bench.scale.decomp(100,4)`:
objective 287923485 piastres; bound 285169186; gap 0.009566; certificate PASS;
status FEASIBLE_CERTIFIED; artifact hash
`3acfd48d1efcefbb54a41a1276282a9860cc6215e4139ef3c7bed31312231092`.
All match the previous baseline. Elapsed time 83.3 seconds.

Run from the engine-src directory:

```sh
/tmp/hv-stage2-quality-venv/bin/python -m pytest tests/test_quantity_v3.py tests/test_phaseb.py -q
/tmp/hv-stage2-quality-venv/bin/python -c 'from bench.scale import decomp; import json; print(json.dumps(decomp(100,4)))'
```

HTTP version selection was wired in source but not exercised against a running
FastAPI server. No deployment or production tests were performed.
