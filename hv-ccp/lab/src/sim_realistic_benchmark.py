"""Stage 2 simulation harness. Multi-period perishable/retail demand trajectories -> erp_pos_connector.

SCHEMA STATUS (OPEN): FreshRetailNet-50k / InventoryBench column layouts are NOT verified here (no dataset
download, no network). `from_freshretail_row` maps an ASSUMED column layout (store_id, product_id, dt,
sale_amount, stock_hour6_22_cnt). All runs below use SYNTHETIC data generated in that shape. Not real-data evidence.
"""
from __future__ import annotations
import json, random, hashlib, sys
from decimal import Decimal
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from erp_pos_connector import ingest_mixed_payload


def synth_freshretail(n_stores=5, n_products=40, periods=7, seed=7):
    """Rows shaped like an ASSUMED FreshRetailNet layout; sale_amount as exact 3-dp strings."""
    rng = random.Random(seed)
    rows = []
    for s in range(n_stores):
        for p in range(n_products):
            base = rng.uniform(2, 60)
            for t in range(periods):
                amt = max(0.0, base * (1 + 0.3 * rng.uniform(-1, 1)) * (1.4 if t % 7 in (5, 6) else 1.0))
                rows.append({"store_id": f"HTL-{s:04d}", "product_id": f"{'FNB' if p % 3 else 'HK'}-ITEM{p:03d}-{'KG' if p % 3 else 'UNIT'}",
                             "dt": t + 1, "sale_amount": f"{amt:.3f}", "stock_hour6_22_cnt": str(rng.randint(0, 8))})
    return rows


def from_freshretail_row(r):
    return {"sku": r["product_id"], "qty": r["sale_amount"], "period": r["dt"], "stock_on_hand": r["stock_hour6_22_cnt"], "par_level": "2"}


def run(n_stores=5, n_products=40, periods=7, seed=7, now=1_800_000_000.0):
    rows = synth_freshretail(n_stores, n_products, periods, seed)
    by = {}
    for r in rows:
        by.setdefault((r["store_id"], r["dt"]), []).append(from_freshretail_row(r))
    total_in = Decimal(0); total_out = 0; quarantined = 0; recs = 0
    h = hashlib.sha256()
    for (hotel, t), lines in sorted(by.items()):
        res = ingest_mixed_payload({"source": "foodics", "products": lines}, hotel_id=hotel, now=now, period=t)
        recs += len(res.demand_records); quarantined += len(res.quarantined)
        for d in res.demand_records:
            total_out += d["qty"]; h.update(f'{hotel}|{d["sku"]}|{d["period"]}|{d["qty"]}\n'.encode())
        for ln in lines:
            if Decimal(ln["qty"]) > 0:
                total_in += Decimal(ln["qty"])
    # milli-unit exactness: HK units are scale 1, KG scale 1000 -> compare only via recomputed per-line sum
    return {"rows": len(rows), "ingested": recs, "quarantined": quarantined, "milli_total_out": total_out,
            "determinism_sha256": h.hexdigest(), "schema": "ASSUMED-FreshRetailNet-like (UNVERIFIED), synthetic data"}


if __name__ == "__main__":
    print(json.dumps(run(), indent=1))
