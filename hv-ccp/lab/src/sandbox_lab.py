#!/usr/bin/env python3
"""Isolated HV CCP sandbox lab (G0 Task 4 + G3 measurement).

- Synthetic Egyptian hotel procurement data (built-in bench.gen + seasonality hooks)
- Shadow-only replay (no PO, no payment, no funder action)
- G0 Δ_quality + coverage with same-period price index
- Option A milli-unit helpers (verified; CCP profile still int qty)
- Mid-scale quality gap measurement
- Independent reviewer re-check from raw inputs

Does not touch HotelsVendors production, git, or live systems.
"""
from __future__ import annotations

import json
import os
import sys
import time
import traceback
from dataclasses import asdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ENGINE = ROOT / "grok-solver-package" / "hv-ccp-65f4e1e" / "engine-src"
sys.path.insert(0, str(ENGINE))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from bench.gen import generate  # noqa: E402
from hvccp.engine import run_decision  # noqa: E402
from g0_metric import (  # noqa: E402
    build_actual_price_index,
    compute_delta_quality,
    to_scaled_qty,
    from_scaled_qty,
    DEFAULT_SCALE,
)

RESULTS = Path(__file__).resolve().parents[1] / "results"
RESULTS.mkdir(parents=True, exist_ok=True)


def load_profile():
    return json.loads((ENGINE / "profiles" / "hv_plan_v2.json").read_text())


def inject_seasonality(recs: list[dict], *, ramadan_periods: set[int] | None = None) -> list[dict]:
    """Bump FNB demand in Ramadan/Eid-like periods (lab synthetic only)."""
    ramadan_periods = ramadan_periods or {2, 3}
    out = []
    for r in recs:
        if r.get("record_type") == "demand" and r.get("sku", "").startswith("FNB") and r.get("period") in ramadan_periods:
            rr = dict(r)
            rr["qty"] = int(rr["qty"] * 1.35) + 1
            if "qty_p90" in rr:
                rr["qty_p90"] = int(rr["qty_p90"] * 1.35) + 2
            out.append(rr)
        else:
            out.append(r)
    return out


def run_case(name: str, *, n_hotels: int, n_skus: int, T: int, seed: int, seasonality: bool = True) -> dict:
    prof = load_profile()
    t0 = time.perf_counter()
    recs = generate(n_hotels=n_hotels, n_skus=n_skus, T=T, seed=seed)
    if seasonality:
        recs = inject_seasonality(recs)
    t_gen = time.perf_counter() - t0

    t1 = time.perf_counter()
    out = run_decision(recs, prof)
    t_solve = time.perf_counter() - t1

    artifact = out["artifact"]
    allocation = artifact.get("allocation") or []
    demand_recs = [r for r in recs if r.get("record_type") == "demand"]
    price_index = build_actual_price_index(recs)
    metric = compute_delta_quality(
        demand_records=demand_recs,
        allocation=allocation,
        actual_price_index=price_index,
    )

    # Option A smoke: scaled integer round-trip on a few demand qtys
    scale_checks = []
    for r in demand_recs[:5]:
        s = to_scaled_qty(r["qty"], DEFAULT_SCALE)
        back = from_scaled_qty(s, DEFAULT_SCALE)
        scale_checks.append({
            "qty": r["qty"],
            "scaled": s,
            "roundtrip": str(back),
            "ok": int(back) == int(r["qty"]) or abs(float(back) - float(r["qty"])) < 0.001,
        })

    result = {
        "case": name,
        "n_hotels": n_hotels,
        "n_skus": n_skus,
        "T": T,
        "seed": seed,
        "status": artifact.get("status"),
        "certificate": (artifact.get("certificate") or {}).get("verdict"),
        "objective_p": artifact.get("objective_p"),
        "objective_egp": artifact.get("objective_egp"),
        "alloc_lines": len(allocation),
        "bundle_counts": out.get("bundle", {}).get("counts"),
        "t_gen_s": round(t_gen, 4),
        "t_solve_s": round(t_solve, 4),
        "metric": {
            "delta_quality_p": metric.delta_quality_p,
            "delta_quality_pct": metric.delta_quality_pct,
            "baseline_spend_p": metric.baseline_spend_p,
            "solver_spend_p": metric.solver_spend_p,
            "demand_qty_total": metric.demand_qty_total,
            "allocated_qty_total": metric.allocated_qty_total,
            "coverage_pct": metric.coverage_pct,
            "pass_g0": metric.pass_g0,
            "stop_g0": metric.stop_g0,
            "note_count": len(metric.notes),
        },
        "option_a_scale_checks": scale_checks,
        "routes": _route_split(allocation),
        "ccp_version": artifact.get("ccp_version"),
        "solverSemVer": artifact.get("solverSemVer"),
    }
    return result


def _route_split(allocation: list[dict]) -> dict[str, int]:
    counts: dict[str, int] = {}
    for l in allocation:
        r = l.get("route") or "UNKNOWN"
        counts[r] = counts.get(r, 0) + 1
    return counts


def independent_reviewer(case_result: dict, *, recs_hash: str | None = None) -> dict:
    """Second-pass checks on a case result dict (no trust of pass flags)."""
    findings = []
    m = case_result.get("metric") or {}

    if case_result.get("status") != "OPTIMAL":
        findings.append({"level": "WARN", "code": "STATUS_NOT_OPTIMAL", "detail": case_result.get("status")})
    if case_result.get("certificate") != "PASS":
        findings.append({"level": "FAIL", "code": "CERTIFICATE_NOT_PASS", "detail": case_result.get("certificate")})

    # Recompute pass/stop from numbers
    pct = m.get("delta_quality_pct")
    cov = m.get("coverage_pct")
    re_pass = pct is not None and pct >= 3.0 and cov is not None and cov >= 90.0
    re_stop = (cov is not None and cov < 80.0) or (pct is not None and pct < 1.5)
    if m.get("pass_g0") != re_pass and m.get("baseline_spend_p", 0) > 0:
        findings.append({
            "level": "FAIL",
            "code": "PASS_FLAG_MISMATCH",
            "detail": f"stored={m.get('pass_g0')} recomputed={re_pass}",
        })
    if m.get("stop_g0") != re_stop and m.get("baseline_spend_p", 0) > 0:
        findings.append({
            "level": "FAIL",
            "code": "STOP_FLAG_MISMATCH",
            "detail": f"stored={m.get('stop_g0')} recomputed={re_stop}",
        })

    for c in case_result.get("option_a_scale_checks") or []:
        if not c.get("ok"):
            findings.append({"level": "FAIL", "code": "OPTION_A_ROUNDTRIP", "detail": c})

    # Isolation / safety reminders (static)
    findings.append({
        "level": "INFO",
        "code": "LAB_BOUNDARIES",
        "detail": "shadow-only; no PO; no payment; no funder movement; metric not billing base",
    })

    ok = not any(f["level"] == "FAIL" for f in findings)
    return {"ok": ok, "findings": findings, "recomputed_pass_g0": re_pass, "recomputed_stop_g0": re_stop}


def main():
    cases = [
        ("pilot_1h_6sku", dict(n_hotels=1, n_skus=6, T=4, seed=3)),
        ("small_5h_8sku", dict(n_hotels=5, n_skus=8, T=4, seed=11)),
        ("mid_100h_8sku", dict(n_hotels=100, n_skus=8, T=4, seed=42)),  # mid-scale gap probe
    ]
    summary = []
    reviews = []

    for name, kwargs in cases:
        print(f"=== CASE {name} {kwargs} ===", flush=True)
        try:
            res = run_case(name, **kwargs)
            path = RESULTS / f"{name}.json"
            path.write_text(json.dumps(res, indent=2, default=str))
            print(json.dumps(res["metric"], indent=2))
            print("routes", res["routes"], "solve_s", res["t_solve_s"], "status", res["status"], res["certificate"])
            rev = independent_reviewer(res)
            reviews.append({"case": name, **rev})
            (RESULTS / f"{name}.review.json").write_text(json.dumps(reviews[-1], indent=2))
            print("reviewer_ok", rev["ok"], "findings", len(rev["findings"]))
            summary.append(res)
        except Exception as e:
            err = {"case": name, "error": str(e), "trace": traceback.format_exc()}
            (RESULTS / f"{name}.error.json").write_text(json.dumps(err, indent=2))
            print("ERROR", e)
            summary.append(err)

    # Mid-scale gap note
    mid = next((s for s in summary if isinstance(s, dict) and s.get("case") == "mid_100h_8sku"), None)
    gap_report = {
        "known_stated_gap_pct": 4.2,
        "target_pct": 1.5,
        "measured_delta_quality_pct": (mid or {}).get("metric", {}).get("delta_quality_pct") if mid else None,
        "measured_coverage_pct": (mid or {}).get("metric", {}).get("coverage_pct") if mid else None,
        "note": (
            "Stated 4.2% mid-scale gap was a prior known figure; this lab measures "
            "Δ_quality under the G0 same-period index method. Numbers are not interchangeable "
            "with the prior gap definition until definitions are aligned (OPEN)."
        ),
    }
    (RESULTS / "mid_scale_gap_report.json").write_text(json.dumps(gap_report, indent=2))
    (RESULTS / "summary.json").write_text(json.dumps({"cases": summary, "reviews": reviews, "gap": gap_report}, indent=2, default=str))
    print("=== GAP REPORT ===")
    print(json.dumps(gap_report, indent=2))
    print("Wrote", RESULTS)


if __name__ == "__main__":
    main()
