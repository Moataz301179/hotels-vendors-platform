import random

import pytest

from hvccp.pipeline import run
from hvccp.solver import SolverPinError, solve_quote_award
from fixtures import PROFILE, base_records, dirty_records


def test_optimal_award_exact():
    out = run(base_records(), PROFILE)
    a = out["artifact"]
    assert a["status"] == "OPTIMAL"
    assert a["objective_egp"] == "16265"
    assert {x["quote_id"]: x["qty"] for x in a["allocation"]} == {"Q1": 60, "Q2": 40, "Q3": 30, "Q4": 20}
    # N45/N60 terms carried through untouched
    assert {x["quote_id"]: x["payment_terms"] for x in a["allocation"]} == {"Q1": "N45", "Q2": "N60", "Q3": "N60", "Q4": "N45"}


def test_dirty_input_still_solves_on_admitted_only():
    a = run(dirty_records(), PROFILE)["artifact"]
    assert a["status"] == "OPTIMAL" and a["objective_egp"] == "16265"


def test_infeasible_budget_is_explicit_and_caps_not_broken():
    out = run(base_records(cap="16000.00"), PROFILE)
    a = out["artifact"]
    assert a["status"] == "INFEASIBLE"
    assert a["allocation"] == [] and a["objective_egp"] is None
    v = a["diagnostics"]["elastic_relaxation"]["violations"]
    assert v == [{"kind": "budget", "property_id": "P1", "category": "linen", "side": "upper", "required_relaxation": 26500}]


def test_missing_budget_blocks_before_math():
    recs = [r for r in base_records() if r["record_type"] != "budget"]
    a = run(recs, PROFILE)["artifact"]
    assert a["status"] == "BLOCKED"
    assert a["diagnostics"]["blockers"] == [{"code": "BLK_MISSING_BUDGET", "property_id": "P1", "category": "linen"}] * 2


def test_artifact_hash_permutation_invariant():
    recs = dirty_records()
    ref = run(recs, PROFILE)
    rng = random.Random(7)
    for _ in range(25):
        p = recs[:]; rng.shuffle(p)
        o = run(p, PROFILE)
        assert (o["signalBundleHash"], o["artifactHash"]) == (ref["signalBundleHash"], ref["artifactHash"])


def test_tie_break_is_deterministic():
    recs = base_records()
    recs[3]["unit_price_egp"] = "120.00"   # Q2 now ties Q1 on price
    recs[6]["max_units"] = 1000
    ref = run(recs, PROFILE)
    for seed in range(10):
        p = recs[:]; random.Random(seed).shuffle(p)
        assert run(p, PROFILE)["artifactHash"] == ref["artifactHash"]


def test_solver_pin_enforced():
    prof = {**PROFILE, "pinned_solver": {"name": "highs", "version": "0.0.1"}}
    with pytest.raises(SolverPinError):
        solve_quote_award([], prof)
