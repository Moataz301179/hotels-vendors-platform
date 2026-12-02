import json, pathlib, sys, time
_ENG = pathlib.Path(__file__).resolve().parents[2] / 'grok-solver-package' / 'hv-ccp-65f4e1e' / 'engine-src'
if _ENG.is_dir() and str(_ENG) not in sys.path:
    sys.path.insert(0, str(_ENG))
import pytest
from shadow_mode_runner import (ShadowRunner, ShadowModeError, ShadowDispatchBlocked, sign_certificate, verify_certificate)
import g4_shadow_audit as g4

KEY = b"k" * 32
ENV = {"SHADOW_MODE": "true", "HVCCP_SHADOW_HMAC_KEY": "k" * 32}
DEMAND = [{"record_type": "demand", "hotel_id": "H1", "sku": "S1", "period": 1, "qty": 10}]
ALLOC = [{"hotel_id": "H1", "sku": "S1", "period": 1, "qty": 10, "hotel_unit_price_p": 80}]
IDX = {("S1", 1): 100}
PASSC = {"verdict": "PASS"}


def test_refuses_without_shadow_mode_true():
    for v in (None, "false", "TRUE", "1", ""):
        env = dict(ENV)
        if v is None: env.pop("SHADOW_MODE")
        else: env["SHADOW_MODE"] = v
        with pytest.raises(ShadowModeError):
            ShadowRunner.from_env("H1", env)


def test_refuses_short_or_missing_key():
    with pytest.raises(ShadowModeError):
        ShadowRunner.from_env("H1", {"SHADOW_MODE": "true", "HVCCP_SHADOW_HMAC_KEY": "short"})
    with pytest.raises(ShadowModeError):
        ShadowRunner.from_env("H1", {"SHADOW_MODE": "true"})


def test_cycle_pass_signed_and_tamper_detected():
    r = ShadowRunner.from_env("H1", ENV)
    c = r.run_cycle(demand_records=DEMAND, allocation=ALLOC, actual_price_index=IDX, solver_certificate=PASSC, solver_cert_verified=True)
    assert c["body"]["verdict"] == "PASS" and c["body"]["shadow"] is True
    assert c["body"]["net_coverage_pct"] == 100.0 and abs(c["body"]["delta_quality_pct"] - 20.0) < 1e-9
    assert verify_certificate(c, KEY)
    c["body"]["verdict"] = "FAIL"
    assert not verify_certificate(c, KEY)
    assert not verify_certificate(sign_certificate({"a": 1}, KEY), b"x" * 32)


def test_cycle_fail_when_solver_cert_not_pass_or_low_delta():
    r = ShadowRunner.from_env("H1", ENV)
    c = r.run_cycle(demand_records=DEMAND, allocation=ALLOC, actual_price_index=IDX, solver_certificate={"verdict": "FAIL"})
    assert c["body"]["verdict"] == "FAIL" and "SOLVER_CERTIFICATE_NOT_PASS" in c["body"]["fail_reasons"]
    c2 = r.run_cycle(demand_records=DEMAND, allocation=[dict(ALLOC[0], hotel_unit_price_p=99)], actual_price_index=IDX, solver_certificate=PASSC, solver_cert_verified=True)
    assert c2["body"]["verdict"] == "FAIL" and "DELTA_QUALITY_BELOW_3PCT" in c2["body"]["fail_reasons"]
    c3 = r.run_cycle(demand_records=DEMAND, allocation=[], actual_price_index=IDX, solver_certificate=PASSC, solver_cert_verified=True)
    assert "COVERAGE_BELOW_90" in c3["body"]["fail_reasons"]
    c4 = r.run_cycle(demand_records=DEMAND, allocation=ALLOC, actual_price_index=IDX, solver_certificate=None)
    assert c4["body"]["verdict"] == "FAIL"


def test_dispatch_always_blocked_and_counted(tmp_path):
    p = tmp_path / "t.jsonl"
    r = ShadowRunner.from_env("H1", dict(ENV, HVCCP_SHADOW_TELEMETRY=str(p)), hovin_suppliers=frozenset({"SUP-HOVIN-1"}))
    for sup in ("SUP-HOVIN-1", "SUP-OTHER"):
        with pytest.raises(ShadowDispatchBlocked):
            r.dispatch_po(sup, {"sku": "S1", "qty": 1})
    assert r.stats["dispatch_blocked"] == 2 and r.stats["dispatch_executed"] == 0
    ev = [json.loads(l) for l in p.read_text().splitlines()]
    assert [e["hovin_supplier"] for e in ev] == [True, False]
    assert "price" not in p.read_text().lower()


def test_mirror_counts_blocked_unverified_eta_and_native_credit():
    r = ShadowRunner.from_env("H1", ENV)
    now = 1_800_000_000.0
    payload = {"source": "generic", "lines": [
        {"sku": "S1", "qty": 5, "uom": "unit", "route": "FUNDED", "funder_id": "NATIVE", "eta": None},
        {"sku": "S2", "qty": 5, "uom": "unit"},
    ]}
    res = r.mirror(payload, now=now)
    reasons = [q["reason"] for q in res.quarantined]
    assert r.stats["lines_quarantined"] == len(res.quarantined) >= 1
    assert r.stats["blocked_native_credit"] + r.stats["blocked_unverified_eta"] >= 1, reasons


def _chain(recs):
    import hashlib
    out, prev = [], "GENESIS"
    for i, r in enumerate(recs):
        line = json.dumps(dict(r, seq=i, prev=prev), sort_keys=True)
        out.append(line)
        prev = hashlib.sha256(line.encode()).hexdigest()
    return out


def _telemetry(tmp_path, days, bad=False, qrate=0.0, dispatch_executed=0, skip=()):
    base = 1_800_000_000
    lines = []
    for d in range(days):
        if d in skip: continue
        body = {"hotel_id": "H1", "shadow": True, "issued_at": base + d * 86400, "verdict": "PASS", "fail_reasons": [],
                "net_coverage_pct": 95.0, "delta_quality_pct": 5.0, "quarantine_rate": qrate,
                "cycle_lines_seen": 100, "cycle_lines_quarantined": int(qrate * 100), "solver_cert_verified": True,
                "blocked_unverified_eta": d, "blocked_native_credit": 0, "dispatch_blocked": 1,
                "dispatch_executed": dispatch_executed, "inputs_sha256": "x"}
        c = sign_certificate(body, KEY)
        if bad and d == 0: c["body"]["delta_quality_pct"] = 99.0
        lines.append({"type": "cycle", "ts": body["issued_at"], "certificate": c})
    return _chain(lines)


def test_g4_ready_with_7_days(tmp_path):
    rep = g4.audit(_telemetry(tmp_path, 7), KEY)
    assert rep["verdict"] == "G4_EVIDENCE_COMPLETE" and len(rep["days"]) == 7 and not rep["failed_checks"], rep["failed_checks"]
    assert rep["not_a_go_live_decision"] is True


def test_g4_not_ready_cases(tmp_path):
    assert "window_7_to_14_days_contiguous" in g4.audit(_telemetry(tmp_path, 6), KEY)["failed_checks"]
    assert "window_7_to_14_days_contiguous" in g4.audit(_telemetry(tmp_path, 15), KEY)["failed_checks"]
    assert "all_records_valid_and_signed" in g4.audit(_telemetry(tmp_path, 7, bad=True), KEY)["failed_checks"]
    assert "quarantine_rate_ok" in g4.audit(_telemetry(tmp_path, 7, qrate=0.2), KEY)["failed_checks"]
    assert "zero_outbound_dispatch_executed" in g4.audit(_telemetry(tmp_path, 7, dispatch_executed=1), KEY)["failed_checks"]
    assert "window_7_to_14_days_contiguous" in g4.audit(_telemetry(tmp_path, 9, skip=(3, 4, 5)), KEY)["failed_checks"]
    assert g4.audit([], KEY)["verdict"] == "G4_NOT_READY"
    assert g4.audit(["not json"], KEY)["verdict"] == "G4_NOT_READY"


def test_direct_construction_bypass_and_key_not_in_repr():
    with pytest.raises(ShadowModeError):
        ShadowRunner(hotel_id="H1", key=KEY)
    r = ShadowRunner.from_env("H1", ENV)
    assert "kkkk" not in repr(r)


def test_solver_cert_must_be_verified_by_caller():
    r = ShadowRunner.from_env("H1", ENV)
    c = r.run_cycle(demand_records=DEMAND, allocation=ALLOC, actual_price_index=IDX, solver_certificate=PASSC)
    assert c["body"]["verdict"] == "FAIL" and "SOLVER_CERTIFICATE_NOT_PASS" in c["body"]["fail_reasons"]


def test_inputs_hash_binds_price_index():
    r = ShadowRunner.from_env("H1", ENV)
    a = r.run_cycle(demand_records=DEMAND, allocation=ALLOC, actual_price_index=IDX, solver_certificate=PASSC, solver_cert_verified=True)
    b = r.run_cycle(demand_records=DEMAND, allocation=ALLOC, actual_price_index={("S1", 1): 101}, solver_certificate=PASSC, solver_cert_verified=True)
    assert a["body"]["inputs_sha256"] != b["body"]["inputs_sha256"]


def test_per_cycle_quarantine_and_chained_telemetry_roundtrip(tmp_path):
    p = tmp_path / "t.jsonl"
    r = ShadowRunner.from_env("H1", dict(ENV, HVCCP_SHADOW_TELEMETRY=str(p)))
    r.stats["lines_seen"], r.stats["lines_quarantined"] = 10, 5
    c1 = r.run_cycle(demand_records=DEMAND, allocation=ALLOC, actual_price_index=IDX, solver_certificate=PASSC, solver_cert_verified=True)
    r.stats["lines_seen"] += 10
    c2 = r.run_cycle(demand_records=DEMAND, allocation=ALLOC, actual_price_index=IDX, solver_certificate=PASSC, solver_cert_verified=True)
    assert c1["body"]["quarantine_rate"] == 0.5 and c2["body"]["quarantine_rate"] == 0.0
    lines = p.read_text().splitlines()
    assert [json.loads(l)["seq"] for l in lines] == [0, 1]
    rep = g4.audit(lines, KEY)
    assert rep["invalid"]["chain_breaks"] == 0 and rep["invalid"]["bad_signature"] == 0
    tampered = [lines[1], lines[0]]
    assert g4.audit(tampered, KEY)["invalid"]["chain_breaks"] >= 1


def test_audit_validates_schema_and_averages_over_valid_values(tmp_path):
    body = {"hotel_id": "H1", "shadow": False, "issued_at": "x", "verdict": "PASS"}
    line = _chain([{"type": "cycle", "certificate": sign_certificate(body, KEY)}])
    rep = g4.audit(line, KEY)
    assert rep["verdict"] == "G4_NOT_READY" and rep["invalid"]["bad_schema"] == 1
    assert not verify_certificate({"alg": "HMAC-SHA256", "body": {"a": 1}, "signature": 5}, KEY)
    assert "all_records_valid_and_signed" in g4.audit(_telemetry(tmp_path, 7), KEY, hotel_id="OTHER")["failed_checks"]
