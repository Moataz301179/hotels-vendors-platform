// Generated verbatim from the recorded hvccp engine run; do not hand-edit numbers.
export const SOLVER_DEMO_RUN = {
  "source": "hvccp engine run, gen --hotels 1 --skus 8 --periods 3 --seed 42 then decide --mode exact",
  "ccpVersion": "1.0.0-rc1",
  "profileVersion": "2.1.0",
  "objectiveEgp": "20040.96",
  "objectiveP": 2004096,
  "nominalSpendEgp": "19770.52",
  "explanation": {
    "funder": "No line in this decision uses the funder early-payment route.",
    "hotel": "Recommended plan is proven optimal. It respects every budget, par level, storage limit, supplier capacity, minimum order and approved-supplier/brand rule (103 checks, 0 violations, re-checked by independent code). HTL-0000: 209 units from 2 supplier(s), total EGP 19770.52 on CASH, TERMS terms. Savings vs should-cost: insufficient history."
  },
  "certificate": {
    "schema": "ccp.certificate/1",
    "verdict": "PASS",
    "gap": "0.000000",
    "bound_p": 2004096,
    "objective_claimed_p": 2004096,
    "objective_recomputed_p": 2004096,
    "objective_match": true,
    "violation_count": 0
  },
  "families": {
    "budget": {
      "checked": 2,
      "violations": 0
    },
    "drops_consistent": {
      "checked": 1,
      "violations": 0
    },
    "eligibility": {
      "checked": 8,
      "violations": 0
    },
    "moq": {
      "checked": 8,
      "violations": 0
    },
    "mov": {
      "checked": 2,
      "violations": 0
    },
    "offer_max": {
      "checked": 8,
      "violations": 0
    },
    "par_min": {
      "checked": 24,
      "violations": 0
    },
    "split": {
      "checked": 8,
      "violations": 0
    },
    "storage_max": {
      "checked": 24,
      "violations": 0
    },
    "supplier_capacity": {
      "checked": 2,
      "violations": 0
    },
    "tier_min": {
      "checked": 8,
      "violations": 0
    },
    "tier_single": {
      "checked": 8,
      "violations": 0
    }
  },
  "checks": 103,
  "method": "monolithic_exact",
  "counts": {
    "admitted": 124,
    "input": 124,
    "quarantined": 0
  },
  "drops": [
    {
      "period": 2,
      "supplier_ref": "SUP-001",
      "zone": "Z000"
    },
    {
      "period": 2,
      "supplier_ref": "SUP-003",
      "zone": "Z000"
    }
  ],
  "allocation": [
    {
      "sku": "FNB-CHK-KG",
      "qty": 43,
      "period": 2,
      "supplier_ref": "SUP-001",
      "unit_price_egp": "208.97",
      "line_total_egp": "8985.71",
      "line_total_p": 898571,
      "pay_delay_days": 45,
      "route": "TERMS",
      "category": "FNB"
    },
    {
      "sku": "FNB-EGG-UNIT",
      "qty": 22,
      "period": 2,
      "supplier_ref": "SUP-001",
      "unit_price_egp": "4.65",
      "line_total_egp": "102.3",
      "line_total_p": 10230,
      "pay_delay_days": 60,
      "route": "TERMS",
      "category": "FNB"
    },
    {
      "sku": "FNB-OIL-L",
      "qty": 15,
      "period": 2,
      "supplier_ref": "SUP-001",
      "unit_price_egp": "76.67",
      "line_total_egp": "1150.05",
      "line_total_p": 115005,
      "pay_delay_days": 60,
      "route": "TERMS",
      "category": "FNB"
    },
    {
      "sku": "FNB-RICE-KG",
      "qty": 39,
      "period": 2,
      "supplier_ref": "SUP-001",
      "unit_price_egp": "29.16",
      "line_total_egp": "1137.24",
      "line_total_p": 113724,
      "pay_delay_days": 45,
      "route": "TERMS",
      "category": "FNB"
    },
    {
      "sku": "FNB-TOM-KG",
      "qty": 11,
      "period": 2,
      "supplier_ref": "SUP-003",
      "unit_price_egp": "19.38",
      "line_total_egp": "213.18",
      "line_total_p": 21318,
      "pay_delay_days": 45,
      "route": "TERMS",
      "category": "FNB"
    },
    {
      "sku": "HK-SHEET-UNIT",
      "qty": 18,
      "period": 2,
      "supplier_ref": "SUP-001",
      "unit_price_egp": "300.96",
      "line_total_egp": "5417.28",
      "line_total_p": 541728,
      "pay_delay_days": 0,
      "route": "CASH",
      "category": "HOUSEKEEPING"
    },
    {
      "sku": "HK-SOAP-UNIT",
      "qty": 50,
      "period": 2,
      "supplier_ref": "SUP-001",
      "unit_price_egp": "6.64",
      "line_total_egp": "332",
      "line_total_p": 33200,
      "pay_delay_days": 60,
      "route": "TERMS",
      "category": "HOUSEKEEPING"
    },
    {
      "sku": "HK-TOWEL-UNIT",
      "qty": 11,
      "period": 2,
      "supplier_ref": "SUP-003",
      "unit_price_egp": "221.16",
      "line_total_egp": "2432.76",
      "line_total_p": 243276,
      "pay_delay_days": 60,
      "route": "TERMS",
      "category": "HOUSEKEEPING"
    }
  ]
} as const;
