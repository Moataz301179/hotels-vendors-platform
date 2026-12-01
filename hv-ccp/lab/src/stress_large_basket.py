"""Stage 1 stress: large basket on SYNTHETIC generated data only (no dataset downloads).
Thresholds 90% coverage / 3% quality lift are Grok's unsourced targets (OPEN): this script only
MEASURES and reports them. Usage: python stress_large_basket.py N_HOTELS N_SKUS T SEED TIME_LIMIT_S"""
import json, math, sys, time
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import calibrated_gen as cg                      # noqa: E402  (adds engine-src to sys.path)
from presolve_descoping import descoped_records  # noqa: E402
from g0_metric import build_actual_price_index, compute_delta_quality, is_perishable_sku  # noqa: E402
from hvccp.engine import run_decision            # noqa: E402

PROFILE_PATH = HERE.parent / "profiles" / "hv_plan_v2_lab_hardfill.json"
LOCK = {"threads": 1, "random_seed": 0, "mip_rel_gap": "0.01"}   # determinism lock


def extend_catalog(n_skus):
    base = list(cg.SKU_CATALOG[:12])
    for i in range(len(cg.SKU_CATALOG), n_skus):
        sku, cat, unit, en, ar, p = base[i % 12]
        cg.SKU_CATALOG.append((f"{sku}-S{i:04d}", cat, unit, f"{en} #{i}", f"{ar} {i}", p))


def locked_profile(time_limit=None):
    prof = json.loads(PROFILE_PATH.read_text())
    prof["solver_options"] = {**prof["solver_options"], **LOCK}
    if time_limit:
        prof["solver_options"]["time_limit"] = str(time_limit)
    return prof


def make_records(n_hotels, n_skus, T, seed, tight=True):
    extend_catalog(n_skus)
    recs = cg.generate_calibrated(n_hotels=n_hotels, n_skus=n_skus, T=T, seed=seed, opening_frac=0, par_frac=0,
                                  capacity_mult=8, max_qty_mult=8, budget_slack="3.0", suspend_rate=0)
    kept, findings = descoped_records(recs)
    if tight:  # tight dry/cold storage: cap at 1.5x the peak period demand (perishables stay at 0)
        peak = {}
        for r in kept:
            if r.get("record_type") == "demand":
                k = (r["hotel_id"], r["sku"]); peak[k] = max(peak.get(k, 0), int(r["qty"]))
        for r in kept:
            if r.get("record_type") == "inventory" and not is_perishable_sku(r["sku"]):
                k = (r["hotel_id"], r["sku"])
                r["storage_max"] = max(int(r.get("par_min") or 0) + 1, int(r.get("opening_qty") or 0), math.ceil(1.5 * peak.get(k, 1)))
    return kept, findings


def has_float(o):
    if isinstance(o, float):
        return True
    if isinstance(o, dict):
        return any(has_float(v) for v in o.values())
    if isinstance(o, list):
        return any(has_float(v) for v in o)
    return False


def audit(kept, alloc):
    rec, dem, inv = {}, {}, {}
    for a in alloc:
        k = (a["hotel_id"], a["sku"], int(a["period"])); rec[k] = rec.get(k, 0) + int(a["qty"])
    for r in kept:
        if r.get("record_type") == "demand":
            dem[(r["hotel_id"], r["sku"], int(r["period"]))] = int(r["qty"])
        elif r.get("record_type") == "inventory":
            inv[(r["hotel_id"], r["sku"])] = r
    per = {}
    for (h, s, t) in dem:
        per.setdefault((h, s), []).append(t)
    carry_viol = cap_viol = n_perish_lines = 0
    for (h, s), ts in per.items():
        i = inv.get((h, s), {}); cur = int(i.get("opening_qty") or 0); smax = i.get("storage_max")
        for t in sorted(ts):
            cur += rec.get((h, s, t), 0) - dem[(h, s, t)]
            if is_perishable_sku(s):
                n_perish_lines += 1
                carry_viol += cur > 0
            elif smax is not None:
                cap_viol += cur > int(smax)
    return {"perishable_carry_violations": carry_viol, "storage_cap_violations": cap_viol, "perishable_hotel_sku_periods": n_perish_lines}


def run_case(n_hotels, n_skus, T, seed, time_limit):
    kept, findings = make_records(n_hotels, n_skus, T, seed)
    prof = locked_profile(time_limit)
    t0 = time.perf_counter(); out = run_decision(kept, prof); secs = time.perf_counter() - t0
    art = out["artifact"]; alloc = art.get("allocation") or []
    m = compute_delta_quality(demand_records=[r for r in kept if r.get("record_type") == "demand"], allocation=alloc,
                              actual_price_index=build_actual_price_index(kept),
                              inventory_records=[r for r in kept if r.get("record_type") == "inventory"])
    res = {"n_hotels": n_hotels, "n_skus": n_skus, "T": T, "seed": seed, "status": art.get("status"),
           "allocation_lines": len(alloc), "descoped_findings": len(findings), "solve_seconds": round(secs, 2),
           "net_coverage_pct": round(m.coverage_pct, 4),
           "delta_quality_pct": None if m.delta_quality_pct is None else round(m.delta_quality_pct, 4),
           "perishable_period_fill_pct": round(m.perishable_period_fill_pct, 4),
           "float_in_artifact": has_float(art), "artifactHash": out.get("artifactHash"),
           "thresholds": "90% coverage and 3% lift = Grok unsourced targets, OPEN; values above are measured"}
    res.update(audit(kept, alloc))
    return res


if __name__ == "__main__":
    h, s, t, seed, tl = (int(x) for x in sys.argv[1:6])
    print(json.dumps(run_case(h, s, t, seed, tl), sort_keys=True))
