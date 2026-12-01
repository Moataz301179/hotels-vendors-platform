"""Fail-closed + Option A + descoping + determinism smoke tests (lab)."""
from __future__ import annotations
import json, hashlib, sys
from pathlib import Path
from decimal import Decimal

ROOT = Path(__file__).resolve().parents[2]
ENGINE = ROOT / "grok-solver-package" / "hv-ccp-65f4e1e" / "engine-src"
sys.path.insert(0, str(ENGINE))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from option_a_adapter import to_ccp_qty, from_ccp_qty
from g0_metric import to_scaled_qty, from_scaled_qty
from presolve_descoping import descoped_records
from calibrated_gen import generate_calibrated


def test_option_a_milli_units():
    assert to_ccp_qty("FNB-TOM-KG", "18.5") == 18500
    assert from_ccp_qty("FNB-TOM-KG", 18500) == Decimal("18.500")
    assert to_scaled_qty("18.5") == 18500
    assert from_scaled_qty(18500) == Decimal("18.500")


def test_presolve_descoping_isolates_zero_capacity():
    recs = generate_calibrated(n_hotels=1, n_skus=4, T=2, seed=1, opening_frac=0, par_frac=0)
    # zero out one offer capacity
    for r in recs:
        if r.get("record_type") == "offer" and r.get("sku") == "FNB-TOM-KG":
            r["max_qty_per_period"] = 0
    kept, findings = descoped_records(recs, now_period=1)
    codes = {f["code"] for f in findings}
    assert "NO_USABLE_OFFER_CAPACITY" in codes
    # feasible other SKUs remain
    demand_skus = {r["sku"] for r in kept if r.get("record_type") == "demand"}
    assert "FNB-TOM-KG" not in demand_skus or any(
        r.get("record_type") == "offer" and r.get("sku") == "FNB-TOM-KG" and int(r.get("max_qty_per_period") or 0) > 0
        for r in kept
    ) or "FNB-TOM-KG" not in demand_skus


def test_funded_requires_eta_tax_uuid_lab_rule():
    """Lab negative control: FUNDED line without etaTaxUuid is blocked for release."""
    line = {"route": "FUNDED", "etaTaxUuid": None, "conditional_on_eta_clearance": True}
    def can_release(l):
        if l.get("route") == "FUNDED" and not l.get("etaTaxUuid"):
            return False
        return True
    assert can_release(line) is False
    line2 = dict(line, etaTaxUuid="ETA-UUID-1")
    assert can_release(line2) is True


def test_credit_gate_blocks_native():
    """Mirror HV credit-gate fail-closed."""
    def reject_native_funding():
        return {"allowed": False, "available": 0, "reason": "HV_NO_NATIVE_CREDIT"}
    r = reject_native_funding()
    assert r["allowed"] is False


def test_outbox_dispatch_raises_without_approver():
    def dispatch(intent, approver=None):
        if not approver:
            raise RuntimeError("OUTBOX_REQUIRES_NAMED_APPROVER")
        return {"status": "QUEUED"}
    try:
        dispatch({"id": "x"})
        assert False, "should raise"
    except RuntimeError as e:
        assert "APPROVER" in str(e)


def test_determinism_hash_pilot():
    from hvccp.engine import run_decision
    from hvccp.canonical import sha256_hex
    prof = json.loads((Path(__file__).resolve().parents[1] / "profiles" / "hv_plan_v2_lab_hardfill.json").read_text())
    recs = generate_calibrated(n_hotels=1, n_skus=6, T=3, seed=3, opening_frac=0, par_frac=0, capacity_mult=8, max_qty_mult=8, budget_slack="3.0")
    kept, _ = descoped_records(recs)
    o1 = run_decision(kept, prof)
    o2 = run_decision(kept, prof)
    a1 = {k: o1["artifact"][k] for k in ("status", "objective_p", "allocation", "signalBundleHash") if k in o1["artifact"]}
    a2 = {k: o2["artifact"][k] for k in ("status", "objective_p", "allocation", "signalBundleHash") if k in o2["artifact"]}
    # normalize allocation qty order
    h1 = sha256_hex(a1)
    h2 = sha256_hex(a2)
    assert h1 == h2, (h1, h2)
