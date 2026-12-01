"""Learning layer: SEPARATE from the solver. Every output is a frozen, versioned record
(modelVersion + training snapshot hash) that passes through the same three gates and is
hashed into the signal bundle, so any decision replays bit-for-bit without re-running ML.

Implementations are transparent, exact-decimal baselines (cold-start friendly); they are
the incumbents any future ML model must beat in the walk-forward backtest before promotion.
Weights/thresholds marked PLACEHOLDER await owner decisions.
"""
from collections import defaultdict
from decimal import ROUND_CEILING, ROUND_HALF_EVEN, Decimal

from ..canonical import dec_str, sha256_hex

TS = "2026-11-20T09:00:00Z"
SHOULD_COST_VERSION = "should-cost-median-1.0.0"
RELIABILITY_VERSION = "reliability-beta-1.0.0"
DEMAND_VERSION = "demand-ratio-1.0.0"
MIN_OBS = 8                      # PLACEHOLDER: minimum history before a baseline is trusted
PRIOR_ON_TIME = (8, 2)           # Beta prior (architecture doc 11)
PENALTY_WEIGHTS = {"late": 2500, "short": 5000, "drift": 10000}  # bps per unit shortfall; PLACEHOLDER


def _q(vals, p):
    """Nearest-rank quantile on exact Decimals (p in [0,100])."""
    v = sorted(vals)
    k = max(1, -(-len(v) * p // 100))
    return v[int(k) - 1]


def snapshot_hash(rows):
    return sha256_hex(sorted(rows, key=sha256_hex))


def should_cost(history, min_obs=MIN_OBS):
    """history: [{sku, cluster, month 'YYYY-MM', unit_price_egp}] -> price_forecast records.
    Below min_obs for (sku, cluster) falls back to the pooled SKU median across clusters
    (cold start); below min_obs there too -> insufficient_history (no number invented)."""
    snap = snapshot_hash(history)
    by, pooled = defaultdict(list), defaultdict(list)
    for r in history:
        d = Decimal(r["unit_price_egp"])
        by[(r["sku"], r["cluster"])].append(d)
        pooled[r["sku"]].append(d)
    out = []
    keys = sorted(set(by) | {(k, c) for k in pooled for c in {c for (_k, c) in by}})
    for (k, c) in keys:
        vals, src = by.get((k, c), []), "cluster"
        if len(vals) < min_obs:
            vals, src = pooled.get(k, []), "pooled_cold_start"
        rec = {"record_type": "price_forecast", "sku": k, "cluster": c, "n_obs": len(vals),
               "model_version": SHOULD_COST_VERSION, "observed_at": TS}
        if len(vals) < min_obs:
            rec["insufficient_history"] = True
        else:
            rec["insufficient_history"] = False
            rec["p50_egp"] = dec_str(_q(vals, 50).quantize(Decimal("0.01"), ROUND_HALF_EVEN))
            rec["p90_egp"] = dec_str(_q(vals, 90).quantize(Decimal("0.01"), ROUND_HALF_EVEN))
        out.append(rec)
    return out, {"model_version": SHOULD_COST_VERSION, "training_snapshot": snap, "basis": "median/p90 nearest-rank"}


def reliability(deliveries):
    """deliveries: [{supplier_ref, on_time: bool, qty_ordered, qty_received, po_value_egp, invoice_value_egp}]."""
    snap = snapshot_hash(deliveries)
    agg = defaultdict(lambda: {"n": 0, "on": 0, "ord": 0, "rec": 0, "drifts": []})
    for d in deliveries:
        a = agg[d["supplier_ref"]]
        a["n"] += 1
        a["on"] += 1 if d["on_time"] else 0
        a["ord"] += d["qty_ordered"]
        a["rec"] += d["qty_received"]
        po = Decimal(d["po_value_egp"])
        if po > 0:
            a["drifts"].append((Decimal(d["invoice_value_egp"]) - po) * 10_000 / po)
    out = []
    a0, b0 = PRIOR_ON_TIME
    for s, a in sorted(agg.items()):
        on = (a["on"] + a0) * 10_000 // (a["n"] + a0 + b0)
        fill = (a["rec"] * 10_000 + 10 * 9500) // (a["ord"] + 10) if a["ord"] else 9500  # prior: 10 units at 95%
        fill = min(fill, 10_000)
        drift = int(_q(a["drifts"], 50).to_integral_value(ROUND_HALF_EVEN)) if a["drifts"] else 0
        pen = ((10_000 - on) * PENALTY_WEIGHTS["late"] + (10_000 - fill) * PENALTY_WEIGHTS["short"]) // 10_000 \
            + max(drift, 0) * PENALTY_WEIGHTS["drift"] // 10_000
        out.append({"record_type": "supplier_score", "supplier_ref": s, "on_time_bps": on, "fill_rate_bps": fill,
                    "drift_bps": max(-10_000, min(drift, 10_000)), "penalty_bps": min(pen, 5000), "n_deliveries": a["n"],
                    "model_version": RELIABILITY_VERSION, "observed_at": TS})
    return out, {"model_version": RELIABILITY_VERSION, "training_snapshot": snap,
                 "prior_on_time": list(PRIOR_ON_TIME), "penalty_weights": PENALTY_WEIGHTS}


def demand_forecast(history, occupancy_forecast, periods):
    """history: [{hotel_id, sku, month, consumed_qty, occupied_rooms}];
    occupancy_forecast: [{hotel_id, period, occupied_rooms}] -> demand records (p50 + p90).
    Ratio estimator: consumption per occupied room; p90 from the monthly ratio distribution."""
    snap = snapshot_hash(history)
    ratios = defaultdict(list)
    tot = defaultdict(lambda: [0, 0])
    for r in history:
        if r["occupied_rooms"] > 0:
            ratios[(r["hotel_id"], r["sku"])].append(Decimal(r["consumed_qty"]) / Decimal(r["occupied_rooms"]))
            t = tot[(r["hotel_id"], r["sku"])]
            t[0] += r["consumed_qty"]
            t[1] += r["occupied_rooms"]
    occ = {(o["hotel_id"], o["period"]): o["occupied_rooms"] for o in occupancy_forecast}
    out = []
    for (h, k), (c, rooms) in sorted(tot.items()):
        r50 = Decimal(c) / Decimal(rooms)
        r90 = max(_q(ratios[(h, k)], 90), r50)
        for t in range(1, periods + 1):
            if (h, t) not in occ:
                continue  # no occupancy forecast -> no demand invented
            o = Decimal(occ[(h, t)])
            out.append({"record_type": "demand", "hotel_id": h, "sku": k, "period": t,
                        "qty": int((r50 * o).to_integral_value(ROUND_CEILING)),
                        "qty_p90": int((r90 * o).to_integral_value(ROUND_CEILING)),
                        "source": "FORECAST", "model_version": DEMAND_VERSION, "observed_at": TS})
    return out, {"model_version": DEMAND_VERSION, "training_snapshot": snap, "basis": "consumption per occupied room"}


def detect_anomalies(prices, invoices, z_cut=Decimal("3.5"), overrun_bps=500):
    """Robust (median/MAD) price outliers per SKU and invoice-vs-PO overruns (>= 5%, the
    same threshold as HV Virtual Ghost COST_OVERRUN). Returns anomaly dicts (INFERENCE)."""
    out = []
    by = defaultdict(list)
    for p in prices:
        by[p["sku"]].append(p)
    for k, rows in sorted(by.items()):
        vals = [Decimal(r["unit_price_egp"]) for r in rows]
        if len(vals) < 5:
            continue
        med = _q(vals, 50)
        mad = _q([abs(v - med) for v in vals], 50)
        if mad == 0:
            continue
        for r in sorted(rows, key=lambda r: r["ref"]):
            z = (Decimal("0.6745") * (Decimal(r["unit_price_egp"]) - med) / mad)
            if abs(z) > z_cut:
                out.append({"kind": "PRICE_OUTLIER", "ref": r["ref"], "sku": k, "observed_egp": r["unit_price_egp"],
                            "median_egp": dec_str(med), "robust_z": dec_str(z.quantize(Decimal("0.01")))})
    for inv in sorted(invoices, key=lambda r: r["ref"]):
        po, iv = Decimal(inv["po_total_egp"]), Decimal(inv["invoice_total_egp"])
        if po > 0 and (iv - po) * 10_000 / po >= overrun_bps:
            out.append({"kind": "INVOICE_OVERRUN", "ref": inv["ref"], "po_total_egp": dec_str(po),
                        "invoice_total_egp": dec_str(iv), "overrun_bps": int((iv - po) * 10_000 / po)})
    return out


def warm_start_from_artifact(artifact, model_version="warmstart-prev-decision-1.0.0"):
    """Learned warm start: the previous decision's quantities become a frozen MIP start."""
    agg = defaultdict(int)
    for a in artifact.get("allocation", []):
        agg[(a["hotel_id"], a["offer_id"], a["period"])] += a["qty"]
    return [{"record_type": "warm_start", "hotel_id": h, "offer_id": o, "period": t, "qty": q,
             "model_version": model_version, "observed_at": TS} for (h, o, t), q in sorted(agg.items())]


def backtest_should_cost(history, months, min_obs=MIN_OBS, candidate=None):
    """Walk-forward: for each test month, fit on strictly earlier months, compare p50 with the
    month's actual median. Returns MAPE in bps (exact) for incumbent and optional candidate."""
    def mape(fn):
        errs = []
        for m in months:
            train = [r for r in history if r["month"] < m]
            test = defaultdict(list)
            for r in history:
                if r["month"] == m:
                    test[(r["sku"], r["cluster"])].append(Decimal(r["unit_price_egp"]))
            recs, _ = fn(train, min_obs)
            f = {(r["sku"], r["cluster"]): r for r in recs}
            for key, vals in sorted(test.items()):
                r = f.get(key)
                if r is None or r.get("insufficient_history"):
                    continue
                act = _q(vals, 50)
                errs.append(abs(Decimal(r["p50_egp"]) - act) * 10_000 / act)
        return int((sum(errs) / len(errs)).to_integral_value()) if errs else None, len(errs)
    inc = mape(should_cost)
    res = {"incumbent_mape_bps": inc[0], "n_forecasts": inc[1]}
    if candidate is not None:
        cand = mape(candidate)
        res.update({"candidate_mape_bps": cand[0], "candidate_n": cand[1],
                    "candidate_no_regression": cand[0] is not None and inc[0] is not None and cand[0] <= inc[0]})
    return res


def promote(ledger, model_id, backtest, feasibility_regressions, approver):
    """Promotion needs: no forecast-error regression, zero feasibility regressions, named human."""
    if not backtest.get("candidate_no_regression"):
        raise ValueError("backtest shows regression; promotion refused")
    if feasibility_regressions:
        raise ValueError(f"{feasibility_regressions} feasibility regressions; promotion refused")
    if not approver or approver == "system" or approver.startswith("agent:"):
        raise ValueError("promotion requires a named human approver")
    return ledger.append("MODEL_PROMOTED", "promote:" + model_id, {"model_id": model_id, "backtest": backtest},
                         actor="human:" + approver)
