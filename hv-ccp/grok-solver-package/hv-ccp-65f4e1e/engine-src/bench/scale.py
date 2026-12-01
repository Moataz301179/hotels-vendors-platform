"""Scaling benchmark (suspend_rate=0 so no hotel/SKU is left without an approved offer at 500 hotels): Lagrangian decomposition (full engine path incl. independent
certificate) vs monolithic MILP (time-limited) at N hotels, 6 SKUs, 4 periods,
10 hotels per delivery zone. Every number written here comes from this run."""
import copy
import json
import os
import platform
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from bench.gen import generate  # noqa: E402
from hvccp.engine import run_decision  # noqa: E402
from hvccp.gates import run_gates  # noqa: E402
from hvccp.models import plan as planmod  # noqa: E402
from hvccp.problem import build_problem  # noqa: E402

PROF = json.load(open(os.path.join(os.path.dirname(__file__), "..", "profiles", "hv_plan_v2.json")))
OUT = os.path.join(os.path.dirname(__file__), "results")


def decomp(n, workers):
    recs = generate(n_hotels=n, n_skus=6, T=4, seed=8, suspend_rate=0.0)
    t0 = time.perf_counter()
    out = run_decision(recs, PROF, mode="network", workers=workers)
    a = out["artifact"]
    c = a.get("certificate") or {}
    return {"method": "decomposition", "hotels": n, "status": a["status"], "objective_p": a.get("objective_p"),
            "lower_bound_p": c.get("bound_p"), "gap": c.get("gap"), "certificate": c.get("verdict"),
            "wall_s": round(time.perf_counter() - t0, 1), "workers": workers, "records": len(recs),
            "options": len(out["problem"].options), "artifactHash": out["artifactHash"]}


def mono(n, limit):
    recs = generate(n_hotels=n, n_skus=6, T=4, seed=8, suspend_rate=0.0)
    adm, _ = run_gates(recs, PROF)
    P = build_problem(adm, PROF)
    prof = copy.deepcopy(PROF)
    prof["solver_options"]["mip_rel_gap"] = "0.005"
    t0 = time.perf_counter()
    m, X, slack, Y, r = planmod.solve(P, prof, time_limit=limit)
    return {"method": "monolithic", "hotels": n, "status": r.status, "objective_p": None if r.obj is None else int(round(r.obj)),
            "lower_bound_p": None if r.bound is None else int(r.bound), "wall_s": round(time.perf_counter() - t0, 1),
            "time_limit_s": limit, "mip_rel_gap": "0.005", "threads": 1, "vars": m.n, "nodes": r.nodes}


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    plan = [x.split(":") for x in sys.argv[1:]]   # e.g. d:10 m:10:300
    path = os.path.join(OUT, "scale.jsonl")
    for p in plan:
        res = decomp(int(p[1]), int(os.environ.get("WORKERS", "7"))) if p[0] == "d" else mono(int(p[1]), int(p[2]))
        res["host"] = {"cpus": os.cpu_count(), "python": platform.python_version()}
        res["finished_at_local"] = time.strftime("%Y-%m-%d %H:%M:%S %Z")
        with open(path, "a") as f:
            f.write(json.dumps(res) + "\n")
        print(json.dumps(res), flush=True)
