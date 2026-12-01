import hashlib
import json

import pytest
from fastapi.testclient import TestClient

from bench.gen import generate
from hvccp.api import State, create_app
from hvccp.integration.ghost import validate_ghost_shape

KEYS = {"ops4": {"tenant": "tnt_a", "tier": 4, "role": "ops", "salt": "sa"},
        "hotel2": {"tenant": "tnt_a", "tier": 2, "role": "hotel", "salt": "sa", "hotel_id": "HTL-0000"},
        "fund4": {"tenant": "tnt_a", "tier": 4, "role": "funder", "salt": "sa"},
        "ins1": {"tenant": "tnt_a", "tier": 1, "role": "ops", "salt": "sa"},
        "ops_b": {"tenant": "tnt_b", "tier": 4, "role": "ops", "salt": "sb"}}


@pytest.fixture(scope="module")
def client(tmp_path_factory):
    d = tmp_path_factory.mktemp("api")
    kf = d / "keys.json"
    kf.write_text(json.dumps({hashlib.sha256(k.encode()).hexdigest(): v for k, v in KEYS.items()}))
    from hvccp.labinit import lab_state
    return TestClient(create_app(lab_state(str(d / "lab"), str(kf))))  # explicit lab init + trust fixture


def H(k):
    return {"X-API-Key": k}


@pytest.fixture(scope="module")
def decided(client):
    r = client.post("/v1/decisions", headers=H("ops4"), json={"records": generate(n_hotels=1, n_skus=6, T=4, seed=3)})
    assert r.status_code == 200, r.text
    return r.json()


def test_auth_and_tiers(client):
    assert client.get("/v1/health").status_code == 401
    assert client.get("/v1/health", headers=H("nope")).status_code == 401
    assert client.get("/v1/health", headers=H("ins1")).json()["ledger"] == "VERIFIED"
    assert client.post("/v1/decisions", headers=H("ins1"), json={"records": []}).status_code == 403
    r = client.post("/v1/decisions", headers=H("hotel2"), json={"records": generate(n_hotels=2, n_skus=2, T=2, seed=1)})
    assert r.status_code == 403


def test_ops_decision(decided):
    a = decided["artifact"]
    assert a["status"] == "OPTIMAL" and a["certificate"]["verdict"] == "PASS"


def test_hotel_view_anonymous_and_float_quarantined(client):
    recs = generate(n_hotels=1, n_skus=6, T=4, seed=3)
    o = next(x for x in recs if x["record_type"] == "offer")
    o["unit_price_egp"] = float(o["unit_price_egp"])
    body = json.dumps({"records": recs})
    r = client.post("/v1/decisions", headers={**H("hotel2"), "Content-Type": "application/json"}, content=body)
    assert r.status_code == 200, r.text
    v = r.json()
    assert v["counts"]["quarantined"] == 1
    assert v["quarantine"] == [] and v["other_quarantined_count"] == 1  # supplier-side record: not this hotel's (D3)
    s = json.dumps(v)
    for banned in ('"supplier_ref"', "supplier_unit_receipt_p", '"OF-0', "SUP-00"):
        assert banned not in s.replace('"supplier_key"', "")
    assert all(ln["supplier_key"].startswith("SUP-") and len(ln["supplier_key"]) == 20 for ln in v["allocation"])


def test_tenant_isolation(client, decided):
    assert client.get(f"/v1/decisions/{decided['artifactHash']}", headers=H("ops_b")).status_code == 404
    assert client.get(f"/v1/decisions/{decided['artifactHash']}", headers=H("ops4")).status_code == 200
    assert client.get("/v1/decisions/..%2F..%2Fetc", headers=H("ops4")).status_code in (400, 404)


def test_release_outbox_evidence(client, decided, funder_fnd1):
    h = decided["artifactHash"]
    assert client.post("/v1/releases", headers=H("ops4"), json={"decision_id": h, "approver": "agent:x"}).status_code == 409
    ids = client.post("/v1/outbox", headers=H("ops4"), json={"decision_id": h}).json()["intent_ids"]
    assert client.post(f"/v1/outbox/{ids[0]}/approve", headers=H("ops4"), json={"approver": "Moataz Ghani"}).status_code == 409
    assert client.post("/v1/releases", headers=H("ops4"), json={"decision_id": h, "approver": "Moataz Ghani"}).status_code == 200
    it = next(i for i in client.get("/v1/outbox", headers=H("ops4")).json()["intents"] if i["intent_id"] == ids[0])
    funded = [ln for ln in it["lines"] if ln["route"] == "FUNDED" or (ln["route"] == "TERMS" and ln.get("terms_days") in (45, 60))]
    if funded:  # FUNDED lines cannot be approved without a verified etaTaxUuid (fail closed)
        r0 = client.post(f"/v1/outbox/{ids[0]}/approve", headers=H("ops4"), json={"approver": "Moataz Ghani"})
        assert r0.status_code == 409 and "RESTRICTED_LINE_REQUIRES_ALLOWLISTED_FUNDER" in r0.text
        r1 = client.post(f"/v1/outbox/{ids[0]}/approve", headers=H("ops4"), json={"approver": "Moataz Ghani", "funder_id": "FND-1"})
        assert r1.status_code == 409 and "FUNDED_REQUIRES_VERIFIED_ETA_TAX_UUID" in r1.text
    ev = [{"hotel_id": it["hotel_id"], "offer_id": ln["offer_id"], "period": it["period"], "eta_tax_uuid": "ETA-TEST-1", "eta_verified": True, "eta_validation_status": "VALID", "eta_verified_at": __import__("time").time()}
          for ln in funded]
    r = client.post(f"/v1/outbox/{ids[0]}/approve", headers=H("ops4"), json={"approver": "Moataz Ghani", "eta_evidence": ev, "funder_id": "FND-1"})
    assert r.json()["status"] == "APPROVED_MOCK_NOT_SENT"
    pack = client.get(f"/v1/evidence/{h}", headers=H("fund4")).json()
    v = client.post("/v1/evidence/verify", headers=H("fund4"), json={"pack": pack}).json()
    assert v["verdict"] == "VERIFIED", v
    pack["artifact"]["objective_p"] -= 1
    assert client.post("/v1/evidence/verify", headers=H("fund4"), json={"pack": pack}).json()["verdict"] == "REJECTED"
    assert client.get(f"/v1/evidence/{h}", headers=H("hotel2")).status_code == 403


def test_shadow_ghost_autonomy(client, decided):
    h = decided["artifactHash"]
    obj = decided["artifact"]["objective_p"]
    r = client.post("/v1/shadow/score", headers=H("ops4"), json={"decision_id": h, "category": "FNB", "actual_cost_p": obj * 110 // 100})
    assert r.status_code == 200 and r.json()["level"] == "L0" and len(r.json()["findings"]) == 1
    fs = client.get("/v1/ghost/findings", headers=H("ins1")).json()["findings"]
    assert fs and all(validate_ghost_shape(f) == [] for f in fs)
    r = client.post("/v1/autonomy/promote", headers=H("ops4"), json={"category": "FNB", "approver": "Moataz Ghani"})
    assert r.status_code == 409 and "shadow cycles" in r.json()["detail"]
    for _ in range(7):
        client.post("/v1/shadow/score", headers=H("ops4"), json={"decision_id": h, "category": "FNB", "actual_cost_p": obj + 1000})
    assert client.post("/v1/autonomy/promote", headers=H("ops4"), json={"category": "FNB", "approver": "agent:bot"}).status_code == 409
    r = client.post("/v1/autonomy/promote", headers=H("ops4"), json={"category": "FNB", "approver": "Moataz Ghani"})
    assert r.status_code == 200 and r.json()["level"] == "L1"


def test_hash_endpoint_matches_python(client):
    from hvccp.canonical import sha256_hex
    o = {"b": [1, {"z": "ط"}], "a": None}
    assert client.post("/v1/verify/hash", headers=H("ins1"), json={"object": o}).json()["sha256"] == sha256_hex(o)
    assert client.post("/v1/verify/hash", headers=H("ins1"), json={"object": {"x": 0.5}}).status_code == 422


def test_d5_api_rejects_duplicate_json_keys(client):
    body = '{"records": [], "records": [{"record_type": "x"}]}'
    r = client.post("/v1/decisions", headers={**H("hotel2"), "Content-Type": "application/json"}, content=body)
    assert r.status_code == 400 and "duplicate" in r.text
