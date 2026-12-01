#!/usr/bin/env python3
"""Calibrated sandbox lab v2 — G0 proof gate (isolated)."""
from __future__ import annotations

import csv
import io
import json
import statistics
import sys
import time
import traceback
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ENGINE = ROOT / "grok-solver-package" / "hv-ccp-65f4e1e" / "engine-src"
sys.path.insert(0, str(ENGINE))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from hvccp.engine import run_decision  # noqa: E402
from calibrated_gen import generate_calibrated  # noqa: E402
from g0_metric import build_actual_price_index, compute_delta_quality, to_scaled_qty, from_scaled_qty, DEFAULT_SCALE  # noqa: E402
from executive_summary import build_executive_summary  # noqa: E402

RESULTS = Path(__file__).resolve().parents[1] / "results"
RESULTS.mkdir(parents=True, exist_ok=True)


def load_profile():
    return json.loads((ENGINE / "profiles" / "hv_plan_v2.json").read_text())


def run_case(name: str, **gen_kwargs) -> dict:
    prof = load_profile()
    t0 = time.perf_counter()
    recs = generate_calibrated(**gen_kwargs)
    t_gen = time.perf_counter() - t0

    t1 = time.perf_counter()
    out = run_decision(recs, prof)
    t_solve = time.perf_counter() - t1

    artifact = out["artifact"]
    allocation = artifact.get("allocation") or []
    demand_recs = [r for r in recs if r.get("record_type") == "demand"]
    inv_recs = [r for r in recs if r.get("record_type") == "inventory"]
    price_index = build_actual_price_index(recs)
    metric = compute_delta_quality(
        demand_records=demand_recs,
        allocation=allocation,
        actual_price_index=price_index,
        inventory_records=inv_recs,
        use_net_of_inventory=True,
    )

    scale_checks = []
    for r in demand_recs[:5]:
        s = to_scaled_qty(r["qty"], DEFAULT_SCALE)
        back = from_scaled_qty(s, DEFAULT_SCALE)
        scale_checks.append({
            "qty": r["qty"],
            "scaled": s,
            "roundtrip": str(back),
            "ok": abs(float(back) - float(r["qty"])) < 0.001,
        })

    routes = {}
    for l in allocation:
        routes[l.get("route") or "UNKNOWN"] = routes.get(l.get("route") or "UNKNOWN", 0) + 1

    exec_sum = build_executive_summary(
        metric={
            "baseline_spend_p": metric.baseline_spend_p,
            "solver_spend_p": metric.solver_spend_p,
            "delta_quality_pct": metric.delta_quality_pct,
            "coverage_pct": metric.coverage_pct,
            "pass_g0": metric.pass_g0,
            "stop_g0": metric.stop_g0,
        },
        routes=routes,
        drops=artifact.get("drops"),
        certificate_verdict=(artifact.get("certificate") or {}).get("verdict"),
        status=artifact.get("status"),
    )

    return {
        "case": name,
        "gen_kwargs": gen_kwargs,
        "status": artifact.get("status"),
        "certificate": (artifact.get("certificate") or {}).get("verdict"),
        "objective_p": artifact.get("objective_p"),
        "alloc_lines": len(allocation),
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
        "routes": routes,
        "option_a_scale_checks": scale_checks,
        "executive_summary": exec_sum,
        "ccp_version": artifact.get("ccp_version"),
        "bundle_counts": out.get("bundle", {}).get("counts"),
    }


def independent_reviewer(case_result: dict) -> dict:
    findings = []
    m = case_result.get("metric") or {}
    if case_result.get("certificate") != "PASS" and case_result.get("status") not in ("OPTIMAL", "GAP_EXCEEDS_TOLERANCE"):
        findings.append({"level": "FAIL", "code": "NO_PASS_CERT", "detail": case_result.get("status")})
    if case_result.get("status") == "OPTIMAL" and case_result.get("certificate") != "PASS":
        findings.append({"level": "FAIL", "code": "CERT_MISMATCH", "detail": case_result.get("certificate")})

    pct, cov = m.get("delta_quality_pct"), m.get("coverage_pct")
    re_pass = pct is not None and pct >= 3.0 and cov is not None and cov >= 90.0
    re_stop = (cov is not None and cov < 80.0) or (pct is not None and pct < 1.5)
    if m.get("baseline_spend_p", 0) > 0:
        if m.get("pass_g0") != re_pass:
            findings.append({"level": "FAIL", "code": "PASS_FLAG_MISMATCH", "detail": f"{m.get('pass_g0')} vs {re_pass}"})
        if m.get("stop_g0") != re_stop:
            findings.append({"level": "FAIL", "code": "STOP_FLAG_MISMATCH", "detail": f"{m.get('stop_g0')} vs {re_stop}"})

    for c in case_result.get("option_a_scale_checks") or []:
        if not c.get("ok"):
            findings.append({"level": "FAIL", "code": "OPTION_A", "detail": c})

    findings.append({"level": "INFO", "code": "LAB_BOUNDARIES", "detail": "shadow-only; metric not billing"})
    ok = not any(f["level"] == "FAIL" for f in findings)
    return {"ok": ok, "findings": findings, "recomputed_pass_g0": re_pass, "recomputed_stop_g0": re_stop}


# --- C: efficiency modules (sandbox only) ---

def parse_po_csv(csv_text: str) -> list[dict]:
    """1-click PO/invoice batch intake → demand-like records (shadow)."""
    reader = csv.DictReader(io.StringIO(csv_text))
    out = []
    for i, row in enumerate(reader):
        qty = int(float(row.get("qty") or row.get("quantity") or 0))
        if qty <= 0:
            continue
        out.append({
            "record_type": "demand",
            "hotel_id": row.get("hotel_id") or "HTL-UPLOAD",
            "sku": row.get("sku") or row.get("item_sku"),
            "period": int(row.get("period") or 1),
            "qty": qty,
            "source": "REQUEST",
            "model_version": "csv-intake-1.0.0",
            "observed_at": row.get("observed_at") or "2026-12-01T12:00:00Z",
            "upload_line": i + 1,
        })
    return out


def quote_refresh_prompts(offers: list[dict], *, now_period: int = 1) -> list[dict]:
    """Tiered pre-solve quote-refresh prompts.

    FX-sensitive / fresh F&B: 24–48h style (short TTL → period-near expiry).
    Dry / contracted: 14d style (longer validity).
    """
    prompts = []
    for o in offers:
        if o.get("record_type") and o["record_type"] != "offer":
            continue
        sku = o.get("sku", "")
        valid_to = int(o.get("valid_to_period") or 99)
        # synthetic TTL classification
        fresh = sku.startswith("FNB-") and any(x in sku for x in ("TOM", "CHK", "EGG", "OIL"))
        ttl_label = "24-48h" if fresh else "14d"
        # prompt if validity window is tight relative to horizon end
        if valid_to <= now_period + (1 if fresh else 2):
            prompts.append({
                "offer_id": o.get("offer_id"),
                "sku": sku,
                "supplier_ref": o.get("supplier_ref"),
                "ttl_class": ttl_label,
                "reason": "expiring_or_short_window",
                "valid_to_period": valid_to,
                "action": "refresh_quote_before_solve",
            })
        max_q = int(o.get("max_qty_per_period") or 0)
        if 0 < max_q < 20:
            prompts.append({
                "offer_id": o.get("offer_id"),
                "sku": sku,
                "supplier_ref": o.get("supplier_ref"),
                "ttl_class": ttl_label,
                "reason": "low_capacity",
                "max_qty_per_period": max_q,
                "action": "confirm_capacity_before_solve",
            })
    return prompts


def main():
    cases = [
        ("cal_pilot_1h", dict(n_hotels=1, n_skus=8, T=4, seed=3)),
        ("cal_small_5h", dict(n_hotels=5, n_skus=10, T=4, seed=11)),
        ("cal_mid_25h", dict(n_hotels=25, n_skus=12, T=4, seed=42)),
        ("cal_mid_50h", dict(n_hotels=50, n_skus=12, T=4, seed=99)),
    ]
    # optional 100h — may be slow; run last
    cases.append(("cal_mid_100h", dict(n_hotels=100, n_skus=12, T=3, seed=7)))

    summary = []
    reviews = []
    solve_times = []

    for name, kwargs in cases:
        print(f"=== {name} {kwargs} ===", flush=True)
        try:
            t_wall0 = time.perf_counter()
            res = run_case(name, **kwargs)
            wall = time.perf_counter() - t_wall0
            res["t_wall_s"] = round(wall, 4)
            solve_times.append(res["t_solve_s"])
            (RESULTS / f"{name}.json").write_text(json.dumps(res, indent=2, default=str))
            rev = independent_reviewer(res)
            reviews.append({"case": name, **rev})
            (RESULTS / f"{name}.review.json").write_text(json.dumps(reviews[-1], indent=2))
            print(
                f"status={res['status']} cert={res['certificate']} "
                f"Δ%={res['metric']['delta_quality_pct']} cov%={res['metric']['coverage_pct']} "
                f"pass={res['metric']['pass_g0']} stop={res['metric']['stop_g0']} "
                f"solve_s={res['t_solve_s']} reviewer={rev['ok']}",
                flush=True,
            )
            summary.append(res)
        except Exception as e:
            err = {"case": name, "error": str(e), "trace": traceback.format_exc()}
            (RESULTS / f"{name}.error.json").write_text(json.dumps(err, indent=2))
            print("ERROR", e, flush=True)
            summary.append(err)

    # timing stats
    ok_times = [t for t in solve_times if t is not None]
    timing = {}
    if ok_times:
        timing = {
            "n": len(ok_times),
            "p50_s": statistics.median(ok_times),
            "p95_s": sorted(ok_times)[max(0, int(0.95 * (len(ok_times) - 1)))],
            "max_s": max(ok_times),
            "all_s": ok_times,
        }

    # CSV intake smoke
    sample_csv = "hotel_id,sku,qty,period\nHTL-0000,FNB-TOM-KG,25,1\nHTL-0000,HK-TOWEL-UNIT,40,1\n"
    intake = parse_po_csv(sample_csv)

    # quote refresh smoke on last successful gen
    refresh_n = 0
    try:
        recs = generate_calibrated(n_hotels=1, n_skus=6, T=4, seed=1)
        offers = [r for r in recs if r.get("record_type") == "offer"]
        # force one short validity for demo
        if offers:
            offers[0]["valid_to_period"] = 1
            offers[0]["max_qty_per_period"] = 10
        prompts = quote_refresh_prompts(offers, now_period=1)
        refresh_n = len(prompts)
        (RESULTS / "quote_refresh_sample.json").write_text(json.dumps(prompts[:20], indent=2))
    except Exception as e:
        prompts = [{"error": str(e)}]

    gate = {
        "g0_pass_cases": [
            s["case"] for s in summary
            if isinstance(s, dict) and (s.get("metric") or {}).get("pass_g0") is True
        ],
        "g0_stop_cases": [
            s["case"] for s in summary
            if isinstance(s, dict) and (s.get("metric") or {}).get("stop_g0") is True
        ],
        "all_reviewer_ok": all(r.get("ok") for r in reviews) if reviews else False,
        "timing": timing,
        "csv_intake_lines": len(intake),
        "quote_refresh_prompts_sample_n": refresh_n,
        "proof_ready_for_g4": False,
    }
    # proof ready only if at least pilot + one mid-scale pass G0 and reviewers ok
    pass_set = set(gate["g0_pass_cases"])
    if "cal_pilot_1h" in pass_set and any(x.startswith("cal_mid") for x in pass_set):
        if all(
            independent_reviewer(s).get("ok")
            for s in summary
            if isinstance(s, dict) and s.get("case") in pass_set
        ):
            gate["proof_ready_for_g4"] = True

    (RESULTS / "summary_v2.json").write_text(
        json.dumps({"cases": summary, "reviews": reviews, "gate": gate}, indent=2, default=str)
    )
    print("=== GATE ===", json.dumps(gate, indent=2), flush=True)


if __name__ == "__main__":
    main()
