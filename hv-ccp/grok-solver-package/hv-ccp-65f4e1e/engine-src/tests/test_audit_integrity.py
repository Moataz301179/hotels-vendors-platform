"""Adversarial regression tests for ledger audit-history integrity (reviewer N1, plus N3).

Threat model of THIS LAB (see docs/RELEASE-READINESS.md §2c):
  attacker-writable : <lab>/var (ledger), <lab>/var.anchor (checkpoints + counter), <lab>/keys (signing key)
  NOT attacker-writable (assumed) : <lab>/owner-trust/trust_anchor.json, a LABELLED TEST FIXTURE standing in
      for an owner-controlled external trust anchor, plus the verifier code and its configuration.
The fixture is an assumption, not real external pinning.
"""
import json
import os
import shutil
import subprocess
import sys

import pytest

from hvccp.anchor import (LAB_TRUST_LABEL, AnchorError, AnchorStore, FileAnchorBackend, StaticFreshnessWitness,
                          TrustAnchor, generate_keypair, initialize_ledger)
from hvccp.labinit import init_lab
from hvccp.ledger import Ledger

CLK = "2026-11-22T10:00:00Z"
ATTACKER_DIRS = ("data_dir", "anchor_dir", "key_dir")


def writer(p, trust_path=None, key=None):
    st = AnchorStore(FileAnchorBackend(p["anchor_dir"]), p["ledger_id"], TrustAnchor.load(trust_path or p["trust_anchor"]),
                     signing_key_path=key or p["signing_key"], ledger_dir=p["data_dir"])
    return Ledger(os.path.join(p["data_dir"], "ledger.jsonl"), clock=lambda: CLK, anchor_store=st)


def verifier(p, trust_path="__configured__"):
    """What an auditor runs: identity ONLY from the configured trust anchor; no private key."""
    tp = p["trust_anchor"] if trust_path == "__configured__" else trust_path
    trust = TrustAnchor.load(tp, forbidden_dirs=(p["data_dir"], p["anchor_dir"], p["key_dir"]))
    st = AnchorStore(FileAnchorBackend(p["anchor_dir"]), p["ledger_id"], trust, ledger_dir=p["data_dir"])
    return Ledger(os.path.join(p["data_dir"], "ledger.jsonl"), anchor_store=st)


@pytest.fixture
def lab(tmp_path):
    p = init_lab(str(tmp_path / "lab"), signed_at=CLK)
    L = writer(p)
    for i in range(6):
        L.append("E", f"k{i}", {"i": i})
    rep = verifier(p).verify()
    assert rep["verdict"] == "VERIFIED" and rep["count"] == 6 and rep["checkpoints"] == 7
    assert json.load(open(p["trust_anchor"]))["label"] == LAB_TRUST_LABEL
    return p


def _forge_history(p, n=4, key_dir=None):
    """Attacker: fresh key, fresh genesis + checkpoints + counter, fresh (validly chained) ledger.
    It writes its OWN trust file inside attacker-writable state. It forges directly (sign + publish),
    since a real attacker is not bound by initialize_ledger's guards."""
    from hvccp.anchor import TRUST_SCHEMA, _genesis_body, fingerprint, load_private, public_b64, sign_checkpoint
    from hvccp.canonical import sha256_hex
    kd = key_dir or p["key_dir"]
    shutil.rmtree(kd, ignore_errors=True)
    key = generate_keypair(kd)                                   # substituted signing key
    pub = public_b64(load_private(key))
    gen = sign_checkpoint(_genesis_body(p["ledger_id"], CLK, fingerprint(pub)), load_private(key))
    be = FileAnchorBackend(p["anchor_dir"])
    be.publish(p["ledger_id"], gen)
    fake_trust = os.path.join(kd, "attacker_trust.json")
    json.dump({"schema": TRUST_SCHEMA, "ledger_id": p["ledger_id"], "genesis_checkpoint_hash": sha256_hex(gen["body"]),
               "trusted_keys": [{"public_key_b64": pub, "fingerprint_sha256": fingerprint(pub)}]}, open(fake_trust, "w"))
    t = TrustAnchor(p["ledger_id"], {fingerprint(pub): pub}, sha256_hex(gen["body"]))
    st = AnchorStore(be, p["ledger_id"], t, signing_key_path=key)
    L = Ledger(os.path.join(p["data_dir"], "ledger.jsonl"), clock=lambda: CLK, anchor_store=st)
    for i in range(n):
        L.append("E", f"forged{i}", {"i": -i})
    assert L.verify()["verdict"] == "VERIFIED"   # self-consistent against the ATTACKER's own identity
    return key, fake_trust


# ---- Attack 1 (N1): delete the checkpoints, substitute a new key and a forged history
def test_attack1_delete_checkpoint_substitute_key_and_forged_history(lab):
    p = lab
    # 1a: deleting checkpoints + counter alone never looks like a fresh install
    for f in os.listdir(p["anchor_dir"]):
        os.remove(os.path.join(p["anchor_dir"], f))
    with pytest.raises(AnchorError, match="ANCHOR_MISSING: history exists"):
        verifier(p).verify()
    with pytest.raises(AnchorError, match="INIT_REFUSED_EXISTING_HISTORY"):   # cannot "re-initialise" over history
        initialize_ledger(FileAnchorBackend(p["anchor_dir"]), p["signing_key"], p["ledger_id"],
                          os.path.join(p["data_dir"], "ledger.jsonl"), os.path.join(p["key_dir"], "t2.json"), CLK)
    # 1b: substitute key + forged history + fresh checkpoints
    os.remove(os.path.join(p["data_dir"], "ledger.jsonl"))
    key, _ = _forge_history(p)
    with pytest.raises(AnchorError, match="UNAUTHORIZED_KEY_REPLACEMENT"):
        verifier(p).verify()
    with pytest.raises(AnchorError, match="UNAUTHORIZED_SIGNING_KEY"):        # the new key cannot become a writer either
        writer(p, key=key)


# ---- Attack 2: replace ALL attacker-writable state together; independent test anchor unchanged
def test_attack2_replace_all_attacker_writable_state(lab):
    p = lab
    before = open(p["trust_anchor"], "rb").read()
    for k in ATTACKER_DIRS:
        shutil.rmtree(p[k])
    os.makedirs(p["data_dir"])
    _forge_history(p, n=9)    # longer than the real history, own key, own genesis, own counter, own trust file
    assert open(p["trust_anchor"], "rb").read() == before
    with pytest.raises(AnchorError, match="UNAUTHORIZED_KEY_REPLACEMENT"):
        verifier(p).verify()
    # pointing the verifier at the attacker's trust file is refused (it lives in attacker-writable state)
    with pytest.raises(AnchorError, match="TRUST_ANCHOR_NOT_INDEPENDENT"):
        verifier(p, os.path.join(p["key_dir"], "attacker_trust.json")).verify()


# ---- Attack 3: restore an OLDER valid log + matching checkpoints (original key)
def test_attack3_rollback_to_older_valid_state_needs_independent_freshness(lab, tmp_path):
    p = lab
    snap = tmp_path / "snap"
    for k in ("data_dir", "anchor_dir"):                       # attacker snapshot at count 6
        shutil.copytree(p[k], snap / k)
    L = writer(p)
    for i in range(6, 10):
        L.append("E", f"k{i}", {"i": i})                       # real history grows to 10
    assert verifier(p).verify()["count"] == 10
    for k in ("data_dir", "anchor_dir"):                       # restore old log + checkpoints + counter together
        shutil.rmtree(p[k])
        shutil.copytree(snap / k, p[k])
    # HONEST RESULT: signatures, genesis and chain are all valid, so local evidence cannot detect this.
    rep = verifier(p).verify()
    assert rep["verdict"] == "VERIFIED" and rep["count"] == 6 and rep["freshness"] == "NOT_PROVEN"
    # fail-closed mode refuses to vouch without freshness evidence
    with pytest.raises(AnchorError, match="FRESHNESS_REQUIRED"):
        verifier(p).verify(require_freshness=True)
    # with INDEPENDENT freshness evidence (here a test-held witness standing in for an external high-water read) it is caught
    with pytest.raises(AnchorError, match="FRESHNESS_ROLLBACK"):
        verifier(p).verify(freshness=StaticFreshnessWitness({p["ledger_id"]: 10}))
    assert verifier(p).verify(freshness=StaticFreshnessWitness({p["ledger_id"]: 6}))["freshness"] == "WITNESSED"
    with pytest.raises(AnchorError, match="FRESHNESS_UNAVAILABLE"):
        verifier(p).verify(freshness=StaticFreshnessWitness({}))


# ---- Attack 4: missing or incorrect trusted-anchor configuration fails closed
def test_attack4_missing_or_wrong_trust_anchor_fails_closed(lab, tmp_path):
    p = lab
    with pytest.raises(AnchorError, match="TRUST_ANCHOR_MISSING"):
        verifier(p, None)
    with pytest.raises(AnchorError, match="TRUST_ANCHOR_MISSING"):
        verifier(p, str(tmp_path / "nope.json"))
    owner = tmp_path / "owner2"
    owner.mkdir()
    doc = json.load(open(p["trust_anchor"]))
    cases = {
        "malformed.json": ("{not json", "TRUST_ANCHOR_INVALID"),
        "dupkey.json": ('{"schema": "x", "schema": "ccp.trust_anchor/1"}', "TRUST_ANCHOR_INVALID"),
        "badfp.json": (json.dumps({**doc, "trusted_keys": [{**doc["trusted_keys"][0], "fingerprint_sha256": "0" * 64}]}),
                       "TRUST_ANCHOR_INVALID"),
        "nokeys.json": (json.dumps({**doc, "trusted_keys": []}), "TRUST_ANCHOR_INVALID"),
        "wrongschema.json": (json.dumps({**doc, "schema": "other/1"}), "TRUST_ANCHOR_INVALID"),
    }
    for name, (text, code) in cases.items():
        (owner / name).write_text(text)
        with pytest.raises(AnchorError, match=code):
            verifier(p, str(owner / name))
    (owner / "otherledger.json").write_text(json.dumps({**doc, "ledger_id": "other"}))
    with pytest.raises(AnchorError, match="TRUST_ANCHOR_MISMATCH"):
        verifier(p, str(owner / "otherledger.json"))
    (owner / "badgenesis.json").write_text(json.dumps({**doc, "genesis_checkpoint_hash": "a" * 64}))
    with pytest.raises(AnchorError, match="GENESIS_MISMATCH"):
        verifier(p, str(owner / "badgenesis.json")).verify()
    other = init_lab(str(tmp_path / "otherlab"), signed_at=CLK)   # a valid anchor for a different key
    with pytest.raises(AnchorError, match="UNAUTHORIZED_KEY_REPLACEMENT"):
        verifier(p, other["trust_anchor"]).verify()
    # trust file inside attacker-writable state, directly or via symlink (N3), is refused
    shutil.copy(p["trust_anchor"], os.path.join(p["data_dir"], "t.json"))
    with pytest.raises(AnchorError, match="TRUST_ANCHOR_NOT_INDEPENDENT"):
        verifier(p, os.path.join(p["data_dir"], "t.json"))
    os.symlink(p["data_dir"], str(tmp_path / "looks_external"))
    with pytest.raises(AnchorError, match="TRUST_ANCHOR_NOT_INDEPENDENT"):
        verifier(p, str(tmp_path / "looks_external" / "t.json"))
    # a ledger store without any trust anchor cannot even be built
    with pytest.raises(AnchorError, match="TRUST_ANCHOR_MISSING"):
        AnchorStore(FileAnchorBackend(p["anchor_dir"]), p["ledger_id"], None)


def test_attack4_api_and_cli_fail_closed_without_trust_config(lab, tmp_path, monkeypatch):
    from hvccp.api import State
    monkeypatch.delenv("HVCCP_TRUST_ANCHOR", raising=False)
    with pytest.raises(AnchorError, match="TRUST_ANCHOR_MISSING"):
        State(p := lab["data_dir"], anchor_dir=lab["anchor_dir"])
    env = {k: v for k, v in os.environ.items() if not k.startswith("HVCCP_")}
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    r = subprocess.run([sys.executable, "-m", "hvccp.cli", "verify-ledger", "--data-dir", p, "--anchor-dir", lab["anchor_dir"]],
                       capture_output=True, text=True, cwd=root, env=env)
    assert r.returncode == 1 and "TRUST_ANCHOR_MISSING" in r.stdout
    r = subprocess.run([sys.executable, "-m", "hvccp.cli", "verify-ledger", "--data-dir", p, "--anchor-dir", lab["anchor_dir"],
                        "--trust-anchor", lab["trust_anchor"]], capture_output=True, text=True, cwd=root, env=env)
    assert r.returncode == 0 and json.loads(r.stdout)["freshness"] == "NOT_PROVEN"


# ---- supporting checks: missing required checkpoints, inconsistent history, no implicit fresh install
def test_missing_middle_checkpoint_and_inconsistent_history_rejected(lab):
    p = lab
    cpf = os.path.join(p["anchor_dir"], f"{p['ledger_id']}.checkpoints.jsonl")
    lines = open(cpf).read().splitlines()
    open(cpf, "w").write("\n".join(lines[:3] + lines[4:]) + "\n")      # drop checkpoint #3
    with pytest.raises(AnchorError, match="CHECKPOINT_CHAIN_BROKEN"):
        verifier(p).verify()
    open(cpf, "w").write("\n".join(lines) + "\n")
    lp = os.path.join(p["data_dir"], "ledger.jsonl")
    ev = [json.loads(x) for x in open(lp).read().splitlines()]
    from hvccp.canonical import sha256_hex
    prev = None
    for e in ev:                                                        # rewrite event 2 and re-chain everything
        if e["seq"] == 2:
            e["payload"] = {"i": 999}
        if prev:
            e["prev_hash"] = prev
        e["event_hash"] = sha256_hex({k: v for k, v in e.items() if k != "event_hash"})
        prev = e["event_hash"]
    open(lp, "w").write("".join(Ledger.line_form(e) + "\n" for e in ev))
    with pytest.raises(AnchorError, match="LEDGER_REWRITTEN"):
        verifier(p).verify()


def test_uninitialised_ledger_is_never_a_fresh_install(tmp_path):
    p = init_lab(str(tmp_path / "lab"), signed_at=CLK)
    shutil.rmtree(p["anchor_dir"])
    with pytest.raises(AnchorError, match="ANCHOR_MISSING: no genesis"):
        verifier(p).verify()
    with pytest.raises(AnchorError, match="ANCHOR_MISSING"):
        writer(p).append("E", "k", {})      # appends refuse too; only explicit init creates a genesis


def test_limit_holder_of_original_private_key_is_not_stopped_locally(lab):
    """DOCUMENTED LIMIT (not a protection): an attacker who can READ the original private key can
    replay the deterministic genesis and sign a shorter replacement history. Only independent
    freshness evidence (count, ideally head hash) from outside the attacker's reach detects it."""
    p = lab
    gen = json.loads(open(os.path.join(p["anchor_dir"], f"{p['ledger_id']}.checkpoints.jsonl")).readline())
    for k in ("data_dir", "anchor_dir"):
        shutil.rmtree(p[k])
    os.makedirs(p["data_dir"])
    FileAnchorBackend(p["anchor_dir"]).publish(p["ledger_id"], gen)
    L = writer(p)                            # original (stolen) key + owner trust: accepted as a writer
    for i in range(3):
        L.append("E", f"replacement{i}", {"i": i})
    assert verifier(p).verify()["freshness"] == "NOT_PROVEN"
    with pytest.raises(AnchorError, match="FRESHNESS_ROLLBACK"):
        verifier(p).verify(freshness=StaticFreshnessWitness({p["ledger_id"]: 6}))


# ---- Phase-B3 V1: trust file inside the signing-key dir / any configured writable dir is refused
def test_v1_trust_in_signing_key_dir_or_configured_writable_dir_refused(lab, tmp_path, monkeypatch):
    from hvccp.api import State
    p = lab
    kt = os.path.join(p["key_dir"], "trust.json")
    shutil.copy(p["trust_anchor"], kt)
    # verification-only State (no signing key configured), exactly the reviewer's repro: refused by key adjacency
    with pytest.raises(AnchorError, match="TRUST_ANCHOR_NOT_INDEPENDENT"):
        State(p["data_dir"], None, trust_anchor=kt, anchor_dir=p["anchor_dir"])
    # writer State with the signing key configured: refused as inside the signing-key dir
    with pytest.raises(AnchorError, match="TRUST_ANCHOR_NOT_INDEPENDENT"):
        State(p["data_dir"], None, trust_anchor=kt, anchor_dir=p["anchor_dir"], signing_key=p["signing_key"])
    # via a symlink that looks external
    os.symlink(p["key_dir"], str(tmp_path / "innocent"))
    with pytest.raises(AnchorError, match="TRUST_ANCHOR_NOT_INDEPENDENT"):
        TrustAnchor.load(str(tmp_path / "innocent" / "trust.json"), signing_key_path=p["signing_key"])
    # any operator-configured attacker-writable dir (HVCCP_WRITABLE_DIRS), symlinks resolved
    extra = tmp_path / "shared_upload"
    extra.mkdir()
    shutil.copy(p["trust_anchor"], str(extra / "t.json"))
    assert TrustAnchor.load(str(extra / "t.json"))            # accepted until the dir is declared writable
    monkeypatch.setenv("HVCCP_WRITABLE_DIRS", str(extra))
    with pytest.raises(AnchorError, match="TRUST_ANCHOR_NOT_INDEPENDENT"):
        TrustAnchor.load(str(extra / "t.json"))
    monkeypatch.delenv("HVCCP_WRITABLE_DIRS")
    # explicit init also refuses to write the trust file into the signing-key dir
    q = tmp_path / "fresh"
    k = generate_keypair(str(q / "keys"))
    with pytest.raises(AnchorError, match="TRUST_ANCHOR_NOT_INDEPENDENT"):
        initialize_ledger(FileAnchorBackend(str(q / "anc")), k, "t", str(q / "var" / "l.jsonl"), str(q / "keys" / "trust.json"), CLK)
    # the owner fixture itself is still accepted
    assert State(p["data_dir"], None, trust_anchor=p["trust_anchor"], anchor_dir=p["anchor_dir"]).ledger.verify()


# ---- Phase-B3 V2: strict, byte-canonical ledger and checkpoint lines
def _lines(f):
    return open(f, encoding="utf-8").read().split("\n")[:-1]


def _write(f, ls, end="\n"):
    open(f, "w", encoding="utf-8").write("\n".join(ls) + end)


def test_v2_ledger_lines_strict_and_canonical(lab):
    from hvccp.ledger import LedgerError
    p = lab
    lp = os.path.join(p["data_dir"], "ledger.jsonl")
    orig = _lines(lp)
    hidden = orig[2].replace('"payload": {', '"payload": {"i": 1002, ', 1)          # reviewer's hidden duplicate key
    assert json.loads(hidden)["payload"]["i"] == 2                                  # last-wins parse sees the hashed value
    cases = {
        "dup_key": (orig[:2] + [hidden] + orig[3:], "\n", "LEDGER_MALFORMED_LINE 3: duplicate key"),
        "nan": (orig[:2] + [orig[2].replace('"payload": {', '"payload": {"x": NaN, ', 1)] + orig[3:], "\n", "non-finite"),
        "infinity": (orig[:2] + [orig[2].replace('"payload": {', '"payload": {"x": -Infinity, ', 1)] + orig[3:], "\n", "non-finite"),
        "extra_whitespace": (orig[:2] + [orig[2].replace(", ", ",  ", 1)] + orig[3:], "\n", "LEDGER_NONCANONICAL_LINE 3"),
        "reordered_keys": (orig[:2] + [json.dumps(dict(reversed(list(json.loads(orig[2]).items()))), ensure_ascii=False)] + orig[3:],
                           "\n", "LEDGER_NONCANONICAL_LINE 3"),
        "compact_separators": (orig[:1] + [json.dumps(json.loads(orig[1]), sort_keys=True, separators=(",", ":"))] + orig[2:],
                               "\n", "LEDGER_NONCANONICAL_LINE 2"),
        "blank_line": (orig[:3] + [""] + orig[3:], "\n", "LEDGER_MALFORMED_LINE 4"),
        "torn_last_line": (orig, "", "not newline-terminated"),
    }
    for name, (ls, end, code) in cases.items():
        _write(lp, ls, end)
        with pytest.raises(LedgerError, match=code):
            verifier(p).verify()
        with pytest.raises(LedgerError, match=code.split(" ")[0]):
            writer(p).append("E", "after-" + name, {})                              # writers refuse too
    _write(lp, orig)
    assert verifier(p).verify()["count"] == 6                                         # untouched bytes still verify


def test_v2_checkpoint_lines_strict_and_canonical(lab):
    p = lab
    cpf = os.path.join(p["anchor_dir"], f"{p['ledger_id']}.checkpoints.jsonl")
    orig = _lines(cpf)
    dup = orig[3].replace('"alg": "Ed25519"', '"alg": "none", "alg": "Ed25519"', 1)
    nan = orig[3].replace('"alg": "Ed25519"', '"alg": "Ed25519", "x": NaN', 1)
    spaced = json.dumps(json.loads(orig[3]), sort_keys=True, indent=None, separators=(", ", ":  "))
    for ls, code in ((orig[:3] + [dup] + orig[4:], "CHECKPOINT_MALFORMED_LINE 4: duplicate key"),
                     (orig[:3] + [nan] + orig[4:], "CHECKPOINT_MALFORMED_LINE 4: non-finite"),
                     (orig[:3] + [spaced] + orig[4:], "CHECKPOINT_NONCANONICAL_LINE 4")):
        _write(cpf, ls)
        with pytest.raises(AnchorError, match=code):
            verifier(p).verify()
    _write(cpf, orig)
    assert verifier(p).verify()["checkpoints"] == 7


# ---- Phase-B3 V3: wrong ledger id in the trust file => TRUST_ANCHOR_MISMATCH via API State and CLI
def test_v3_wrong_ledger_id_reports_mismatch_api_and_cli(lab, tmp_path):
    from hvccp.api import State
    p = lab
    owner = tmp_path / "owner3"
    owner.mkdir()
    bad = owner / "wrong_ledger.json"
    bad.write_text(json.dumps({**json.load(open(p["trust_anchor"])), "ledger_id": "other"}))
    with pytest.raises(AnchorError, match="TRUST_ANCHOR_MISMATCH"):
        State(p["data_dir"], None, trust_anchor=str(bad), anchor_dir=p["anchor_dir"])
    with pytest.raises(AnchorError, match="TRUST_ANCHOR_MISMATCH"):
        State(p["data_dir"], None, trust_anchor=p["trust_anchor"], anchor_dir=p["anchor_dir"], ledger_id="other")
    env = {k: v for k, v in os.environ.items() if not k.startswith("HVCCP_")}
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    r = subprocess.run([sys.executable, "-m", "hvccp.cli", "verify-ledger", "--data-dir", p["data_dir"], "--anchor-dir",
                        p["anchor_dir"], "--trust-anchor", str(bad)], capture_output=True, text=True, cwd=root, env=env)
    assert r.returncode == 1 and "TRUST_ANCHOR_MISMATCH" in r.stdout and "ANCHOR_MISSING" not in r.stdout
