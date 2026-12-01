#!/usr/bin/env python3
from __future__ import annotations
import json, sys, time, statistics, hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ENGINE = ROOT / "grok-solver-package" / "hv-ccp-65f4e1e" / "engine-src"
sys.path.insert(0, str(ENGINE))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from hvccp.engine import run_decision
from hvccp.canonical import sha256_hex
from calibrated_gen import generate_calibrated
from g0_metric import build_actual_price_index, compute_delta_quality
from presolve_descoping import descoped_records

RESULTS = Path(__file__).resolve().parents[1] / "results"
RESULTS.mkdir(exist_ok=True)
OVERLAY = Path(__file__).resolve().parents[1] / "profiles" / "hv_plan_v2_lab_hardfill.json"


def run_case(name, seed, n_hotels, n_skus, T, time_limit):
    prof = json.loads(OVERLAY.read_text())
    so = dict(prof["solver_options"])
    so["time_limit"] = str(time_limit)
    prof["solver_options"] = so
    recs = generate_calibrated(
        n_hotels=n_hotels, n_skus=n_skus, T=T, seed=seed,
        opening_frac=0, par_frac=0, capacity_mult=8, max_qty_mult=8, budget_slack="3.0", suspend_rate=0,
    )
    kept, findings = descoped_records(recs)
    t0 = time.perf_counter()
    out = run_decision(kept, prof)
    ms = (time.perf_counter() - t0) * 1000
    a = out["artifact"]
    alloc = a.get("allocation") or []
    m = compute_delta_quality(
        demand_records=[r for r in kept if r.get("record_type") == "demand"],
        allocation=alloc,
        actual_price_index=build_actual_price_index(kept),
        inventory_records=[r for r in kept if r.get("record_type") == "inventory"],
    )
    row = {
        "case": name, "seed": seed,
        "status": a.get("status"),
        "cert": (a.get("certificate") or {}).get("verdict"),
        "perishable_period_fill_pct": round(m.perishable_period_fill_pct, 4),
        "dry_period_fill_pct": round(m.dry_period_fill_pct, 4),
        "delta_quality_pct": None if m.delta_quality_pct is None else round(m.delta_quality_pct, 4),
        "net_coverage_pct": round(m.coverage_pct, 4),
        "g0_pass": m.pass_g0,
        "t_solve_ms": round(ms, 1),
        "descoped_findings": len(findings),
        "signalBundleHash": a.get("signalBundleHash"),
        "objective_p": a.get("objective_p"),
    }
    (RESULTS / f"{name}_s{seed}.json").write_text(json.dumps(row, indent=2))
    return row


def main():
    pilot_times = []
    mid25_times = []
    mid100_times = []
    rows = []
    hashes = []
    for seed in (3, 11, 42):
        r = run_case("pilot_1h", seed, 1, 8, 4, 5.0)
        rows.append(r); pilot_times.append(r["t_solve_ms"])
        print(json.dumps(r), flush=True)
    # determinism: seed 3 twice
    r_a = run_case("pilot_1h_detA", 3, 1, 8, 4, 5.0)
    r_b = run_case("pilot_1h_detB", 3, 1, 8, 4, 5.0)
    det_match = r_a.get("signalBundleHash") == r_b.get("signalBundleHash") and r_a.get("objective_p") == r_b.get("objective_p")
    for seed in (3, 11, 42):
        r = run_case("mid_25h", seed, 25, 12, 4, 30.0)
        rows.append(r); mid25_times.append(r["t_solve_ms"])
        print(json.dumps(r), flush=True)
    r100 = run_case("mid_100h", 7, 100, 12, 3, 30.0)
    rows.append(r100); mid100_times.append(r100["t_solve_ms"])
    print(json.dumps(r100), flush=True)

    def pctile(xs, p):
        if not xs: return None
        s = sorted(xs)
        return s[min(len(s)-1, max(0, int(round(p/100*(len(s)-1)))))]

    out = {
        "perishable_period_fill_pct": rows[0]["perishable_period_fill_pct"],
        "dry_period_fill_pct": rows[0]["dry_period_fill_pct"],
        "delta_quality_pct": rows[0]["delta_quality_pct"],
        "determinism_hash_match": det_match,
        "pilot_p50_ms": pctile(pilot_times, 50),
        "pilot_p95_ms": pctile(pilot_times, 95),
        "mid25_p50_ms": pctile(mid25_times, 50),
        "mid25_p95_ms": pctile(mid25_times, 95),
        "mid100_p95_ms": pctile(mid100_times, 95),
        "reviewer_ok": all(r.get("cert") == "PASS" for r in rows if r.get("case") != "pilot_1h_detB"),
        "g0_pass_pilot_seeds": all(r.get("g0_pass") for r in rows if r["case"]=="pilot_1h"),
        "rows": rows,
    }
    (RESULTS / "period_fill_summary.json").write_text(json.dumps(out, indent=2))
    print("SUMMARY", json.dumps({k:v for k,v in out.items() if k!="rows"}), flush=True)

if __name__ == "__main__":
    main()
