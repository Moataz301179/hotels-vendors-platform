#!/usr/bin/env python3
"""Generate the per-item competition view from the recorded solver run.

Reads the recorded run artifact and its input records, and writes
components/marketing/solver-demo-competition.ts.

Every number on the frame is taken from the run. The acceptance test is
asserted here, not in the browser: for each item the winning plan line's unit
price must equal the price of the winning offer at the tier its pooled awarded
quantity falls in, and every offer that is cheaper than the winner at that
quantity must carry a reason drawn from the input records.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
RUN = ROOT / "docs/evidence/solver-demo/hero_solver_seed42_20261205.json"
INPUT = ROOT / "docs/evidence/solver-demo/hero_solver_seed42_20261205.input.jsonl"
OUT = ROOT / "components/marketing/solver-demo-competition.ts"

REASON = {
    "not_approved": {"en": "Not an approved supplier", "ar": "مورد غير معتمد"},
    "min_order_value": {"en": "Supplier minimum order value not met", "ar": "لم يبلغ حد أدنى قيمة الطلب لدى المورد"},
    "no_tier": {"en": "No tier at this quantity", "ar": "لا شريحة سعرية عند هذه الكمية"},
    "delivery_fee": {"en": "Cheaper per unit, lost on the delivered total", "ar": "أرخص للوحدة، وخسر عند إجمالي التوريد"},
}


def main():
    run = json.loads(RUN.read_text())
    alloc = run["artifact"]["allocation"]
    recs = [json.loads(line) for line in INPUT.read_text().splitlines() if line.strip()]
    offers = {r["offer_id"]: r for r in recs if r["record_type"] == "offer"}
    skus = {r["sku"]: r for r in recs if r["record_type"] == "sku"}
    suppliers = {r["supplier_ref"]: r for r in recs if r["record_type"] == "supplier"}
    approval = {r["supplier_ref"]: r["status"] for r in recs if r["record_type"] == "approval"}
    tiers = {}
    for r in recs:
        if r["record_type"] == "offer_tier":
            tiers.setdefault(r["offer_id"], []).append(r)

    fee = {s: float(v["delivery_fee_egp"]) for s, v in suppliers.items()}
    delivering = {line["supplier_ref"] for line in alloc}

    pooled = {}
    for line in alloc:
        pooled[line["offer_id"]] = pooled.get(line["offer_id"], 0) + line["qty"]

    def price_at(offer_id, qty):
        """Price of an offer at a quantity, on the engine's pooled tier rule."""
        ts = sorted(tiers.get(offer_id, []), key=lambda t: float(t["min_qty_total"]))
        if not ts:
            cash = offers[offer_id].get("cash_price_egp")
            unit = offers[offer_id].get("unit_price_egp")
            value = cash if cash is not None else unit
            return (float(value), 0) if value is not None else (None, None)
        chosen = None
        for t in ts:
            if qty >= float(t["min_qty_total"]):
                chosen = t
        if chosen is None:
            return (None, None)
        return (float(chosen["unit_price_egp"]), int(float(chosen["min_qty_total"])))

    items = []
    for sku in sorted({o["sku"] for o in offers.values()}):
        lines = [l for l in alloc if l["sku"] == sku]
        assert lines, f"{sku} has offers but no plan line"
        line = lines[0]
        winner_offer = line["offer_id"]
        winner_unit = float(line["unit_price_egp"])
        winner_price, winner_tier = price_at(winner_offer, pooled[winner_offer])
        assert winner_price is not None, f"{sku}: winning offer has no price at its pooled quantity"
        assert abs(winner_price - winner_unit) < 1e-9, (
            f"{sku}: plan line {winner_unit} does not equal the winning offer price {winner_price}"
        )

        rows = []
        for o in sorted((o for o in offers.values() if o["sku"] == sku), key=lambda o: o["supplier_ref"]):
            qty = pooled.get(o["offer_id"], line["qty"])
            price, tier_min = price_at(o["offer_id"], qty)
            reason = None
            if approval.get(o["supplier_ref"]) != "APPROVED":
                reason = "not_approved"
            elif price is None:
                reason = "no_tier"
            elif price * qty < float(suppliers[o["supplier_ref"]]["min_order_value_egp"]):
                reason = "min_order_value"
            elif price > winner_unit + 1e-9:
                reason = None  # more expensive at the same quantity: lost on price, no reason needed
            elif o["supplier_ref"] not in delivering and fee[o["supplier_ref"]] > (winner_unit - price) * qty:
                reason = "delivery_fee"
            if price is not None and price < winner_unit - 1e-9:
                assert reason, f"{sku}: {o['offer_id']} is cheaper ({price} < {winner_unit}) with no stated reason"
            rows.append({
                "supplier": o["supplier_ref"],
                "unit": price,
                "tierMin": tier_min,
                "deliveryFee": fee[o["supplier_ref"]],
                "won": o["offer_id"] == winner_offer,
                "reason": reason,
            })
        rows.sort(key=lambda r: (r["unit"] if r["unit"] is not None else 9e9))
        items.append({
            "sku": sku,
            "nameEn": skus[sku]["name_en"],
            "nameAr": skus[sku]["name_ar"],
            "qty": line["qty"],
            "unit": winner_unit,
            "lineTotal": float(line["line_total_egp"]),
            "supplier": line["supplier_ref"],
            "tierMin": winner_tier,
            "deliveryFee": fee[line["supplier_ref"]],
            "offers": rows,
        })

    counts = {}
    for r in recs:
        counts[r["record_type"]] = counts.get(r["record_type"], 0) + 1
    total = sum(counts.values())
    admitted = run["bundle"]["counts"]["admitted"]
    assert total == admitted, f"breakdown sums to {total}, bundle says {admitted} admitted"
    breakdown = [{"type": k, "count": v} for k, v in sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))]

    body = json.dumps(items, ensure_ascii=False, indent=2)
    OUT.write_text(
        "// Generated by scripts/evidence/gen-solver-competition.py from the recorded run.\n"
        "// Do not edit by hand. Regenerate instead.\n\n"
        "export type CompetitionOffer = {\n"
        "  supplier: string;\n  unit: number | null;\n  tierMin: number | null;\n"
        "  won: boolean;\n  deliveryFee: number;\n  reason: \"not_approved\" | \"min_order_value\" | \"no_tier\" | \"delivery_fee\" | null;\n};\n\n"
        "export type CompetitionItem = {\n"
        "  sku: string;\n  nameEn: string;\n  nameAr: string;\n  qty: number;\n"
        "  unit: number;\n  lineTotal: number;\n  supplier: string;\n  tierMin: number | null;\n  deliveryFee: number;\n"
        "  offers: CompetitionOffer[];\n};\n\n"
        "export const COMPETITION_REASONS: Record<string, { en: string; ar: string }> = "
        + json.dumps(REASON, ensure_ascii=False, indent=2) + ";\n\n"
        "export const SOLVER_DEMO_COMPETITION: CompetitionItem[] = " + body + ";\n\n"
        "export const RECORD_BREAKDOWN: { type: string; count: number }[] = "
        + json.dumps(breakdown, ensure_ascii=False, indent=2) + ";\n\n"
        "export const RECORD_TOTAL = " + str(admitted) + ";\n"
    )
    total = sum(i["lineTotal"] for i in items)
    print(f"items={len(items)} records={total} written={OUT.relative_to(ROOT)}")
    for i in items:
        losers = ", ".join(f"{r['supplier']}@{r['unit']} fee{r['deliveryFee']:.0f}({r['reason'] or 'price'})" for r in i["offers"] if not r["won"])
        print(f"  {i['sku']}: winner {i['supplier']}@{i['unit']} tier>={i['tierMin']} | in: {losers}")


if __name__ == "__main__":
    main()
