"""Synthetic purchase/delivery/consumption history (fixed seed) with Ramadan/high-season
effects, for learning-layer tests and backtests. Synthetic only."""
import random
from decimal import Decimal

from hvccp.canonical import dec_str

MONTHS = [f"2025-{m:02d}" for m in range(1, 13)] + [f"2026-{m:02d}" for m in range(1, 11)]
RAMADAN = {"2025-03", "2026-02", "2026-03"}
HIGH = {"2025-07", "2025-08", "2025-12", "2026-07", "2026-08"}


def price_history(skus, clusters, seed=11, per_month=3):
    rnd = random.Random(seed)
    rows = []
    for (sku, base) in skus:
        for c in clusters:
            lvl = Decimal(base) * Decimal(rnd.choice([95, 100, 108])) / 100
            for i, m in enumerate(MONTHS):
                f = Decimal("1.12") if m in RAMADAN else Decimal("1.06") if m in HIGH else Decimal(1)
                trend = 1 + Decimal(i) / 200
                for _ in range(per_month):
                    noise = Decimal(rnd.randint(-6, 6)) / 100
                    p = (lvl * f * trend * (1 + noise)).quantize(Decimal("0.01"))
                    rows.append({"sku": sku, "cluster": c, "month": m, "unit_price_egp": dec_str(p)})
    return rows


def deliveries(suppliers, seed=12, n=40):
    rnd = random.Random(seed)
    out = []
    for s, ontime_p, fill_p, drift in suppliers:
        for i in range(n):
            q = rnd.randint(10, 200)
            rec = q if rnd.random() < fill_p else q - rnd.randint(1, max(1, q // 5))
            po = Decimal(q * rnd.randint(50, 300))
            inv = po * (1 + Decimal(drift) / 10_000) if rnd.random() < 0.5 else po
            out.append({"supplier_ref": s, "on_time": rnd.random() < ontime_p, "qty_ordered": q, "qty_received": rec,
                        "po_value_egp": dec_str(po), "invoice_value_egp": dec_str(inv.quantize(Decimal("0.01")))})
    return out


def consumption(hotels, skus, seed=13):
    rnd = random.Random(seed)
    out = []
    for h in hotels:
        rooms = rnd.choice([150, 250, 350])
        for (sku, rate) in skus:
            for m in MONTHS[-12:]:
                occ = rooms * 30 * rnd.randint(55, 95) // 100
                out.append({"hotel_id": h, "sku": sku, "month": m, "occupied_rooms": occ,
                            "consumed_qty": int(occ * rate * rnd.randint(90, 110) / 100)})
    return out
