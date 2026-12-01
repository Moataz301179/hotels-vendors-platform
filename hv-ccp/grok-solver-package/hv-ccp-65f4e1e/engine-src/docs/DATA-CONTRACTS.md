# plan_v2 data contracts (generated from profiles/hv_plan_v2.json)

Every record carries `record_type`. Money = decimal **strings** in EGP (scale 2); JSON floats are quarantined (G2_FLOAT_NOT_ALLOWED). Missing/null required fields are quarantined, never defaulted to 0.

## `horizon`  (natural key: horizon_id)
| field | type | required | constraints |
|---|---|---|---|
| horizon_id | string | yes |  |
| periods | int | yes | min 1; max 12 |
| period_days | int | yes | min 1; max 31 |
| start_date | datetime | yes |  |
| observed_at | datetime | yes |  |

## `hotel`  (natural key: hotel_id)
| field | type | required | constraints |
|---|---|---|---|
| hotel_id | string | yes |  |
| zone | string | yes |  |
| cluster | string | yes |  |
| hotel_tier | enum | yes | one of CORE, PREMIER, COASTAL |
| cost_of_capital_bps | int | yes | min 0; max 10000 |
| facility_status | enum | yes | one of NONE, PENDING, ACTIVE, REJECTED, EXPIRED |
| facility_limit_egp | decimal | yes | min 0; max 100000000; scale 2 |
| observed_at | datetime | yes |  |

## `sku`  (natural key: sku)
| field | type | required | constraints |
|---|---|---|---|
| sku | string | yes |  |
| category | enum | yes | one of FNB, HOUSEKEEPING, ENGINEERING, STEWARDING, FRONT_OFFICE, FFE_OSE |
| base_unit | enum | yes | one of unit, kg, l, m, pack |
| name_en | string | yes |  |
| name_ar | string | no |  |
| observed_at | datetime | yes |  |

## `demand`  (natural key: hotel_id, sku, period)
| field | type | required | constraints |
|---|---|---|---|
| hotel_id | string | yes |  |
| sku | string | yes |  |
| period | int | yes | min 1; max 12 |
| qty | int | yes | min 0 |
| qty_p90 | int | no | min 0 |
| source | enum | yes | one of FORECAST, REQUEST, ERP |
| model_version | string | no |  |
| observed_at | datetime | yes |  |
- check: `qty` lte `qty_p90` → G2_ABOVE_MAX

## `inventory`  (natural key: hotel_id, sku)
| field | type | required | constraints |
|---|---|---|---|
| hotel_id | string | yes |  |
| sku | string | yes |  |
| opening_qty | int | yes | min 0 |
| par_min | int | yes | min 0 |
| storage_max | int | yes | min 0 |
| observed_at | datetime | yes |  |
- check: `par_min` lte `storage_max` → G2_ABOVE_MAX
- check: `opening_qty` lte `storage_max` → G2_ABOVE_MAX

## `offer`  (natural key: offer_id)
| field | type | required | constraints |
|---|---|---|---|
| offer_id | string | yes |  |
| supplier_ref | string | yes |  |
| sku | string | yes |  |
| brand | string | yes |  |
| unit_price_egp | decimal | no | min 0.01; max 100000000; scale 2 |
| cash_price_egp | decimal | no | min 0.01; max 100000000; scale 2 |
| supplier_confirmed_conversion | bool | no |  |
| terms_code | enum | yes | one of N45, N60, NET_30, NET_60, NET_90, DUE_ON_RECEIPT |
| payment_terms_days | int | yes | min 0; max 180 |
| lead_time_periods | int | yes | min 0; max 11 |
| min_qty | int | yes | min 1 |
| max_qty_per_period | int | yes | min 0 |
| valid_from_period | int | yes | min 1; max 12 |
| valid_to_period | int | yes | min 1; max 12 |
| requires_early_payment | bool | no |  |
| rfq_id | string | no |  |
| observed_at | datetime | yes |  |
- check: `cash_price_egp` lte `unit_price_egp` → G2_CASH_ABOVE_CREDIT
- check: `valid_from_period` lte `valid_to_period` → G2_ABOVE_MAX
- at least one of: unit_price_egp, cash_price_egp

## `offer_tier`  (natural key: offer_id, min_qty_total)
| field | type | required | constraints |
|---|---|---|---|
| offer_id | string | yes |  |
| min_qty_total | int | yes | min 1 |
| unit_price_egp | decimal | no | min 0.01; max 100000000; scale 2 |
| cash_price_egp | decimal | no | min 0.01; max 100000000; scale 2 |
| observed_at | datetime | yes |  |
- check: `cash_price_egp` lte `unit_price_egp` → G2_CASH_ABOVE_CREDIT
- at least one of: unit_price_egp, cash_price_egp

## `supplier`  (natural key: supplier_ref)
| field | type | required | constraints |
|---|---|---|---|
| supplier_ref | string | yes |  |
| capacity_per_period | int | yes | min 0 |
| min_order_value_egp | decimal | yes | min 0; max 100000000; scale 2 |
| delivery_fee_egp | decimal | yes | min 0; max 100000000; scale 2 |
| observed_at | datetime | yes |  |

## `approval`  (natural key: hotel_id, supplier_ref)
| field | type | required | constraints |
|---|---|---|---|
| hotel_id | string | yes |  |
| supplier_ref | string | yes |  |
| status | enum | yes | one of APPROVED, SUSPENDED |
| observed_at | datetime | yes |  |

## `brand_rule`  (natural key: hotel_id, sku, brand)
| field | type | required | constraints |
|---|---|---|---|
| hotel_id | string | yes |  |
| sku | string | yes |  |
| brand | string | yes |  |
| observed_at | datetime | yes |  |

## `budget`  (natural key: hotel_id, category)
| field | type | required | constraints |
|---|---|---|---|
| hotel_id | string | yes |  |
| category | enum | yes | one of FNB, HOUSEKEEPING, ENGINEERING, STEWARDING, FRONT_OFFICE, FFE_OSE |
| cap_egp | decimal | yes | min 0; max 100000000; scale 2 |
| observed_at | datetime | yes |  |

## `cash_budget`  (natural key: hotel_id, period)
| field | type | required | constraints |
|---|---|---|---|
| hotel_id | string | yes |  |
| period | int | yes | min 1; max 12 |
| cap_egp | decimal | yes | min 0; max 100000000; scale 2 |
| observed_at | datetime | yes |  |

## `funder`  (natural key: funder_id)
| field | type | required | constraints |
|---|---|---|---|
| funder_id | string | yes |  |
| rate_bps_annual | int | yes | min 0; max 10000 |
| observed_at | datetime | yes |  |

## `supplier_score`  (natural key: supplier_ref)
| field | type | required | constraints |
|---|---|---|---|
| supplier_ref | string | yes |  |
| on_time_bps | int | yes | min 0; max 10000 |
| fill_rate_bps | int | yes | min 0; max 10000 |
| drift_bps | int | yes | min -10000; max 10000 |
| penalty_bps | int | yes | min 0; max 5000 |
| n_deliveries | int | yes | min 0 |
| model_version | string | yes |  |
| observed_at | datetime | yes |  |

## `price_forecast`  (natural key: sku, cluster)
| field | type | required | constraints |
|---|---|---|---|
| sku | string | yes |  |
| cluster | string | yes |  |
| p50_egp | decimal | no | min 0.01; max 100000000; scale 2 |
| p90_egp | decimal | no | min 0.01; max 100000000; scale 2 |
| n_obs | int | yes | min 0 |
| insufficient_history | bool | yes |  |
| model_version | string | yes |  |
| observed_at | datetime | yes |  |

## `warm_start`  (natural key: hotel_id, offer_id, period)
| field | type | required | constraints |
|---|---|---|---|
| hotel_id | string | yes |  |
| offer_id | string | yes |  |
| period | int | yes | min 1; max 12 |
| qty | int | yes | min 0 |
| model_version | string | yes |  |
| observed_at | datetime | yes |  |

## policy (profile)
```json
{
 "objective": "hotel_pv_cost_plus_fees_plus_reliability_penalty",
 "use_present_value": true,
 "apply_reliability_penalty": true,
 "max_suppliers_per_line": 2,
 "brand_policy": "allow_any_if_no_rule",
 "approval_policy": "require_APPROVED",
 "require_cash_budget": false,
 "funded_route_requires_funder_viability": true,
 "hotel_rebate_share_bps": 0,
 "funder_settlement_days": 2,
 "relaxation_order": [
  "quantity",
  "supplier_capacity",
  "finance",
  "budget"
 ],
 "relaxation_order_status": "PLACEHOLDER_PENDING_OWNER (owner proposal: quantity -> supplier capacity -> budget last; 'finance' placement is an engineering placeholder)",
 "network_decision_gap_tolerance": "0.015",
 "tie_break": "stage2_canonical_rank",
 "exact_max_hotels": 1,
 "network_decision_gap_tolerance_status": "PLACEHOLDER_PENDING_OWNER (Lagrangian bound is conservative; see benchmarks)",
 "stage2_max_vars": 1500
}
```