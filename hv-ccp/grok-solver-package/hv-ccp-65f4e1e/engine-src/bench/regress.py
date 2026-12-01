"""Regression gate: fixed decisions must reproduce the recorded status, objective,
signalBundleHash and artifactHash exactly. `--update` rewrites the baseline (an
intentional change must be reviewed and committed together with the code)."""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from bench.gen import generate  # noqa: E402
from hvccp.engine import run_decision  # noqa: E402

PROF = json.load(open(os.path.join(os.path.dirname(__file__), "..", "profiles", "hv_plan_v2.json")))
BASE = os.path.join(os.path.dirname(__file__), "baseline.json")
CASES = {
    "single_seed1": dict(gen=dict(n_hotels=1, n_skus=6, T=4, seed=1), mode="exact"),
    "single_seed3_funded": dict(gen=dict(n_hotels=1, n_skus=6, T=4, seed=3), mode="exact"),
    "single_12sku": dict(gen=dict(n_hotels=1, n_skus=12, T=4, seed=2), mode="exact"),
    "infeasible_budget": dict(gen=dict(n_hotels=1, n_skus=2, T=2, seed=1, budget_slack="0.01"), mode="exact"),
    "network_4h": dict(gen=dict(n_hotels=4, n_skus=4, T=3, seed=5, hotels_per_zone=2), mode="network"),
}


def run():
    res = {}
    for k, c in CASES.items():
        out = run_decision(generate(**c["gen"]), PROF, mode=c["mode"], network_iterations=4, workers=2)
        a = out["artifact"]
        res[k] = {"status": a["status"], "objective_p": a.get("objective_p"), "signalBundleHash": out["signalBundleHash"],
                  "artifactHash": out["artifactHash"], "certificate": (a.get("certificate") or {}).get("verdict")}
    return res


if __name__ == "__main__":
    cur = run()
    if "--update" in sys.argv or not os.path.exists(BASE):
        json.dump(cur, open(BASE, "w"), indent=1, sort_keys=True)
        print("baseline written", json.dumps(cur, indent=1))
        sys.exit(0)
    base = json.load(open(BASE))
    bad = {k: {"baseline": base.get(k), "current": v} for k, v in cur.items() if base.get(k) != v}
    print(json.dumps({"cases": len(cur), "regressions": len(bad), "detail": bad}, indent=1))
    sys.exit(1 if bad else 0)
