# Pre-PO Pilot Workbook Templates

Blank column schemas for the Phase A semi-manual pilot. Copy into a tenant-private spreadsheet. **Do not commit hotel PII, vendor commercial terms, or live occupancy files into this repository.**

Companion: `docs/strategy/pre-po-cost-intelligence-90-day-pilot-protocol.md`

---

## Sheet 0 — Tenant Decision Profile (versioned)

| Column | Required | Notes |
|---|---|---|
| profile_version | yes | e.g. `v1` |
| effective_week_id | yes | First week this profile applies |
| storage_model | yes | NONE / LIMITED / FULL |
| portfolio_topology | yes | SINGLE / MULTI_SITE / CHAIN |
| weight_occupancy | yes | 0–1 |
| weight_expiry_waste | yes | 0–1 |
| weight_budget | yes | 0–1 |
| weight_cash | yes | 0–1 |
| service_protection_floor_note | yes | Plain language rules |
| declared_food_cost_band | optional | Hotel-specific, not industry default |
| declared_waste_ceiling | optional | Hotel-specific baseline |
| approved_by_role | yes | CFO / Controller |
| change_reason | if not v1 | Why weights changed |

## Sheet A — SKU baseline

| Column | Required | Notes |
|---|---|---|
| sku_id | yes | Hotel internal code |
| sku_name | yes | Plain name |
| unit | yes | kg / L / case / ea |
| shelf_life_days | if perishable | |
| avg_weekly_qty_8w | yes | From invoices |
| avg_unit_cost_egp_8w | yes | |
| waste_qty_8w | preferred | |
| waste_egp_8w | preferred | |
| par_level | optional | |
| notes | optional | |

## Sheet B — Weekly intake

| Column | Required | Signal family |
|---|---|---|
| week_id | yes | — |
| week_start_date | yes | — |
| occupancy_pct_7d | yes | Occupancy |
| occupancy_pct_28d | preferred | Occupancy |
| rooms_occupied_avg | optional | Occupancy |
| source_occupancy | yes | PMS / sheet / manual |
| sku_id | yes | Stock |
| on_hand_qty | yes | Stock |
| earliest_expiry | if known | Stock / expiry |
| count_date | yes | Stock |
| counter_id | yes | Stock (role id, not national ID) |
| invoice_lines_added | count | Invoice history |
| category_budget_remaining_egp | yes | Budget / cash |
| cash_headroom_note | optional | tight / normal / peak |

## Sheet C — Findings log

| Column | Required | Notes |
|---|---|---|
| finding_id | yes | Stable id |
| week_id | yes | |
| type | yes | `PREPO_*` from protocol §5.1 |
| sku_ids | yes | Comma-separated |
| statement | yes | One sentence |
| evidence_grade | yes | FACT / DERIVED_FACT / INFERENCE / CALCULATED_OPPORTUNITY / SCENARIO |
| evidence_refs | yes | Row refs from Sheets A/B |
| confidence | yes | 0–1 |
| impact_egp_low | yes | |
| impact_egp_high | yes | |
| impact_basis | yes | Method sentence |
| recommended_action | yes | DO_NOT_BUY / BUY_LESS / BUY_LATER / FEFO_PRIORITY / PROTECT_BUY / INVESTIGATE_PRICE |
| recommended_qty_delta | if qty change | Signed |
| verifier_status | yes | PENDING / VERIFIED / FLAGGED / REJECTED |
| decision | yes | ACCEPT / REFUSE / DEFER |
| decision_reason_code | yes | Protocol §5.4 |
| savings_stage | yes | POTENTIAL / EXPECTED / VERIFIED / REALIZED / FORGONE |
| realized_egp | when reconciled | Conservative |
| false_alarm | yes/no | After reconciliation |
| service_incident | yes/no | After reconciliation |

## Sheet D — Weekly KPI rollup

| Column | Notes |
|---|---|
| week_id | |
| findings_issued | ≤ 10 |
| verified_count | |
| accepted_count | |
| refused_count | |
| deferred_count | |
| realized_egp_week | |
| avoided_waste_egp | |
| avoided_overbuy_egp | |
| forgone_egp | |
| false_alarms | |
| stockout_incidents | |
| data_completeness_pct | 4 signal families |

---

## Completeness rule

A week counts as complete only when occupancy, stock (for active SKUs), at least the incremental invoice update, and budget remaining are present. Incomplete weeks may still issue findings, but confidence must widen and impact bands must not shrink.
