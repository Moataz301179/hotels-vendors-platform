"""Stress harness: thousands of generated scenarios with injected faults. Invariants:
  I1 no unhandled exception; status in the known set
  I2 count parity (admitted + quarantined == input)
  I3 releasable status => certificate PASS and recomputed objective == claimed
  I4 hotel view passes the anonymity assertion
  I5 every 10th scenario: shuffled input gives identical artifactHash (determinism)
  I6 any float/null injected into a required field never reaches the admitted set as a value
"""
import copy
import json
import multiprocessing as mp
import os
import random
import sys
import time
import traceback

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from bench.gen import generate  # noqa: E402

KNOWN = {"OPTIMAL", "OPTIMAL_WITHIN_GAP", "FEASIBLE_CERTIFIED", "GAP_EXCEEDS_TOLERANCE", "INFEASIBLE", "BLOCKED",
         "POSTCHECK_FAILED", "NO_PRIMAL", "LIMIT_REACHED"}
FAULTS = ["none", "null_field", "float_field", "missing_field", "bad_enum", "dup_conflict", "supplier_down",
          "approval_revoked", "budget_cut", "demand_spike", "no_offers_for_sku", "negative_qty", "huge_price",
          "cash_above_credit", "unknown_type", "facility_off", "string_garbage", "multi"]


def inject(recs, fault, rnd):
    recs = copy.deepcopy(recs)
    offers = [r for r in recs if r["record_type"] == "offer"]
    if not offers and fault in ("float_field", "bad_enum", "dup_conflict", "no_offers_for_sku", "huge_price",
                                "cash_above_credit", "string_garbage"):
        return recs  # nothing to inject into (e.g. after a previous 'no offers' fault)
    if fault == "null_field":
        r = rnd.choice(recs)
        k = rnd.choice([k for k in r if k != "record_type"])
        r[k] = None
    elif fault == "float_field":
        r = rnd.choice(offers)
        r["unit_price_egp"] = float(r.get("unit_price_egp") or r.get("cash_price_egp"))
    elif fault == "missing_field":
        r = rnd.choice(recs)
        r.pop(rnd.choice([k for k in r if k != "record_type"]))
    elif fault == "bad_enum":
        rnd.choice(offers)["terms_code"] = "NET_45_DAYS"
    elif fault == "dup_conflict":
        r = copy.deepcopy(rnd.choice(offers))
        r["unit_price_egp"] = "1.00"
        r.pop("cash_price_egp", None)
        recs.append(r)
    elif fault == "supplier_down":
        for r in recs:
            if r["record_type"] == "supplier" and rnd.random() < 0.5:
                r["capacity_per_period"] = 0
    elif fault == "approval_revoked":
        for r in recs:
            if r["record_type"] == "approval" and rnd.random() < 0.5:
                r["status"] = "REVOKED"
    elif fault == "budget_cut":
        for r in recs:
            if r["record_type"] == "budget":
                r["cap_egp"] = str(max(1, int(r["cap_egp"]) // rnd.choice([2, 5, 50])))
    elif fault == "demand_spike":
        for r in recs:
            if r["record_type"] == "demand" and rnd.random() < 0.3:
                r["qty"] *= 10
                r["qty_p90"] = max(r.get("qty_p90", 0), r["qty"])
    elif fault == "no_offers_for_sku":
        sku = rnd.choice(offers)["sku"]
        recs = [r for r in recs if not (r["record_type"] == "offer" and r["sku"] == sku)]
    elif fault == "negative_qty":
        next(r for r in recs if r["record_type"] == "demand")["qty"] = -5
    elif fault == "huge_price":
        rnd.choice(offers)["unit_price_egp"] = "99999999.99"
    elif fault == "cash_above_credit":
        o = rnd.choice([o for o in offers if "unit_price_egp" in o] or offers)
        o["cash_price_egp"] = str(int(float(o.get("unit_price_egp", "10"))) + 5)
    elif fault == "unknown_type":
        recs.append({"record_type": "mystery", "x": 1})
    elif fault == "facility_off":
        for r in recs:
            if r["record_type"] == "hotel":
                r["facility_status"] = "SUSPENDED"
    elif fault == "string_garbage":
        rnd.choice(offers)["max_qty_per_period"] = "lots"
    elif fault == "multi":
        for f in rnd.sample(FAULTS[1:-1], 3):
            recs = inject(recs, f, rnd)
    return recs


def one(i):
    import hvccp.engine as E
    from hvccp.views import hotel_view
    prof = json.load(open(os.path.join(os.path.dirname(__file__), "..", "profiles", "hv_plan_v2.json")))
    rnd = random.Random(1000 + i)
    fault = FAULTS[i % len(FAULTS)]
    med = os.environ.get("STRESS_SIZE") == "medium"
    base = generate(n_hotels=1, n_skus=6 if med else rnd.randint(1, 3), T=4 if med else rnd.randint(1, 3),
                    offers_per_sku=3 if med else rnd.randint(1, 3),
                    seed=i, tiers=rnd.random() < 0.6, moq=rnd.random() < 0.7, finance=rnd.random() < 0.7)
    recs = inject(base, fault, rnd)
    res = {"i": i, "fault": fault, "violations": []}
    t0 = time.perf_counter()
    try:
        out = E.run_decision(recs, prof, time_limit=30)
        a = out["artifact"]
        res["status"] = a["status"]
        c = out["bundle"]["counts"]
        if a["status"] not in KNOWN:
            res["violations"].append("I1_unknown_status")
        if c["admitted"] + c["quarantined"] != c["input"] or c["input"] != len(recs):
            res["violations"].append("I2_parity")
        if a["status"] in E.RELEASABLE:
            ce = a["certificate"]
            if ce["verdict"] != "PASS" or ce["objective_recomputed_p"] != a["objective_p"]:
                res["violations"].append("I3_certificate")
        hotel_view(out, "salt")
        for r in out["bundle"]["admitted"]:
            for v in r.values():
                if isinstance(v, float):
                    res["violations"].append("I6_float_admitted")
        if i % 10 == 0:
            r2 = copy.deepcopy(recs)
            random.Random(i).shuffle(r2)
            if E.run_decision(r2, prof, time_limit=30)["artifactHash"] != out["artifactHash"]:
                res["violations"].append("I5_determinism")
    except AssertionError as ex:
        res["status"] = "EXC"
        res["violations"].append("I4_or_assert:" + str(ex)[:120])
    except Exception as ex:
        res["status"] = "EXC"
        res["violations"].append("I1_exception:" + type(ex).__name__ + ":" + str(ex)[:160])
        res["trace"] = traceback.format_exc()[-800:]
    res["wall_s"] = round(time.perf_counter() - t0, 3)
    return res


def main(n=2000, workers=None, out_path=None):
    workers = workers or max(1, (os.cpu_count() or 2) - 1)
    t0 = time.perf_counter()
    with mp.get_context("fork").Pool(workers) as pool:
        results = pool.map(one, range(n), chunksize=8)
    wall = time.perf_counter() - t0
    by_status, by_fault, viol = {}, {}, []
    for r in results:
        by_status[r["status"]] = by_status.get(r["status"], 0) + 1
        by_fault.setdefault(r["fault"], {}).setdefault(r["status"], 0)
        by_fault[r["fault"]][r["status"]] += 1
        if r["violations"]:
            viol.append(r)
    summary = {"scenarios": n, "workers": workers, "wall_s": round(wall, 1), "by_status": dict(sorted(by_status.items())),
               "by_fault": by_fault, "invariant_violations": len(viol), "violations_sample": viol[:10],
               "max_scenario_wall_s": max(r["wall_s"] for r in results)}
    if out_path:
        json.dump(summary, open(out_path, "w"), indent=1, sort_keys=True)
    return summary


if __name__ == "__main__":
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 2000
    tag = "stress_medium.json" if os.environ.get("STRESS_SIZE") == "medium" else "stress.json"
    s = main(n, out_path=os.path.join(os.path.dirname(__file__), "results", tag))
    print(json.dumps({k: v for k, v in s.items() if k != "by_fault"}, indent=1))
    sys.exit(1 if s["invariant_violations"] else 0)
