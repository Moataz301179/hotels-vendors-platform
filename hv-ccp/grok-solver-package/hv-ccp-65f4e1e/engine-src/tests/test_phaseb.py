"""Regression tests for the independent verifier's Phase-B findings on commit 6e45c2e
(PHASE-B-REPORT.md). Ledger rollback (D1) is covered in test_ledger_anchor.py."""
import copy
import json

from bench.gen import generate
from hvccp.engine import run_decision
from hvccp.gates import run_gates
from hvccp.pipeline import load_jsonl
from hvccp.views import HOTEL_Q_FIELDS, HOTEL_TOP_FIELDS, hotel_view

T = "2026-11-20T09:00:00Z"


def _recs():
    return generate(n_hotels=2, n_skus=4, T=2, seed=3)


def _hostile(recs):
    o = copy.deepcopy(next(x for x in recs if x["record_type"] == "offer"))
    o.update(offer_id="ACME-BAD", supplier_ref="ACME_TEXTILES_CAIRO", brand="ACME_TEXTILES_CAIRO", cash_price_egp=12.5)
    s = copy.deepcopy(next(x for x in recs if x["record_type"] == "supplier"))
    s.update(supplier_ref="NILE_LINEN_CO", x_contact="nile@supplier.eg")
    d = copy.deepcopy(next(x for x in recs if x["record_type"] == "demand"))
    d.update(qty=2.5)   # hotel-side quarantined record (keeps hotel_id)
    return recs + [o, s, d]


# ---- D2 (High): hotel view is an allow-list, including quarantine
def test_d2_hotel_view_allow_list_no_supplier_identity():
    out = run_decision(_hostile(_recs()), _prof(), mode="exact", tenant_salt="t1")
    assert out["bundle"]["counts"]["quarantined"] == 3
    for hid in (None, "HTL-0000"):
        v = hotel_view(out, "t1", hotel_id=hid)
        s = json.dumps(v, ensure_ascii=False)
        for w in ("ACME", "NILE", "nile@", "supplier_ref", "offer_id", "x_contact", '"raw"', '"detail"', "SUP-00"):
            assert w not in s, (hid, w)
        assert set(v) <= HOTEL_TOP_FIELDS
        assert all(set(q) <= set(HOTEL_Q_FIELDS) for q in v["quarantine"])
    tv = hotel_view(out, "t1")
    assert sorted(q["reason_code"] for q in tv["quarantine"]) == ["G1_UNEXPECTED_FIELD", "G2_FLOAT_NOT_ALLOWED", "G2_FLOAT_NOT_ALLOWED"]
    assert next(q for q in tv["quarantine"] if q["reason_code"] == "G1_UNEXPECTED_FIELD")["field"] is None  # x_contact not echoed


# ---- D3 (Medium): per-hotel view scoped to that hotel only
def test_d3_per_hotel_view_scoped():
    out = run_decision(_hostile(_recs()), _prof(), mode="exact", tenant_salt="t1")
    assert out["artifact"]["status"] in ("OPTIMAL", "OPTIMAL_WITHIN_GAP", "FEASIBLE_CERTIFIED")
    hotels = {a["hotel_id"] for a in out["artifact"]["allocation"]}
    assert hotels == {"HTL-0000", "HTL-0001"}
    v = hotel_view(out, "t1", hotel_id="HTL-0000")
    s = json.dumps(v)
    assert "HTL-0001" not in s
    assert "objective_egp" not in v and "savings" not in v
    own = sum(int(a["line_total_p"]) for a in out["artifact"]["allocation"] if a["hotel_id"] == "HTL-0000")
    assert v["hotel_total_egp"] == f"{own // 100}.{own % 100:02d}"
    assert len(v["quarantine"]) == 1 and v["other_quarantined_count"] == 2   # only HTL-0000's own demand record


# ---- D4 (Medium): integers beyond 2^53-1 quarantine with parity (no crash)
def test_d4_unsafe_int_quarantined_with_parity():
    recs = _recs()
    d = copy.deepcopy(next(x for x in recs if x["record_type"] == "demand"))
    d.update(qty=2 ** 53 + 1, period=2, sku="X-BIG")
    b = copy.deepcopy(next(x for x in recs if x["record_type"] == "budget"))
    b.update(cap_egp="99999999999999999", category="ZZZ")
    adm, q = run_gates(recs + [d, b], _prof())
    assert len(adm) + len(q) == len(recs) + 2
    assert sorted(x["reason_code"] for x in q) == ["G2_INT_OUT_OF_SAFE_RANGE"] * 2
    out = run_decision(recs + [d], _prof(), mode="exact")
    assert out["bundle"]["counts"] == {"input": len(recs) + 1, "admitted": len(recs), "quarantined": 1}


# ---- D5 (Low)
def test_d5_calendar_dates_and_int_strings():
    recs = _recs()
    d1 = copy.deepcopy(next(x for x in recs if x["record_type"] == "demand")); d1["observed_at"] = "2026-02-30T09:00:00Z"
    d2 = copy.deepcopy(next(x for x in recs if x["record_type"] == "demand")); d2.update(qty="12", period=2, sku="X2")
    d3 = copy.deepcopy(next(x for x in recs if x["record_type"] == "demand")); d3["observed_at"] = "2026-11-20T25:00:00Z"
    _, q = run_gates([d1, d2, d3], _prof())
    assert sorted(x["reason_code"] for x in q) == ["G2_BAD_DATETIME", "G2_BAD_DATETIME", "G2_BAD_INT"]


def test_d5_zero_capacity_only_reports_infeasible_with_diagnosis():
    recs = generate(n_hotels=1, n_skus=3, T=2, seed=3)
    for r in recs:
        if r["record_type"] == "offer":
            r["max_qty_per_period"] = 0
        if r["record_type"] == "inventory":
            r["opening_qty"] = 0
            r["par_min"] = 0
    out = run_decision(recs, _prof(), mode="exact")
    a = out["artifact"]
    assert a["status"] == "INFEASIBLE", a["status"]
    assert a["allocation"] == []
    st = a["diagnostics"]["elastic_relaxation"]["stages"]
    assert any(s["class"] == "quantity" and s["required_relaxation"] > 0 for s in st)


def test_d5_unscored_supplier_gets_cold_start_penalty():
    recs = [r for r in generate(n_hotels=1, n_skus=4, T=2, seed=3) if r["record_type"] != "supplier_score"]
    p300 = _prof()
    p0 = copy.deepcopy(p300); p0["policy"]["cold_start_penalty_bps"] = 0
    o300 = run_decision(recs, p300, mode="exact")["artifact"]
    o0 = run_decision(recs, p0, mode="exact")["artifact"]
    assert o300["status"] == o0["status"] == "OPTIMAL"
    assert o300["certificate"]["violation_count"] == 0 and o300["certificate"]["verdict"] == "PASS"
    assert o300["objective_p"] > o0["objective_p"]


def test_d5_duplicate_key_and_malformed_line_quarantine_only_that_line(tmp_path):
    recs = _recs()
    p = tmp_path / "in.jsonl"
    lines = [json.dumps(r) for r in recs]
    lines.insert(3, '{"record_type": "demand", "qty": 1, "qty": 2}')
    lines.insert(5, '{"record_type": "demand", ')
    p.write_text("\n".join(lines) + "\n")
    raws = load_jsonl(str(p))
    out = run_decision(raws, _prof(), mode="exact")
    assert out["bundle"]["counts"] == {"input": len(recs) + 2, "admitted": len(recs), "quarantined": 2}
    assert sorted(q["reason_code"] for q in out["quarantine"]) == ["G1_DUPLICATE_KEY", "G1_MALFORMED_JSON"]


def _prof():
    import os
    return json.load(open(os.path.join(os.path.dirname(os.path.dirname(__file__)), "profiles", "hv_plan_v2.json")))
