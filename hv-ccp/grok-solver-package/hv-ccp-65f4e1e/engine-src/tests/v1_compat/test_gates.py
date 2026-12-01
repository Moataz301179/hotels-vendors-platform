import random
from collections import Counter

from hvccp.gates import run_gates
from hvccp.pipeline import build_bundle
from fixtures import PROFILE, base_records, dirty_records


def test_null_is_quarantined_never_zero():
    recs = base_records()
    recs[2]["unit_price_egp"] = None
    adm, q = run_gates(recs, PROFILE)
    assert [x["reason_code"] for x in q] == ["G1_NULL_REQUIRED"]
    assert q[0]["field"] == "unit_price_egp"
    assert not any(a.get("quote_id") == "Q1" for a in adm)
    assert all(a.get("unit_price_egp") not in ("0", 0) for a in adm)


def test_missing_and_empty_not_defaulted():
    recs = base_records()
    del recs[0]["qty_required"]
    recs[1]["category"] = "  "
    adm, q = run_gates(recs, PROFILE)
    assert sorted(x["reason_code"] for x in q) == ["G1_EMPTY_REQUIRED", "G1_MISSING_REQUIRED"]
    assert len(adm) == 6


def test_dirty_fixture_reason_codes_and_count_parity():
    recs = dirty_records()
    adm, q = run_gates(recs, PROFILE)
    assert len(recs) == 20
    assert len(adm) + len(q) == len(recs)
    assert len(adm) == 8
    assert Counter(x["reason_code"] for x in q) == Counter({
        "G1_NULL_REQUIRED": 1, "G1_MISSING_REQUIRED": 1, "G2_FLOAT_NOT_ALLOWED": 1,
        "G2_BOOL_NOT_NUMBER": 1, "G2_TOO_MANY_DECIMALS": 1, "G2_BAD_ENUM": 1,
        "G3_STALE_WATERMARK": 1, "G3_CONFLICTING_DUPLICATE": 2, "G3_EXACT_DUPLICATE": 1,
        "G1_UNKNOWN_RECORD_TYPE": 1, "G1_NOT_OBJECT": 1})


def test_decimal_normalisation_is_canonical():
    a = base_records(); a[4]["unit_price_egp"] = "80"
    b = base_records(); b[4]["unit_price_egp"] = "80.00"
    c = base_records(); c[4]["unit_price_egp"] = 80
    hashes = {build_bundle(x, PROFILE)[2] for x in (a, b, c)}
    assert len(hashes) == 1


def test_permutations_give_identical_bundle_hash():
    recs = dirty_records()
    ref = build_bundle(recs, PROFILE)
    rng = random.Random(20261122)
    for _ in range(200):
        p = recs[:]
        rng.shuffle(p)
        # also permute key order inside each object
        p = [dict(rng.sample(list(r.items()), len(r))) if isinstance(r, dict) else r for r in p]
        b = build_bundle(p, PROFILE)
        assert b[2] == ref[2]
        assert b[1] == ref[1]


def test_any_content_change_changes_hash():
    a = build_bundle(base_records(), PROFILE)[2]
    r = base_records(); r[2]["qty_available"] = 61
    assert build_bundle(r, PROFILE)[2] != a
