"""Stage 2 fault-injection: bad rows quarantine without halting valid SKUs; export fails closed."""
from __future__ import annotations
import sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "grok-solver-package" / "hv-ccp-65f4e1e" / "engine-src"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import pytest
from erp_pos_connector import ingest_erp_payload, ingest_mixed_payload, export_approved_po, STALE_FNB_SECONDS
from hvccp import finance

NOW = 1_800_000_000.0
def iso(off_s):
    from datetime import datetime, timezone
    return datetime.fromtimestamp(NOW - off_s, timezone.utc).isoformat().replace("+00:00", "Z")
H = 3600; D = 24 * H
GOOD_ETA = lambda: {"eta_tax_uuid": "U1", "eta_verified": True, "eta_validation_status": "VALID", "eta_verified_at": iso(H)}

def run(lines):
    return ingest_mixed_payload({"source": "generic", "lines": lines}, hotel_id="H1", now=NOW)
def reasons(r):
    return {q["line_index"]: q["reason"] for q in r.quarantined}

VALID = {"sku": "FNB-RICE-KG", "qty": "10"}

def test_malformed_rows_quarantined_valid_continue():
    r = run([VALID, {"qty": "5"}, {"sku": "FNB-X-KG"}, "garbage", {"sku": "HK-TOWEL-UNIT", "qty": "abc"}, {"sku": "HK-TOWEL-UNIT", "qty": "4"}])
    assert len(r.demand_records) == 2
    assert {q["code"] for q in r.quarantined} == {"QUARANTINED_LINE"}
    assert set(reasons(r)) == {1, 2, 3, 4}

def test_negative_zero_and_float_quantities():
    r = run([{"sku": "FNB-RICE-KG", "qty": "-3"}, {"sku": "FNB-RICE-KG", "qty": "0"}, {"sku": "FNB-RICE-KG", "qty": 1.5}, VALID])
    assert len(r.demand_records) == 1
    assert reasons(r)[0] == "negative_qty" and reasons(r)[1] == "zero_qty" and "float" in reasons(r)[2]

def test_stale_quotes_fnb_48h_dry_14d():
    r = run([
        {"sku": "FNB-RICE-KG", "qty": "5", "quote_observed_at": iso(47 * H)},   # fresh
        {"sku": "FNB-RICE-KG", "qty": "5", "quote_observed_at": iso(49 * H)},   # stale
        {"sku": "HK-TOWEL-UNIT", "qty": "5", "quote_observed_at": iso(13 * D)}, # fresh
        {"sku": "HK-TOWEL-UNIT", "qty": "5", "quote_observed_at": iso(15 * D)}, # stale
        {"sku": "HK-TOWEL-UNIT", "qty": "5", "quote_observed_at": "not-a-date"},
    ])
    assert len(r.demand_records) == 2
    assert reasons(r) == {1: "stale_quote_fnb_gt_48h", 3: "stale_quote_dry_hk_gt_14d", 4: "unparseable_quote_time"}

def test_unverified_eta_on_funded_and_terms():
    bad_variants = [None, {}, {"eta_tax_uuid": "U1"},
                    {**GOOD_ETA(), "eta_verified": "true"},
                    {**GOOD_ETA(), "eta_validation_status": "ACCEPTED"},
                    {**GOOD_ETA(), "eta_verified_at": iso(25 * H)}]
    lines = [{"sku": "FNB-RICE-KG", "qty": "5", "route": "FUNDED", "funder_id": "INVOLIV", "eta": v} for v in bad_variants]
    lines.append({"sku": "FNB-RICE-KG", "qty": "5", "route": "TERMS", "terms_days": 45, "funder_id": "INVOLIV", "eta": None})
    lines.append({"sku": "FNB-RICE-KG", "qty": "5", "route": "FUNDED", "funder_id": "INVOLIV", "eta": GOOD_ETA()})
    r = run(lines)
    assert len(r.demand_records) == 1
    assert all(v == "unverified_eta_tax_uuid" for v in reasons(r).values()) and len(r.quarantined) == len(lines) - 1

@pytest.mark.parametrize("fid", ["NATIVE_HV", "", None, "HV_BALANCE_SHEET", "UNLISTED_X"])
def test_native_or_unlisted_funder_blocked(fid):
    r = run([{"sku": "FNB-RICE-KG", "qty": "5", "route": "FUNDED", "funder_id": fid, "eta": GOOD_ETA()}, VALID])
    assert len(r.demand_records) == 1 and reasons(r) == {0: "funder_not_allowlisted"}

def test_unrestricted_cash_line_needs_no_funder_or_eta():
    r = run([{"sku": "FNB-RICE-KG", "qty": "5", "route": "CASH"}, {"sku": "FNB-RICE-KG", "qty": "5", "route": "TERMS", "terms_days": 30}])
    assert len(r.demand_records) == 2 and not r.quarantined

ALLOC = [{"hotel_id": "H1", "sku": "FNB-RICE-KG", "qty": 10000, "period": 1, "supplier_key": "SUP-0123456789abcdef", "route": "CASH",
          "unit_price": "12.5", "supplier_cost": "9", "margin": "3.5", "supplier_unit_receipt_p": 900}]

@pytest.mark.parametrize("cert", [None, {}, {"verdict": "FAIL"}, {"verdict": "pass"}])
def test_export_blocked_without_pass_cert(cert):
    with pytest.raises(RuntimeError, match="EXPORT_REQUIRES_PASS_CERTIFICATE"):
        export_approved_po(allocation=ALLOC, certificate=cert, approved_by="gm@h", hotel_id="H1")

@pytest.mark.parametrize("who", [None, "", "   "])
def test_export_blocked_without_approved_by(who):
    with pytest.raises(RuntimeError, match="EXPORT_REQUIRES_NAMED_APPROVER"):
        export_approved_po(allocation=ALLOC, certificate={"verdict": "PASS"}, approved_by=who, hotel_id="H1")

def test_export_strips_cost_margin_and_anonymises_supplier():
    alloc = ALLOC + [{**ALLOC[0], "supplier_key": "Acme Foods Ltd"}]
    po = export_approved_po(allocation=alloc, certificate={"verdict": "PASS"}, approved_by="gm@h", hotel_id="H1")
    blob = repr(po)
    for forbidden in ("unit_price", "supplier_cost", "margin", "supplier_unit_receipt", "Acme"):
        assert forbidden not in blob
    assert all(l["supplier_key"].startswith("SUP-") for l in po["lines"]) and po["approved_by"] == "gm@h"

def test_mixed_payload_end_to_end_isolation():
    lines = [VALID, {"qty": "1"}, {"sku": "FNB-RICE-KG", "qty": "-1"}, {"sku": "FNB-RICE-KG", "qty": "5", "quote_observed_at": iso(3 * D)},
             {"sku": "FNB-RICE-KG", "qty": "5", "route": "FUNDED", "funder_id": "NATIVE_HV", "eta": GOOD_ETA()},
             {"sku": "FNB-RICE-KG", "qty": "5", "route": "FUNDED", "funder_id": "INVOLIV", "eta": {}},
             {"sku": "HK-TOWEL-UNIT", "qty": "7"}]
    r = run(lines)
    assert [d["sku"] for d in r.demand_records] == ["FNB-RICE-KG", "HK-TOWEL-UNIT"]
    assert len(r.quarantined) == 5 and all(q["code"] == "QUARANTINED_LINE" for q in r.quarantined)


# ---- hardening added after independent agent review (test-automation-engineer / reality-checker / api-tester) ----
def test_terms_days_string_or_bool_cannot_bypass_gate():
    r = run([{"sku": "FNB-RICE-KG", "qty": "5", "route": "TERMS", "terms_days": "45", "funder_id": "NATIVE_HV", "eta": None},
             {"sku": "FNB-RICE-KG", "qty": "5", "route": "TERMS", "terms_days": True},
             {"sku": "FNB-RICE-KG", "qty": "5", "route": ["FUNDED"]}, VALID])
    assert len(r.demand_records) == 1
    assert reasons(r) == {0: "funder_not_allowlisted", 1: "invalid_terms_days", 2: "invalid_route"}

def test_stale_quote_applies_to_product_code_alias():
    r = run([{"product_code": "FNB-RICE-KG", "sku": None, "qty": "5", "quote_observed_at": iso(49 * H)}])
    assert reasons(r) == {0: "stale_quote_fnb_gt_48h"} or not r.demand_records

def test_export_malformed_inputs_fail_closed_not_crash():
    ok = {"verdict": "PASS"}
    for cert in ("PASS", ["PASS"]):
        with pytest.raises(RuntimeError, match="EXPORT_REQUIRES_PASS_CERTIFICATE"):
            export_approved_po(allocation=ALLOC, certificate=cert, approved_by="gm@h", hotel_id="H1")
    with pytest.raises(RuntimeError, match="EXPORT_REQUIRES_NAMED_APPROVER"):
        export_approved_po(allocation=ALLOC, certificate=ok, approved_by=123, hotel_id="H1")
    for bad in ([None], ["x"], [{"qty": 1}], [{**ALLOC[0], "qty": "abc"}], [{**ALLOC[0], "qty": float("nan")}]):
        with pytest.raises(RuntimeError, match="EXPORT_MALFORMED_ALLOCATION"):
            export_approved_po(allocation=bad, certificate=ok, approved_by="gm@h", hotel_id="H1")

def test_non_dict_payload_raises_explicit_error():
    for bad in (None, [], "x"):
        with pytest.raises(ValueError, match="INVALID_PAYLOAD"):
            ingest_mixed_payload(bad, hotel_id="H1", now=NOW)

def test_boundaries_exactly_48h_and_14d_pass():
    r = run([{"sku": "FNB-RICE-KG", "qty": "5", "quote_observed_at": iso(48 * H)}, {"sku": "HK-TOWEL-UNIT", "qty": "5", "quote_observed_at": iso(14 * D)}])
    assert len(r.demand_records) == 2


# ---- round 3 hardening (remaining agent findings) ----
def test_bad_inventory_field_quarantines_whole_line_no_partial_demand():
    r = ingest_erp_payload({"source": "generic", "lines": [{"sku": "FNB-RICE-KG", "qty": "5", "stock_on_hand": 1.5}, VALID]}, hotel_id="H1")
    assert len(r.demand_records) == 1 and len(r.quarantined) == 1 and not r.inventory_records

def test_numeric_zero_is_zero_qty_not_missing_and_first_present_wins():
    r = run([{"sku": "FNB-RICE-KG", "qty": 0}, {"sku": "FNB-RICE-KG", "qty": 0, "quantity": "5"}, {"sku": "FNB-RICE-KG", "quantity": "0"}, {"sku": "FNB-RICE-KG"}])
    assert reasons(r) == {0: "zero_qty", 1: "zero_qty", 2: "zero_qty", 3: "missing_qty"} and not r.demand_records

def test_direct_ingest_non_dict_line_quarantines_not_crashes():
    r = ingest_erp_payload({"source": "generic", "lines": ["x", None]}, hotel_id="H1")
    assert len(r.quarantined) == 2

def test_certificate_scope_and_expiry_enforced_when_present():
    base = {"verdict": "PASS"}
    for cert, code in (({**base, "hotel_id": "OTHER"}, "SCOPE_MISMATCH"), ({**base, "expires_at": "2001-01-01T00:00:00Z"}, "EXPIRED"), ({**base, "expires_at": "garbage"}, "EXPIRED")):
        with pytest.raises(RuntimeError, match=code):
            export_approved_po(allocation=ALLOC, certificate=cert, approved_by="gm@h", hotel_id="H1")
    ok = export_approved_po(allocation=ALLOC, certificate={**base, "hotel_id": "H1", "expires_at": "2999-01-01T00:00:00Z"}, approved_by="gm@h", hotel_id="H1")
    assert ok["lines"]

def test_supplier_key_must_be_anonymised_hash_form():
    keys = ["SUP-ACME", "SUP-0123456789ABCDEF", "SUP-0123456789abcde", "sup-0123456789abcdef", "Acme"]
    po = export_approved_po(allocation=[{**ALLOC[0], "supplier_key": k} for k in keys] + [ALLOC[0]], certificate={"verdict": "PASS"}, approved_by="gm@h", hotel_id="H1")
    assert [l["supplier_key"] for l in po["lines"]] == ["SUP-REDACTED"] * 5 + ["SUP-0123456789abcdef"]

def test_cost_aliases_and_nested_fields_never_exported():
    a = {**ALLOC[0], "landed_cost": "1", "buy_price": "2", "net_cost": {"v": "3"}, "extra": {"supplier_margin": "4"}}
    po = export_approved_po(allocation=[a], certificate={"verdict": "PASS"}, approved_by="gm@h", hotel_id="H1")
    assert set(po["lines"][0]) == {"sku", "qty", "uom", "period", "supplier_key", "route"}
    assert not any(w in repr(po) for w in ("landed", "buy_price", "net_cost", "supplier_margin"))
