import json
import multiprocessing as mp
import os

import pytest

from hvccp.anchor import (AnchorError, AnchorStore, FileAnchorBackend, TrustAnchor, generate_keypair,
                          initialize_ledger)
from hvccp.gates import AnonymityError, assert_anonymous, hotel_visible_quarantine
from hvccp.ledger import Ledger, LedgerError, release_extraction


CLK = "2026-11-22T10:00:00Z"


def init(tmp_path, data="data", anchor="anchor"):
    """Explicit first-time initialisation; trust anchor fixture lives in owner/ (outside data/anchor)."""
    kp = generate_keypair(str(tmp_path / "k"))
    trust = str(tmp_path / "owner" / "trust.json")
    initialize_ledger(FileAnchorBackend(str(tmp_path / anchor)), kp, "t", str(tmp_path / data / "l.jsonl"), trust, CLK)
    return kp, trust


def mk(tmp_path):
    kp, trust = init(tmp_path)
    st = AnchorStore(FileAnchorBackend(str(tmp_path / "anchor")), "t", TrustAnchor.load(trust), signing_key_path=kp,
                     ledger_dir=str(tmp_path / "data"))
    return Ledger(str(tmp_path / "data" / "l.jsonl"), clock=lambda: CLK, anchor_store=st), st


def test_tail_truncation_detected(tmp_path):  # D3-F1 (High) fix
    L, st = mk(tmp_path)
    for i in range(5):
        L.append("E", f"k{i}", {"i": i})
    lines = open(L.path).read().splitlines()
    open(L.path, "w").write("\n".join(lines[:-2]) + "\n")
    Ledger.verify_events(L.read())  # chain alone still looks valid: that was the defect
    with pytest.raises(AnchorError, match="LEDGER_ROLLBACK|LEDGER_TRUNCATED"):
        L.verify()
    with pytest.raises(AnchorError):
        L.append("E", "k9", {})


def test_rewrite_detected(tmp_path):
    L, st = mk(tmp_path)
    for i in range(3):
        L.append("E", f"k{i}", {"i": i})
    ev = L.read()
    ev[2]["payload"] = {"i": 99}
    from hvccp.canonical import sha256_hex
    body = {k: v for k, v in ev[2].items() if k != "event_hash"}
    ev[2]["event_hash"] = sha256_hex(body)  # attacker recomputes the hash
    open(L.path, "w").write("".join(Ledger.line_form(e) + "\n" for e in ev))
    with pytest.raises(AnchorError, match="LEDGER_REWRITTEN"):
        L.verify()


def test_forged_anchor_rejected(tmp_path):
    L, st = mk(tmp_path)
    L.append("E", "k", {})
    cpf = st.backend._p("t", "checkpoints.jsonl")
    cps = [json.loads(x) for x in open(cpf).read().splitlines()]
    cps[-1]["body"]["count"] = 0          # forged body, original signature
    open(cpf, "w").write("".join(FileAnchorBackend.line_form(c) + "\n" for c in cps))
    with pytest.raises(AnchorError, match="signature invalid"):
        L.verify()
    other = generate_keypair(str(tmp_path / "k2"))   # a writer with an unpinned key is refused
    with pytest.raises(AnchorError, match="UNAUTHORIZED_SIGNING_KEY"):
        AnchorStore(FileAnchorBackend(str(tmp_path / "anchor")), "t", st.trust, signing_key_path=other)


def _worker(path, cp, kp, trust, n, wid):
    st = AnchorStore(FileAnchorBackend(cp), "t", TrustAnchor.load(trust), signing_key_path=kp)
    L = Ledger(path, clock=lambda: "2026-11-22T10:00:00Z", anchor_store=st)
    for i in range(n):
        L.append("E", f"w{wid}-{i}", {"w": wid, "i": i})


def test_concurrent_appends_locked(tmp_path):  # D3-F2 (Medium) fix
    kp, trust = init(tmp_path)
    path, cp = str(tmp_path / "data" / "l.jsonl"), str(tmp_path / "anchor")
    ps = [mp.get_context("fork").Process(target=_worker, args=(path, cp, kp, trust, 25, w)) for w in range(4)]
    [p.start() for p in ps]
    [p.join() for p in ps]
    assert all(p.exitcode == 0 for p in ps)
    st = AnchorStore(FileAnchorBackend(cp), "t", TrustAnchor.load(trust))   # verification-only: no private key
    L = Ledger(path, anchor_store=st)
    assert len(L.read()) == 100
    assert L.verify()


def test_idempotency_and_human_release(tmp_path):
    L, st = mk(tmp_path)
    e1, new1 = L.append("E", "same", {"a": 1})
    e2, new2 = L.append("E", "same", {"a": 1})
    assert new1 and not new2 and e1 == e2
    with pytest.raises(LedgerError):
        L.append("E", "same", {"a": 2})
    L.append("RUN_COMPLETED", "artifact:x", {"artifactHash": "x", "status": "OPTIMAL"})
    for bad in ("system", "agent:bot", "", " padded"):
        with pytest.raises(LedgerError):
            release_extraction(L, "x", bad)
    assert release_extraction(L, "x", "Moataz Ghani")[1]


def test_quarantine_anonymous_in_hotel_view():  # D3-F5
    q = [{"quarantine_id": "q1", "occurrence": 0, "gate": 2, "reason_code": "G2_BAD_DECIMAL", "field": "unit_price_egp",
          "detail": "bad value from SUP-REAL-77", "raw": {"supplier_ref": "SUP-REAL-77", "supplierName": "Acme Foods",
                                                           "CardName": "Acme", "unit_price_egp": "x"}}]
    v = hotel_visible_quarantine(q, "salt")
    s = json.dumps(v)
    assert "Acme" not in s and "SUP-REAL-77" not in s
    with pytest.raises(AnonymityError):
        assert_anonymous({"supplierName": "Acme"})


# ---- Phase-B D1 (High): rollback / missing anchor regressions
def _build(tmp_path, n=6):
    L, st = mk(tmp_path)
    for i in range(n):
        L.append("E", f"k{i}", {"i": i})
    return L, st


def test_d1_rollback_ledger_and_checkpoints_together_detected(tmp_path):
    L, st = _build(tmp_path)
    lines = open(L.path).read().splitlines()
    open(L.path, "w").write("\n".join(lines[:3]) + "\n")
    cpf = st.backend._p("t", "checkpoints.jsonl")
    cps = open(cpf).read().splitlines()
    open(cpf, "w").write("\n".join(cps[:3]) + "\n")   # attacker also rolls back the checkpoint log
    with pytest.raises(AnchorError, match="ROLLBACK"):
        L.verify()


def test_d1_verify_without_anchor_fails_closed(tmp_path):
    L, st = _build(tmp_path)
    bare = Ledger(L.path)
    with pytest.raises(AnchorError, match="ANCHOR_REQUIRED"):
        bare.verify()
    assert bare.verify_chain()


def test_d1_deleted_checkpoints_detected(tmp_path):
    L, st = _build(tmp_path)
    os.remove(st.backend._p("t", "checkpoints.jsonl"))
    with pytest.raises(AnchorError, match="ANCHOR_MISSING|ANCHOR_ROLLBACK"):
        L.verify()


def test_d1_counter_is_monotonic_and_anchor_must_be_external(tmp_path):
    L, st = _build(tmp_path)
    old = Ledger.verify_events  # publish an older checkpoint directly: refused
    with pytest.raises(AnchorError, match="COUNTER_REGRESSION"):
        st.checkpoint(L.read()[:2], "2026-11-22T10:00:00Z")
    with pytest.raises(AnchorError, match="ANCHOR_NOT_EXTERNAL"):
        AnchorStore(FileAnchorBackend(str(tmp_path / "data" / "anchor")), "t", st.trust, ledger_dir=str(tmp_path / "data"))
    os.symlink(str(tmp_path / "data"), str(tmp_path / "sneaky"))   # N3: symlink into the data dir is resolved
    with pytest.raises(AnchorError, match="ANCHOR_NOT_EXTERNAL"):
        AnchorStore(FileAnchorBackend(str(tmp_path / "sneaky" / "anc")), "t", st.trust, ledger_dir=str(tmp_path / "data"))
    assert old is Ledger.verify_events


def test_d1_unanchored_tail_detected(tmp_path):
    L, st = _build(tmp_path)
    bare = Ledger(L.path, clock=lambda: "2026-11-22T10:00:00Z")
    bare.append("E", "sneaky", {"x": 1})   # appended without publishing a checkpoint
    with pytest.raises(AnchorError, match="UNANCHORED_TAIL"):
        L.verify()
