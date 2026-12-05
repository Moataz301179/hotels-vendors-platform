#!/usr/bin/env python3
"""Generate components/marketing/solver-demo-run.ts from a recorded hvccp engine run.

Inputs (committed alongside this script):
  docs/evidence/solver-demo/hero_solver_seed42_20261205.json       decide --out artifact
  docs/evidence/solver-demo/hero_solver_seed42_20261205.input.jsonl the records fed to the engine

Every number on the homepage solver section comes from those two files. The assertions below
refuse to write the module if the run is not the certified one this section was built from,
so a wrong or partial run cannot reach the page.
"""
import collections
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
EVID = ROOT / "docs" / "evidence" / "solver-demo"
RUN = EVID / "hero_solver_seed42_20261205.json"
INPUT = EVID / "hero_solver_seed42_20261205.input.jsonl"
OUT = ROOT / "components" / "marketing" / "solver-demo-run.ts"

run = json.loads(RUN.read_text())
a = run["artifact"]
c = a["certificate"]
b = run["bundle"]
records = [json.loads(line) for line in INPUT.read_text().splitlines() if line.strip()]
R = collections.defaultdict(list)
for r in records:
    R[r["record_type"]].append(r)

demand = collections.defaultdict(dict)
for r in R["demand"]:
    demand[r["sku"]][r["period"]] = r["qty"]
inventory = {r["sku"]: r for r in R["inventory"]}
# Plain product names for the eight SKU codes in this scenario. Each is a direct reading of the
# code itself (FNB-CHK = chicken, HK-SHEET = bed sheets, ...), so nothing here is invented.
PRODUCT_NAMES = {
    "FNB-CHK-KG": ("Chicken", "دجاج"),
    "FNB-EGG-UNIT": ("Eggs", "بيض"),
    "FNB-OIL-L": ("Sunflower oil", "زيت عباد الشمس"),
    "FNB-RICE-KG": ("Rice", "أرز"),
    "FNB-TOM-KG": ("Tomatoes", "طماطم"),
    "HK-SHEET-UNIT": ("Bed sheets", "ملاءات أسرّة"),
    "HK-SOAP-UNIT": ("Soap", "صابون"),
    "HK-TOWEL-UNIT": ("Towels", "مناشف"),
}

request = [
    {
        "sku": s,
        "nameEn": PRODUCT_NAMES[s][0],
        "nameAr": PRODUCT_NAMES[s][1],
        "demand": [demand[s].get(p, 0) for p in (1, 2, 3)],
        "demandTotal": sum(demand[s].get(p, 0) for p in (1, 2, 3)),
        "opening": inventory[s]["opening_qty"],
        "parMin": inventory[s]["par_min"],
        "storageMax": inventory[s]["storage_max"],
    }
    for s in sorted(demand)
]

budgets = [{"category": r["category"], "capEgp": r["cap_egp"]} for r in R["budget"]]



by_supplier = collections.defaultdict(list)
for o in R["offer"]:
    by_supplier[o["supplier_ref"]].append(o)
awarded = collections.defaultdict(lambda: {"lines": 0, "totalP": 0})
for line in a["allocation"]:
    awarded[line["supplier_ref"]]["lines"] += 1
    awarded[line["supplier_ref"]]["totalP"] += line["line_total_p"]
suppliers = []
for s in sorted(by_supplier):
    prices = [float(o["unit_price_egp"]) for o in by_supplier[s] if o.get("unit_price_egp")]
    suppliers.append(
        {
            "supplierRef": s,
            "offerCount": len(by_supplier[s]),
            "priceMinEgp": f"{min(prices):.2f}" if prices else None,
            "priceMaxEgp": f"{max(prices):.2f}" if prices else None,
            "awardedLines": awarded[s]["lines"],
            "awardedTotalEgp": f"{awarded[s]['totalP'] / 100:.2f}",
            "penaltyBps": next((r["penalty_bps"] for r in R["supplier_score"] if r["supplier_ref"] == s), None),
        }
    )

out = {
    "source": "hvccp engine run, gen --hotels 1 --skus 8 --periods 3 --seed 42 then decide --mode exact",
    "objectiveEgp": a["objective_egp"],
    "objectiveP": a["objective_p"],
    "nominalSpendEgp": a["nominal_spend_egp"],
    "explanation": a["explanation"],
    "certificate": {
        k: c.get(k)
        for k in (
            "schema",
            "verdict",
            "gap",
            "bound_p",
            "objective_claimed_p",
            "objective_recomputed_p",
            "objective_match",
            "violation_count",
        )
    },
    "checks": sum(v.get("checked", 0) for v in c["families"].values()),
    "method": a["diagnostics"].get("method"),
    "counts": b.get("counts"),
    "offerCount": len(R["offer"]),
    "tierCount": len(R["offer_tier"]),
    "request": request,
    "budgets": budgets,
    "suppliers": suppliers,
    "allocation": [
        {
            "nameEn": PRODUCT_NAMES[line["sku"]][0],
            "nameAr": PRODUCT_NAMES[line["sku"]][1],
            **{
                k: line.get(k)
                for k in (
                    "sku",
                    "qty",
                    "period",
                    "supplier_ref",
                    "unit_price_egp",
                    "line_total_egp",
                    "line_total_p",
                    "pay_delay_days",
                )
            },
        }
        for line in a["allocation"]
    ],
}

assert out["checks"] == 103, out["checks"]
assert out["certificate"]["verdict"] == "PASS"
assert out["certificate"]["gap"] == "0.000000"
assert out["certificate"]["objective_match"] is True
assert out["certificate"]["bound_p"] == out["certificate"]["objective_claimed_p"] == out["certificate"]["objective_recomputed_p"]
assert out["counts"]["admitted"] == out["counts"]["input"] == 124, out["counts"]
assert out["counts"]["quarantined"] == 0
assert len(out["allocation"]) == 8
assert len(out["request"]) == 8 and len(out["budgets"]) == 2 and len(out["suppliers"]) == 5
assert all(r["nameEn"] and r["nameAr"] for r in out["request"])
assert all(line["nameEn"] and line["nameAr"] for line in out["allocation"])
assert set(PRODUCT_NAMES) == {r["sku"] for r in out["request"]}, "every SKU needs a product name"
assert sum(x["line_total_p"] for x in out["allocation"]) == int(round(float(out["nominalSpendEgp"]) * 100))
for line in out["allocation"]:
    assert line["line_total_p"] == int(round(float(line["unit_price_egp"]) * 100)) * line["qty"], line

OUT.write_text(
    "// Generated by scripts/evidence/gen-solver-demo-run.py from the recorded hvccp engine run; do not hand-edit numbers.\n"
    "export const SOLVER_DEMO_RUN = " + json.dumps(out, ensure_ascii=False, indent=1) + " as const;\n",
    encoding="utf-8",
)
print("wrote", OUT, "lines", len(out["allocation"]), "checks", out["checks"], "counts", out["counts"])
