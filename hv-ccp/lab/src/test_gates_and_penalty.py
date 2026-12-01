"""Tests that call the real engine/connector code (no test-local gate stubs)."""
from __future__ import annotations
import copy, json, sys
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ENGINE = ROOT / "grok-solver-package" / "hv-ccp-65f4e1e" / "engine-src"
sys.path.insert(0, str(ENGINE))
sys.path.insert(0, str(Path(__file__).resolve().parent))

import pytest
from calibrated_gen import generate_calibrated
from presolve_descoping import descoped_records
from hvccp import finance
from hvccp.engine import run_decision
from hvccp.ledger import Ledger
from hvccp.models import plan as planmod
from hvccp.pipeline import build_bundle
from hvccp.problem import build_problem
from hvccp.release_gates import ETA_CODE, ReleaseGateError, assert_funded_releasable
from hvccp.integration.outbox import Outbox

PROFILE = json.loads((ROOT / "lab" / "profiles" / "hv_plan_v2_lab_hardfill.json").read_text())


def _records(**kw):
    args = dict(n_hotels=1, n_skus=6, T=3, seed=3, opening_frac=0, par_frac=0, capacity_mult=8, max_qty_mult=8, budget_slack="3.0")
    args.update(kw)
    kept, _ = descoped_records(generate_calibrated(**args))
    return kept


def _problem(recs, prof=PROFILE):
    bundle, _q, _h = build_bundle(recs, prof)
    return build_problem(bundle["admitted"], prof)


# ---- Gap 1: shortage penalty (hvccp/models/plan.py: shortage_penalty_p, build, solve_decision) ----
def test_shortage_penalty_formula_dominates_gap():
    P = _problem(_records())
    gap = PROFILE["solver_options"]["mip_rel_gap"]
    pen = planmod.shortage_penalty_p(P, gap)
    assert pen is not None and pen > 0
    # pen > U/(1-gap): one short unit is worse than any gap-optimal full-fill incumbent
    m_hard, _X, _s, _Y = planmod.build(P, planmod.Spec())
    full = m_hard.solve({**PROFILE["solver_options"], "mip_rel_gap": "0"})
    assert full.status == "OPTIMAL"
    assert pen > Decimal(full.obj) / (Decimal(1) - Decimal(gap))


def test_shortage_penalty_blocks_drop_inside_gap():
    P = _problem(_records())
    gap = PROFILE["solver_options"]["mip_rel_gap"]
    assert gap == "0.01"
    m, X, slack, Y = planmod.build(P, planmod.Spec(shortage={"gap": gap}))
    r = m.solve(PROFILE["solver_options"])
    assert r.status == "OPTIMAL"
    short = sum(round(r.x[j]) for k, j in slack.items() if k[0] == "shortage")
    assert short == 0


def test_shortage_penalty_bypass_drops_units():
    """Negative control: with the penalty bypassed (1 piastre/unit) the solver drops units."""
    P = _problem(_records())
    m, X, slack, Y = planmod.build(P, planmod.Spec(shortage={"gap": "0.01", "penalty_override": 1}))
    r = m.solve(PROFILE["solver_options"])
    assert r.status == "OPTIMAL"
    short = sum(round(r.x[j]) for k, j in slack.items() if k[0] == "shortage")
    assert short > 0


def test_engine_path_uses_penalty_and_fills():
    out = run_decision(_records(), PROFILE)
    art = out["artifact"]
    assert art["status"] in ("OPTIMAL", "OPTIMAL_WITHIN_GAP")
    assert art["allocation"]


def test_engine_reports_shortage_instead_of_certifying(monkeypatch):
    real = planmod.shortage_penalty_p
    monkeypatch.setattr(planmod, "shortage_penalty_p", lambda P, gap_rel="0": 1)
    out = run_decision(_records(), PROFILE)
    art = out["artifact"]
    assert art["status"] == "SHORTAGE" and art["allocation"] == []
    assert art["diagnostics"]["blockers"][0]["code"] == "BLK_SHORTAGE_REQUIRES_RELAXATION"
    monkeypatch.setattr(planmod, "shortage_penalty_p", real)


# ---- Gap 2: etaTaxUuid gate (hvccp/release_gates.py, enforced in Outbox.approve) ----
LINES = [{"sku": "S", "offer_id": "O1", "qty": 1, "route": "FUNDED"}, {"sku": "T", "offer_id": "O2", "qty": 1, "route": "TERMS"}]


@pytest.fixture(autouse=True)
def _allowlist_reset():
    saved = set(finance.ALLOWED_THIRD_PARTY_FUNDERS)
    finance.allowlist_change("add", "FND-1", "test-fixture")
    yield
    finance.ALLOWED_THIRD_PARTY_FUNDERS.clear(); finance.ALLOWED_THIRD_PARTY_FUNDERS.update(saved)


NOW = 1_800_000_000.0
FUNDER = "INVOLIV"


def _ev(**kw):
    e = {"hotel_id": "H1", "offer_id": "O1", "period": 1, "eta_tax_uuid": "U-1", "eta_verified": True, "eta_validation_status": "VALID", "eta_verified_at": NOW}
    e.update(kw)
    return [e]


def test_funded_requires_verified_eta_record_real_gate():
    with pytest.raises(ReleaseGateError) as e:
        assert_funded_releasable(LINES, None, "H1", 1, funder_id=FUNDER, now=NOW)
    assert e.value.code == ETA_CODE == "FUNDED_REQUIRES_VERIFIED_ETA_TAX_UUID"
    bads = ({"eta_tax_uuid": ""}, {"eta_tax_uuid": None}, {"eta_validation_status": "ACCEPTED"},
            {"eta_validation_status": "INVALID"}, {"eta_verified": "true"}, {"eta_verified": False},
            {"eta_verified_at": None}, {"eta_verified_at": NOW - 90000}, {"eta_verified_at": NOW + 99999})
    for bad in bads:
        with pytest.raises(ReleaseGateError):
            assert_funded_releasable(LINES, _ev(**bad), "H1", 1, funder_id=FUNDER, now=NOW)
    with pytest.raises(ReleaseGateError):
        assert_funded_releasable(LINES, _ev(period=2), "H1", 1, funder_id=FUNDER, now=NOW)
    assert assert_funded_releasable(LINES, _ev(), "H1", 1, funder_id=FUNDER, now=NOW) is True
    assert assert_funded_releasable([LINES[1]], None, "H1", 1, now=NOW) is True  # unrestricted TERMS unaffected


def test_restricted_terms_lines_and_funder_allowlist():
    from hvccp.release_gates import FUNDER_CODE
    net45 = [{"offer_id": "O1", "route": "TERMS", "terms_days": 45}]
    net60 = [{"offer_id": "O1", "route": "TERMS", "terms_days": 60}]
    for ln in (net45, net60, LINES[:1]):
        for fid in (None, "", "HV", "NATIVE_HV", "UNLISTED"):
            with pytest.raises(ReleaseGateError) as e:
                assert_funded_releasable(ln, _ev(), "H1", 1, funder_id=fid, now=NOW)
            assert e.value.code == FUNDER_CODE
        with pytest.raises(ReleaseGateError) as e:
            assert_funded_releasable(ln, None, "H1", 1, funder_id=FUNDER, now=NOW)
        assert e.value.code == ETA_CODE
        assert assert_funded_releasable(ln, _ev(), "H1", 1, funder_id="involiv", now=NOW) is True


def test_allowlist_change_is_logged_and_guarded(tmp_path):
    lp = str(tmp_path / "al.jsonl")
    with pytest.raises(ValueError):
        finance.allowlist_change("add", "NEWFUND", "", log_path=lp)
    with pytest.raises(finance.CreditGateError):
        finance.allowlist_change("add", "HV_X", "Mozi", log_path=lp)
    assert finance.credit_gate("NEWFUND")["reason"] == "FUNDER_NOT_ALLOWLISTED"
    e = finance.allowlist_change("add", "newfund", "Mozi", log_path=lp, ts="2026-12-01T00:00:00Z")
    assert e == {"action": "add", "funder_id": "NEWFUND", "approver": "Mozi", "timestamp": "2026-12-01T00:00:00Z"}
    assert finance.credit_gate("NEWFUND")["allowed"] is True
    finance.allowlist_change("remove", "NEWFUND", "Mozi", log_path=lp)
    assert finance.credit_gate("NEWFUND")["allowed"] is False
    assert len(open(lp).read().splitlines()) == 2
    assert finance.DEFAULT_ALLOWED_THIRD_PARTY_FUNDERS == frozenset({"INVOLIV"})


def test_eta_adapter_interface_only_mock():
    from hvccp.release_gates import EtaAdapter, verify_with_adapter

    class Mock(EtaAdapter):  # MOCK: interface only, not verified against ETA
        def __init__(self, st): self.st = st
        def details(self, u): return {"eta_tax_uuid": u, "eta_validation_status": self.st, "eta_verified_at": NOW}
    assert verify_with_adapter(Mock("VALID"), "U-1")["eta_verified"] is True
    assert verify_with_adapter(Mock("INVALID"), "U-1")["eta_verified"] is False
    with pytest.raises(NotImplementedError):
        verify_with_adapter(EtaAdapter(), "U-1")


def test_outbox_approve_refuses_funded_without_eta(tmp_path):
    import hvccp.ledger as L
    led = L.Ledger(str(tmp_path / "led.jsonl")) if hasattr(L, "Ledger") else None
    ob = Outbox(led, str(tmp_path / "ob.json"))
    h = "a" * 64
    art = {"status": "OPTIMAL", "allocation": [
        {"hotel_id": "H1", "supplier_ref": "S1", "period": 1, "sku": "S", "offer_id": "O1", "qty": 1,
         "unit_price_egp": "1.00", "route": "FUNDED", "conditional_on_eta_clearance": True}]}
    (iid,) = ob.create_intents(art, h)
    led.append("EXTRACTION_RELEASED", "release:" + h, {"artifactHash": h}, actor="human:Mona Ali")
    from hvccp.release_gates import FUNDER_CODE
    with pytest.raises(ReleaseGateError) as e:
        ob.approve(iid, "Mona Ali")
    assert e.value.code == FUNDER_CODE  # no allowlisted funder
    with pytest.raises(ReleaseGateError) as e:
        ob.approve(iid, "Mona Ali", funder_id=FUNDER)
    assert e.value.code == ETA_CODE
    import time
    ev = _ev(eta_verified_at=time.time())
    with pytest.raises(ReleaseGateError):
        ob.approve(iid, "Mona Ali", eta_evidence=ev)  # no allowlisted funder
    assert ob.approve(iid, "Mona Ali", eta_evidence=ev, funder_id=FUNDER)["status"] == "APPROVED_MOCK_NOT_SENT"


# ---- Gap 3: zero native HV credit (hvccp/finance.py credit_gate; enforced in problem.build_problem) ----
def test_credit_gate_real_code_blocks_native():
    for fid in ("HV", "hv_balance_sheet", "HV-NATIVE", "NATIVE_CREDIT", "", None):
        g = finance.credit_gate(fid)
        assert g["allowed"] is False and g["reason"] == "HV_NO_NATIVE_CREDIT"
        with pytest.raises(finance.CreditGateError) as e:
            finance.assert_credit_allowed(fid)
        assert e.value.code == "HV_NO_NATIVE_CREDIT"
    finance.ALLOWED_THIRD_PARTY_FUNDERS.discard("FND-1")
    assert finance.credit_gate("FND-1")["reason"] == "FUNDER_NOT_ALLOWLISTED"
    assert finance.credit_gate("INVOLIV")["allowed"] is True


def _rebate_profile():
    prof = copy.deepcopy(PROFILE)
    prof["policy"]["hotel_rebate_share_bps"] = 5000  # makes FUNDED non-dominated by TERMS, so the control has FUNDED options
    return prof


def _funded_case():
    prof = _rebate_profile()
    for seed in range(1, 13):
        recs = _records(seed=seed)
        if any(op.route == "FUNDED" for op in _problem(recs, prof).options):
            return recs, prof
    pytest.fail("no seed in 1..12 yields a FUNDED option for the control")


def test_engine_never_offers_funded_from_native_funder():
    recs, prof = _funded_case()  # control: third-party funder FND-1 yields FUNDED options
    native = copy.deepcopy(recs)
    for r in native:
        if r.get("record_type") == "funder":
            r["funder_id"] = "HV_NATIVE"
    P = _problem(native, prof)
    assert not any(op.route == "FUNDED" for op in P.options)
    assert any(n.get("code") == "HV_NO_NATIVE_CREDIT" for n in P.notes)


def test_no_funder_means_no_funded_even_if_viability_flag_off():
    recs, prof = _funded_case()
    recs = [r for r in recs if r.get("record_type") != "funder"]
    prof["policy"]["funded_route_requires_funder_viability"] = False
    P = _problem(recs, prof)
    assert not any(op.route == "FUNDED" for op in P.options)
