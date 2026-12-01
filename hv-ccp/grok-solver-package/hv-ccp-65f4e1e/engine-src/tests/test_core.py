import copy
import json
import os
import random
import subprocess
import sys

import pytest

from bench.gen import generate
from hvccp.canonical import CanonicalizationError, sha256_hex
from hvccp.engine import run_decision
from hvccp.gates import run_gates
from hvccp.models import scenario
from hvccp.problem import build_problem
from hvccp.validator.certify import certify

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


@pytest.fixture(scope="module")
def base(prof):
    recs = generate(n_hotels=1, n_skus=6, T=4, seed=3)
    return recs, run_decision(recs, prof)


def test_seed3_optimal_certified(base):
    _, out = base
    a = out["artifact"]
    assert a["status"] == "OPTIMAL" and a["certificate"]["verdict"] == "PASS"
    assert a["certificate"]["objective_recomputed_p"] == a["objective_p"]
    assert out["bundle"]["counts"]["input"] == out["bundle"]["counts"]["admitted"] + out["bundle"]["counts"]["quarantined"]


def test_permutation_determinism(base, prof):
    recs, out = base
    for s in (1, 2, 3):
        r = copy.deepcopy(recs)
        random.Random(s).shuffle(r)
        o2 = run_decision(r, prof)
        assert o2["artifactHash"] == out["artifactHash"]
        assert o2["signalBundleHash"] == out["signalBundleHash"]


def test_cross_process_byte_identical(base):
    _, out = base
    code = ("import sys,json;sys.path.insert(0,'.');from bench.gen import generate;from hvccp.engine import run_decision;"
            "p=json.load(open('profiles/hv_plan_v2.json'));print(run_decision(generate(n_hotels=1,n_skus=6,T=4,seed=3),p)['artifactHash'])")
    for _ in range(2):
        h = subprocess.run([sys.executable, "-c", code], cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()
        assert h == out["artifactHash"]


def test_warm_start_same_objective(base, prof):
    recs, out = base
    from hvccp.learning.models import warm_start_from_artifact
    o2 = run_decision(recs + warm_start_from_artifact(out["artifact"]), prof)
    assert o2["artifact"]["objective_p"] == out["artifact"]["objective_p"]
    assert o2["artifact"]["status"] == "OPTIMAL"


def _alloc(out):
    return copy.deepcopy(out["artifact"]["allocation"]), out["artifact"]["drops"], out["artifact"]["objective_p"]


@pytest.mark.parametrize("mut", ["qty_up", "qty_down", "price_claim", "unapproved", "drop_missing", "bad_route", "bound_above"])
def test_certifier_catches_injected_violations(base, prof, mut):
    _, out = base
    adm = out["bundle"]["admitted"]
    al, dr, obj = _alloc(out)
    bound = obj
    if mut == "qty_up":
        al[0]["qty"] += 10_000
    elif mut == "qty_down":
        for a in al:
            a["qty"] = max(1, a["qty"] // 10)
    elif mut == "price_claim":
        obj -= 1
    elif mut == "unapproved":
        adm = [r for r in adm if not (r["record_type"] == "approval" and r["supplier_ref"] == al[0]["supplier_ref"])]
    elif mut == "drop_missing":
        dr = []
    elif mut == "bad_route":
        al[0]["route"] = "CASH"
    elif mut == "bound_above":
        bound = obj + 100
    c = certify(adm, prof["policy"], al, dr, obj, bound)
    assert c["verdict"] == "FAIL"


def test_float_rejected_by_gates_and_hash(prof):
    recs = generate(n_hotels=1, n_skus=2, T=2, seed=1)
    o = next(r for r in recs if r["record_type"] == "offer")
    o["unit_price_egp"] = 19.44
    adm, q = run_gates(recs, prof)
    assert any(x["reason_code"] == "G2_FLOAT_NOT_ALLOWED" for x in q)
    with pytest.raises(CanonicalizationError):
        sha256_hex({"x": 0.1})


def test_null_never_becomes_zero(prof):
    recs = generate(n_hotels=1, n_skus=2, T=2, seed=1)
    d = next(r for r in recs if r["record_type"] == "demand")
    d["qty"] = None
    adm, q = run_gates(recs, prof)
    assert len(adm) + len(q) == len(recs)
    assert not any(r.get("record_type") == "demand" and r["hotel_id"] == d["hotel_id"] and r["sku"] == d["sku"]
                   and r["period"] == d["period"] for r in adm)
    assert any(x["reason_code"] == "G1_NULL_REQUIRED" for x in q)


def test_infeasible_gives_elastic_diagnostics_in_order(prof):
    recs = generate(n_hotels=1, n_skus=2, T=2, seed=1)
    for r in recs:
        if r["record_type"] == "budget":
            r["cap_egp"] = "1"
    out = run_decision(recs, prof)
    a = out["artifact"]
    assert a["status"] == "INFEASIBLE"
    el = a["diagnostics"]["elastic_relaxation"]
    order = [s["class"] for s in el["stages"]]
    assert order == list(reversed(prof["policy"]["relaxation_order"]))
    # budget is relaxed LAST: with a 1-EGP cap the engine keeps budget intact and reports the
    # quantity shortfall (relaxed first) instead
    st = {s["class"]: s["required_relaxation"] for s in el["stages"]}
    assert st["budget"] == 0 and st["quantity"] > 0


def test_missing_offer_data_blocks_or_quarantines(prof):
    recs = generate(n_hotels=1, n_skus=2, T=2, seed=1)
    recs = [r for r in recs if r["record_type"] != "offer"]
    out = run_decision(recs, prof)
    assert out["artifact"]["status"] in ("BLOCKED", "INFEASIBLE")


def test_scenario_robust_not_worse_in_worst_case(prof):
    recs = generate(n_hotels=1, n_skus=6, T=4, seed=3)
    adm, _ = run_gates(recs, prof)
    P = build_problem(adm, prof)
    rob = scenario.solve_stochastic(P, prof, mode="robust")
    exp = scenario.solve_stochastic(P, prof, mode="expected")
    assert rob["status"] == "OPTIMAL" and exp["status"] == "OPTIMAL"
    ev_r = scenario.evaluate(P, prof, rob["plan"])
    ev_e = scenario.evaluate(P, prof, exp["plan"])
    assert ev_r["worst_total_p"] <= ev_e["worst_total_p"]
    assert ev_e["expected_total_p"] <= ev_r["expected_total_p"]


def test_network_small_certified(prof):
    recs = generate(n_hotels=4, n_skus=4, T=3, seed=5, hotels_per_zone=2)
    out = run_decision(recs, prof, mode="network", network_iterations=4, workers=2)
    a = out["artifact"]
    assert a["status"] in ("FEASIBLE_CERTIFIED", "GAP_EXCEEDS_TOLERANCE")
    assert a["certificate"]["verdict"] == "PASS"
    assert a["certificate"]["bound_p"] <= a["objective_p"]


def test_network_respects_tight_supplier_capacity(prof):
    """Regression for the 100-hotel defect: residual capacity in single-hotel re-plans
    must bound the SUM over a supplier's options, not each option separately."""
    recs = generate(n_hotels=6, n_skus=4, T=3, seed=11, hotels_per_zone=3, offers_per_sku=2)
    for r in recs:
        if r["record_type"] == "supplier":
            r["capacity_per_period"] = 120   # individually-optimal plans would need 553 from one supplier
    out = run_decision(recs, prof, mode="network", network_iterations=4, workers=2)
    a = out["artifact"]
    assert a["status"] in ("FEASIBLE_CERTIFIED", "GAP_EXCEEDS_TOLERANCE"), a["status"]
    assert a["certificate"]["verdict"] == "PASS"
    assert a["certificate"]["families"]["supplier_capacity"]["violations"] == 0
    assert a["objective_p"] >= 3137803   # exact optimum (monolithic) for this instance
