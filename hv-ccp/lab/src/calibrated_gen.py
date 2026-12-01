"""Fork of bench.gen for G0 lab calibration (isolated).

Goals:
- Realistic Egyptian resort envelopes (N45/N60, dual prices, F&B seasonality)
- Feasible coverage >= 90% of *net* purchase need (after inventory)
- PASS certificates with measurable Δ_quality >= 3% under imperfect baseline

Does not modify engine-src/bench/gen.py.
"""
from __future__ import annotations

import random
from decimal import Decimal

# Reuse catalog + helpers from engine generator
import sys
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[2] / "grok-solver-package" / "hv-ccp-65f4e1e" / "engine-src"
sys.path.insert(0, str(ENGINE))

from bench.gen import SKU_CATALOG, _e  # noqa: E402

TS = "2026-12-01T09:00:00Z"


def generate_calibrated(
    n_hotels: int = 1,
    n_skus: int = 8,
    T: int = 4,
    offers_per_sku: int = 4,
    n_suppliers: int | None = None,
    seed: int = 7,
    *,
    # calibration knobs
    opening_frac: float = 0.05,  # low stock so purchase need ≈ demand
    par_frac: float = 0.05,
    capacity_mult: float = 3.0,
    max_qty_mult: float = 2.5,
    budget_slack: str = "1.6",
    suspend_rate: float = 0.0,
    finance: bool = True,
    seasonality: bool = True,
    ramadan_periods: tuple[int, ...] = (2, 3),
):
    """Synthetic Egyptian hospitality instance tuned for feasible high coverage."""
    rnd = random.Random(seed)
    recs: list[dict] = []
    n_suppliers = n_suppliers or max(5, offers_per_sku + 2)
    recs.append({
        "record_type": "horizon",
        "horizon_id": "H-LAB-CAL",
        "periods": T,
        "period_days": 7,
        "start_date": "2026-12-01T00:00:00Z",
        "observed_at": TS,
    })
    recs.append({
        "record_type": "funder",
        "funder_id": "FND-1",
        "rate_bps_annual": 2400,
        "observed_at": TS,
    })

    skus = SKU_CATALOG[:n_skus]
    for (sku, cat, unit, en, ar, _p) in skus:
        recs.append({
            "record_type": "sku",
            "sku": sku,
            "category": cat,
            "base_unit": unit,
            "name_en": en,
            "name_ar": ar,
            "observed_at": TS,
        })

    hotels = []
    for i in range(n_hotels):
        h = f"HTL-{i:04d}"
        hotels.append(h)
        rooms = rnd.choice([180, 250, 320, 400, 500])  # resort-scale
        facility = "ACTIVE" if (finance and rnd.random() < 0.85) else "NONE"
        recs.append({
            "record_type": "hotel",
            "hotel_id": h,
            "zone": f"Z{i // 10:03d}",
            "cluster": rnd.choice(["RED_SEA_5S", "CAIRO_5S", "SINAI_4S", "NORTH_COAST_5S"]),
            "hotel_tier": rnd.choice(["CORE", "PREMIER", "COASTAL"]),
            "cost_of_capital_bps": rnd.choice([1800, 2200, 2700]),
            "facility_status": facility,
            "facility_limit_egp": str(rooms * 800),
            "observed_at": TS,
        })

    sups = [f"SUP-{j:03d}" for j in range(n_suppliers)]
    total_d: dict[tuple[str, str], int] = {}
    net_d: dict[str, int] = {}

    for h in hotels:
        occ = [rnd.randint(70, 98) for _ in range(T)]
        cat_cost: dict[str, float] = {}
        for (sku, cat, unit, en, ar, p) in skus:
            rate = rnd.randint(3, 10)
            d = [max(2, (o * rate) // 18) for o in occ]
            if seasonality and cat == "FNB":
                for ti in range(T):
                    if (ti + 1) in ramadan_periods:
                        d[ti] = int(d[ti] * 1.4) + 2
            total_d[(h, sku)] = sum(d)
            net_d[sku] = net_d.get(sku, 0) + sum(d)
            for t in range(T):
                recs.append({
                    "record_type": "demand",
                    "hotel_id": h,
                    "sku": sku,
                    "period": t + 1,
                    "qty": d[t],
                    "qty_p90": d[t] + max(1, d[t] // 5),
                    "source": "FORECAST",
                    "model_version": "lab-cal-1.0.0",
                    "observed_at": TS,
                })
            avg = sum(d) / T
            par = max(0, int(avg * par_frac))
            opening = max(0, int(avg * opening_frac))
            # Perishable FNB (fresh): shelf_life_periods=1 → storage_max=0 forces receipts_t=demand_t
            perishable = cat == "FNB" and any(x in sku for x in ("TOM", "CHK", "EGG", "OIL"))
            if perishable:
                storage_max = 0  # lo=hi=cum → exact period match, zero carry
                shelf = 1
            else:
                storage_max = max(opening + 3 * max(d) + 20, 50)
                shelf = 4
            recs.append({
                "record_type": "inventory",
                "hotel_id": h,
                "sku": sku,
                "opening_qty": opening,
                "par_min": par,
                "storage_max": storage_max,
                "observed_at": TS,
            })
            # lab metadata (ignored by CCP gates if unknown fields stripped — keep on sku side via notes in demand)
            # attach shelf on a parallel lab-only list via demand source tag
            for t_i in range(T):
                pass  # shelf encoded in storage_max policy above
            cat_cost[cat] = cat_cost.get(cat, 0) + sum(d) * p

        for cat, c in sorted(cat_cost.items()):
            recs.append({
                "record_type": "budget",
                "hotel_id": h,
                "category": cat,
                "cap_egp": str((Decimal(c) * Decimal(budget_slack)).quantize(Decimal("1"))),
                "observed_at": TS,
            })
        for s in sups:
            recs.append({
                "record_type": "approval",
                "hotel_id": h,
                "supplier_ref": s,
                "status": "SUSPENDED" if rnd.random() < suspend_rate else "APPROVED",
                "observed_at": TS,
            })

    # Generous capacity relative to network demand
    base_cap = max(100, int(sum(net_d.values()) / max(1, T) / max(1, n_suppliers // 2) * capacity_mult))
    for s in sups:
        recs.append({
            "record_type": "supplier",
            "supplier_ref": s,
            "capacity_per_period": base_cap + rnd.randint(0, 50),
            "min_order_value_egp": "0",
            "delivery_fee_egp": rnd.choice(["100", "200", "350"]),
            "observed_at": TS,
        })
        recs.append({
            "record_type": "supplier_score",
            "supplier_ref": s,
            "on_time_bps": rnd.randint(8000, 9900),
            "fill_rate_bps": rnd.randint(9000, 10000),
            "drift_bps": rnd.randint(-30, 200),
            "penalty_bps": rnd.randint(0, 200),
            "n_deliveries": rnd.randint(10, 100),
            "model_version": "reliability-beta-1.0.0",
            "observed_at": TS,
        })

    oid = 0
    for (sku, cat, unit, en, ar, p) in skus:
        chosen = rnd.sample(sups, min(offers_per_sku, len(sups)))
        for s in chosen:
            oid += 1
            credit = p * rnd.randint(95, 125)  # piastres-ish via gen convention
            # price in piastres then to egp string via _e
            terms = rnd.choice(["N45", "N45", "N60", "NET_30"])
            pay_days = {"N45": 45, "N60": 60, "NET_30": 30, "NET_60": 60}.get(terms, 45)
            max_q = max(80, int((net_d[sku] / max(1, T)) * max_qty_mult))
            o = {
                "record_type": "offer",
                "offer_id": f"OF-{oid:05d}",
                "supplier_ref": s,
                "sku": sku,
                "brand": rnd.choice(["BrandA", "BrandB", "BrandC", "LocalCo"]),
                "terms_code": terms,
                "payment_terms_days": pay_days,
                "lead_time_periods": 0,
                "min_qty": 1,
                "max_qty_per_period": max(max_q, int(net_d[sku] * 1.5)),
                "valid_from_period": 1,
                "valid_to_period": T,
                "observed_at": TS,
            }
            r = rnd.random()
            if r < 0.1:
                o["cash_price_egp"] = _e(credit * 88 // 100)
            else:
                o["unit_price_egp"] = _e(credit)
                if finance and r < 0.7:
                    o["cash_price_egp"] = _e(credit * rnd.choice([86, 88, 90, 92]) // 100)
                    if r < 0.25:
                        o["requires_early_payment"] = True
                        o["supplier_confirmed_conversion"] = True
            recs.append(o)
            if "unit_price_egp" in o:
                for frac, disc in ((0.2, 97), (0.5, 94)):
                    mq = max(2, int(net_d[sku] * frac / max(1, n_hotels)))
                    t = {
                        "record_type": "offer_tier",
                        "offer_id": o["offer_id"],
                        "min_qty_total": mq,
                        "unit_price_egp": _e(credit * disc // 100),
                        "observed_at": TS,
                    }
                    if "cash_price_egp" in o:
                        t["cash_price_egp"] = _e((credit * disc // 100) * 88 // 100)
                    recs.append(t)
    return recs
