#!/usr/bin/env python3
"""Lab-only hardfill benchmark. Base engine files untouched."""
from __future__ import annotations
import json, sys, time, statistics, traceback
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ENGINE = ROOT / "grok-solver-package" / "hv-ccp-65f4e1e" / "engine-src"
sys.path.insert(0, str(ENGINE))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from hvccp.engine import run_decision
from calibrated_gen import generate_calibrated
from g0_metric import build_actual_price_index, compute_delta_quality

RESULTS = Path(__file__).resolve().parents[1] / "results"
RESULTS.mkdir(parents=True, exist_ok=True)
OVERLAY = Path(__file__).resolve().parents[1] / "profiles" / "hv_plan_v2_lab_hardfill.json"


def reviewer(m: dict, status: str, cert: str | None) -> bool:
    if cert != "PASS" and status not in ("OPTIMAL", "OPTIMAL_WITHIN_GAP"):
        return False
    pct, cov = m.get("delta_quality_pct"), m.get("coverage_pct")
    if m.get("baseline_spend_p", 0) <= 0:
        return False
    re_pass = pct is not None and pct >= 3.0 and cov is not None and cov >= 90.0
    return m.get("pass_g0") == re_pass and (m.get("stop_g0") == ((cov is not None and cov < 80.0) or (pct is not None and pct < 1.5)))


def run_one(name: str, **kw) -> dict:
    prof = json.loads(OVERLAY.read_text())
    t0 = time.perf_counter()
    recs = generate_calibrated(
        opening_frac=0.0, par_frac=0.0, capacity_mult=8.0, max_qty_mult=8.0,
        budget_slack="3.0", suspend_rate=0.0, **kw
    )
    t1 = time.perf_counter()
    out = run_decision(recs, prof)
    t_solve = time.perf_counter() - t1
    a = out["artifact"]
    alloc = a.get("allocation") or []
    metric = compute_delta_quality(
        demand_records=[r for r in recs if r.get("record_type") == "demand"],
        allocation=alloc,
        actual_price_index=build_actual_price_index(recs),
        inventory_records=[r for r in recs if r.get("record_type") == "inventory"],
        use_net_of_inventory=True,
    )
    m = {
        "delta_quality_pct": metric.delta_quality_pct,
        "coverage_pct": metric.coverage_pct,
        "baseline_spend_p": metric.baseline_spend_p,
        "solver_spend_p": metric.solver_spend_p,
        "demand_qty_total": metric.demand_qty_total,
        "allocated_qty_total": metric.allocated_qty_total,
        "pass_g0": metric.pass_g0,
        "stop_g0": metric.stop_g0,
    }
    cert = (a.get("certificate") or {}).get("verdict")
    status = a.get("status")
    row = {
        "case": name,
        "status": status,
        "cert": cert,
        "delta_quality_pct": None if m["delta_quality_pct"] is None else round(m["delta_quality_pct"], 4),
        "net_coverage_pct": round(m["coverage_pct"], 4),
        "t_solve_ms": round(t_solve * 1000, 1),
        "g0_pass": m["pass_g0"],
        "reviewer_ok": reviewer(m, status, cert),
        "alloc_lines": len(alloc),
        "n_hotels": kw.get("n_hotels"),
        "n_skus": kw.get("n_skus"),
        "T": kw.get("T"),
        "seed": kw.get("seed"),
    }
    (RESULTS / f"{name}.json").write_text(json.dumps({**row, "metric_full": m, "objective_p": a.get("objective_p")}, indent=2))
    return row


def main():
    cases = [
        ("pilot_1h", dict(n_hotels=1, n_skus=8, T=4, seed=3)),
        ("mid_25h", dict(n_hotels=25, n_skus=12, T=4, seed=42)),
        ("mid_100h", dict(n_hotels=100, n_skus=12, T=3, seed=7)),  # 100 hotels × 12 SKUs
    ]
    rows = []
    times = []
    for name, kw in cases:
        try:
            row = run_one(name, **kw)
            rows.append(row)
            times.append(row["t_solve_ms"])
            print(json.dumps(row), flush=True)
        except Exception as e:
            err = {"case": name, "error": str(e), "trace": traceback.format_exc()}
            (RESULTS / f"{name}.error.json").write_text(json.dumps(err, indent=2))
            rows.append({"case": name, "status": "ERROR", "cert": None, "delta_quality_pct": None,
                         "net_coverage_pct": None, "t_solve_ms": None, "g0_pass": False, "reviewer_ok": False})
            print(json.dumps(rows[-1]), flush=True)

    summary = {
        "cases": rows,
        "p50_ms": statistics.median(times) if times else None,
        "p95_ms": sorted(times)[max(0, int(0.95 * (len(times) - 1)))] if times else None,
        "g0_all_pass": all(r.get("g0_pass") for r in rows),
        "reviewer_all_ok": all(r.get("reviewer_ok") for r in rows),
    }
    (RESULTS / "hardfill_summary.json").write_text(json.dumps(summary, indent=2))
    print(json.dumps(summary), flush=True)


if __name__ == "__main__":
    main()
