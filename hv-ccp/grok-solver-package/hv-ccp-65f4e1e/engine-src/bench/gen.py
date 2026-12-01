"""Deterministic synthetic HV network instance generator (fixed seed).

Produces raw records in the hv_plan_v2 profile shape: hotels in zones,
canonical SKUs (EN/AR), supplier master, offers with all-units volume tiers
(HV ProductTierPrice), dual credit/cash prices (HV dual-price engine), N45/N60
terms, lead times, MOQ, approvals, brand rules, budgets, inventory/par levels and
occupancy-driven demand. Synthetic data only, never real hotels or suppliers.
"""
import random

TS = "2026-11-20T09:00:00Z"
SKU_CATALOG = [
    ("FNB-TOM-KG", "FNB", "kg", "Tomatoes", "طماطم", 18),
    ("FNB-RICE-KG", "FNB", "kg", "Egyptian rice", "أرز مصري", 32),
    ("FNB-OIL-L", "FNB", "l", "Sunflower oil", "زيت عباد الشمس", 85),
    ("FNB-EGG-UNIT", "FNB", "unit", "Eggs", "بيض", 5),
    ("FNB-CHK-KG", "FNB", "kg", "Chicken breast", "صدور دجاج", 210),
    ("HK-TOWEL-UNIT", "HOUSEKEEPING", "unit", "Bath towel 600gsm", "فوطة حمام", 240),
    ("HK-SHEET-UNIT", "HOUSEKEEPING", "unit", "Bed sheet king", "ملاية سرير", 380),
    ("HK-SOAP-UNIT", "HOUSEKEEPING", "unit", "Guest soap 30g", "صابون ضيوف", 6),
    ("ST-DET-L", "STEWARDING", "l", "Dishwasher detergent", "منظف غسالة أطباق", 95),
    ("ENG-BULB-UNIT", "ENGINEERING", "unit", "LED bulb 9W", "لمبة ليد", 45),
    ("FO-CARD-UNIT", "FRONT_OFFICE", "unit", "RFID key card", "كارت مفتاح", 22),
    ("FFE-GLASS-UNIT", "FFE_OSE", "unit", "Tumbler glass", "كوب زجاج", 30),
]


def generate(n_hotels=10, n_skus=6, T=4, offers_per_sku=3, n_suppliers=None, hotels_per_zone=10, tiers=True,
             seed=7, moq=True, finance=True, budget_slack="1.35", par_frac=0.25, cash_budget=False, suspend_rate=0.05):
    rnd = random.Random(seed)
    recs = []
    n_suppliers = n_suppliers or max(4, offers_per_sku + 2)
    recs.append({"record_type": "horizon", "horizon_id": "H-2026-12", "periods": T, "period_days": 7,
                 "start_date": "2026-12-01T00:00:00Z", "observed_at": TS})
    recs.append({"record_type": "funder", "funder_id": "FND-1", "rate_bps_annual": 2400, "observed_at": TS})
    skus = SKU_CATALOG[:n_skus]
    for (sku, cat, unit, en, ar, _p) in skus:
        recs.append({"record_type": "sku", "sku": sku, "category": cat, "base_unit": unit, "name_en": en, "name_ar": ar, "observed_at": TS})
    hotels = []
    for i in range(n_hotels):
        h = f"HTL-{i:04d}"
        hotels.append(h)
        rooms = rnd.choice([120, 180, 250, 320, 400])
        recs.append({"record_type": "hotel", "hotel_id": h, "zone": f"Z{i // hotels_per_zone:03d}",
                     "cluster": rnd.choice(["RED_SEA_5S", "CAIRO_5S", "SINAI_4S"]),
                     "hotel_tier": rnd.choice(["CORE", "PREMIER", "COASTAL"]), "cost_of_capital_bps": rnd.choice([1800, 2200, 2700]),
                     "facility_status": "ACTIVE" if (finance and rnd.random() < 0.7) else "NONE",
                     "facility_limit_egp": str(rooms * 400), "observed_at": TS})
    sups = [f"SUP-{j:03d}" for j in range(n_suppliers)]
    total_d = {}
    for h in hotels:
        occ_rooms = [rnd.randint(60, 95) for _ in range(T)]  # occupied-room index (scaled)
        cat_cost = {}
        for (sku, cat, unit, en, ar, p) in skus:
            rate = rnd.randint(2, 8)
            d = [max(1, (o * rate) // 20) for o in occ_rooms]
            total_d[(h, sku)] = sum(d)
            for t in range(T):
                recs.append({"record_type": "demand", "hotel_id": h, "sku": sku, "period": t + 1, "qty": d[t],
                             "qty_p90": d[t] + max(1, d[t] // 6), "source": "FORECAST", "model_version": "demand-ratio-1.0.0", "observed_at": TS})
            par = int(sum(d) / T * par_frac)
            recs.append({"record_type": "inventory", "hotel_id": h, "sku": sku, "opening_qty": par + d[0] + rnd.randint(0, 5),
                         "par_min": par, "storage_max": par + 3 * max(d) + 10, "observed_at": TS})
            cat_cost[cat] = cat_cost.get(cat, 0) + (sum(d) + 0) * p
        for cat, c in sorted(cat_cost.items()):
            from decimal import Decimal
            recs.append({"record_type": "budget", "hotel_id": h, "category": cat,
                         "cap_egp": str((Decimal(c) * Decimal(budget_slack)).quantize(Decimal("1"))), "observed_at": TS})
        if cash_budget:
            for t in range(T):
                recs.append({"record_type": "cash_budget", "hotel_id": h, "period": t + 1, "cap_egp": "20000", "observed_at": TS})
        for s in sups:
            recs.append({"record_type": "approval", "hotel_id": h, "supplier_ref": s,
                         "status": "SUSPENDED" if rnd.random() < suspend_rate else "APPROVED", "observed_at": TS})
    net_d = {}
    for (h, sku), q in total_d.items():
        net_d[sku] = net_d.get(sku, 0) + q
    for s in sups:
        recs.append({"record_type": "supplier", "supplier_ref": s,
                     "capacity_per_period": max(200, sum(net_d.values()) // max(1, n_suppliers // 2) // T + 50),
                     "min_order_value_egp": rnd.choice(["0", "500", "1500"]) if moq else "0",
                     "delivery_fee_egp": rnd.choice(["150", "300", "450"]), "observed_at": TS})
        recs.append({"record_type": "supplier_score", "supplier_ref": s, "on_time_bps": rnd.randint(7000, 9900),
                     "fill_rate_bps": rnd.randint(8500, 10000), "drift_bps": rnd.randint(-50, 300),
                     "penalty_bps": rnd.randint(0, 400), "n_deliveries": rnd.randint(5, 80), "model_version": "reliability-beta-1.0.0", "observed_at": TS})
    oid = 0
    for (sku, cat, unit, en, ar, p) in skus:
        chosen = rnd.sample(sups, min(offers_per_sku, len(sups)))
        for s in chosen:
            oid += 1
            credit = p * rnd.randint(90, 120)  # piastres
            o = {"record_type": "offer", "offer_id": f"OF-{oid:05d}", "supplier_ref": s, "sku": sku,
                 "brand": rnd.choice(["BrandA", "BrandB", "BrandC"]), "terms_code": rnd.choice(["N45", "N60"]),
                 "lead_time_periods": rnd.choice([0, 0, 1]), "min_qty": rnd.choice([1, 1, 5, 10]) if moq else 1,
                 "max_qty_per_period": max(50, net_d[sku] // T), "valid_from_period": 1, "valid_to_period": T, "observed_at": TS}
            o["payment_terms_days"] = 45 if o["terms_code"] == "N45" else 60
            r = rnd.random()
            if r < 0.15:
                o["cash_price_egp"] = _e(credit * 88 // 100)  # cash-only quote
            else:
                o["unit_price_egp"] = _e(credit)
                if finance and r < 0.65:
                    o["cash_price_egp"] = _e(credit * rnd.choice([86, 88, 90, 94]) // 100)
                    if r < 0.3:
                        o["requires_early_payment"] = True
            recs.append(o)
            if tiers and "unit_price_egp" in o:
                for frac, disc in ((0.25, 97), (0.6, 93)):
                    mq = max(2, int(net_d[sku] * frac))
                    t = {"record_type": "offer_tier", "offer_id": o["offer_id"], "min_qty_total": mq,
                         "unit_price_egp": _e(credit * disc // 100), "observed_at": TS}
                    if "cash_price_egp" in o:
                        t["cash_price_egp"] = _e((credit * disc // 100) * 88 // 100)
                    recs.append(t)
    return recs


def _e(p):
    from decimal import Decimal
    from hvccp.canonical import dec_str
    return dec_str(Decimal(p) / 100)
