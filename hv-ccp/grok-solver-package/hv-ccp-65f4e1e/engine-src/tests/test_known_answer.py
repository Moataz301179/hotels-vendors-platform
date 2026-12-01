import os
"""Known-answer tests: the MILP optimum must equal an exhaustive brute-force optimum on
tiny instances, where brute force uses ONLY the independent certifier as oracle."""
import copy
import itertools
import random

import pytest

from bench.gen import generate
from hvccp.engine import run_decision
from hvccp.gates import run_gates
from hvccp.validator.certify import certify


def tiny(seed, T, facility):
    rnd = random.Random(seed)
    recs = generate(n_hotels=1, n_skus=1, T=T, offers_per_sku=2, seed=seed)
    for r in recs:
        rt = r["record_type"]
        if rt == "demand":
            r["qty"] = rnd.randint(1, 4)
            r["qty_p90"] = r["qty"]
        elif rt == "inventory":
            r["opening_qty"], r["par_min"], r["storage_max"] = rnd.randint(0, 2), rnd.randint(0, 1), 9
        elif rt == "offer":
            r["max_qty_per_period"], r["min_qty"], r["lead_time_periods"] = 6, rnd.randint(1, 2), 0
            r["valid_from_period"], r["valid_to_period"] = 1, T
        elif rt == "hotel":
            r["facility_status"] = "ACTIVE" if facility else "NONE"
        elif rt == "budget":
            r["cap_egp"] = "100000"
        elif rt == "supplier":
            r["min_order_value_egp"] = rnd.choice(["0", "30"])
            r["delivery_fee_egp"] = rnd.choice(["0", "15", "40"])
    keep, seen = [], set()
    for r in recs:
        if r["record_type"] == "offer_tier":
            if r["offer_id"] in seen:
                continue
            seen.add(r["offer_id"])
            r["min_qty_total"] = rnd.randint(3, 5)
        keep.append(r)
    return keep


def brute(recs, prof, cap=7):
    adm, q = run_gates(recs, prof)
    assert not q
    pol = prof["policy"]
    R = {}
    for r in adm:
        R.setdefault(r["record_type"], []).append(r)
    T = R["horizon"][0]["periods"]
    hotel = R["hotel"][0]
    zone = hotel["zone"]
    sup_of = {o["offer_id"]: o["supplier_ref"] for o in R["offer"]}
    lines = []
    for o in R["offer"]:
        bs = [0] + [t["min_qty_total"] for t in R.get("offer_tier", []) if t["offer_id"] == o["offer_id"]]
        for b in bs:
            for route in ("TERMS", "FUNDED", "CASH"):
                for t in range(1, T + 1):
                    ln = {"hotel_id": hotel["hotel_id"], "offer_id": o["offer_id"], "period": t, "tier_min_qty": b, "route": route, "qty": 1}
                    c = certify(adm, pol, [ln], [{"supplier_ref": o["supplier_ref"], "zone": zone, "period": t}], 0, None)
                    if c["families"]["eligibility"]["violations"] == 0:
                        lines.append(ln)
    if len(lines) > cap:
        return "TOO_BIG", len(lines)
    best = None
    for combo in itertools.product(range(0, 7), repeat=len(lines)):
        alloc = [{**ln, "qty": q} for ln, q in zip(lines, combo) if q]
        dr = [{"supplier_ref": s, "zone": z, "period": t}
              for (s, z, t) in sorted({(sup_of[a["offer_id"]], zone, a["period"]) for a in alloc})]
        c = certify(adm, pol, alloc, dr, 0, None)
        if c["violation_count"] == 0 and (best is None or c["objective_recomputed_p"] < best):
            best = c["objective_recomputed_p"]
    return best, len(lines)


CASES = [(s, 1, True) for s in (11, 12, 13, 14, 15)] + [(s, 2, False) for s in (21, 22, 23, 24)]


def _check(seed, T, facility, prof, cap):
    p = copy.deepcopy(prof)
    recs = tiny(seed, T, facility)
    best, nlines = brute(recs, p, cap)
    if best == "TOO_BIG":
        pytest.skip(f"{nlines} eligible lines: brute force too large")
    out = run_decision(recs, p, mode="exact")
    a = out["artifact"]
    if best is None:
        assert a["status"] == "INFEASIBLE"
    else:
        assert a["status"] == "OPTIMAL", a.get("diagnostics")
        assert a["objective_p"] == best


@pytest.mark.parametrize("seed,T,facility", CASES)
def test_milp_matches_bruteforce(seed, T, facility, prof):
    _check(seed, T, facility, prof, 7)


# Opt-in slow cases: brute force over 8 eligible lines (about 13 min). Deselected unless HV_RUN_SLOW=1.
@pytest.mark.slow
@pytest.mark.parametrize("seed,T,facility", [(22, 2, False), (23, 2, False)])
def test_milp_matches_bruteforce_slow(seed, T, facility, prof):
    _check(seed, T, facility, prof, int(os.environ.get("HV_BRUTE_CAP", "8")))
