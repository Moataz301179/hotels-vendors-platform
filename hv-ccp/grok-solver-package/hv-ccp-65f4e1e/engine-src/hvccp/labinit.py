"""EXPLICIT lab initialisation (separate from verification).

Lays out a lab trust domain with a clear split between the simulated attacker's writable state and
the owner-controlled trust anchor fixture:

  <base>/var/               ledger + decisions      (attacker-writable in the threat model)
  <base>/var.anchor/        checkpoints + counter   (attacker-writable in the lab: same box)
  <base>/keys/              PRIVATE signing key     (attacker-writable; the key is NOT trusted by itself)
  <base>/owner-trust/       trust_anchor.json       (LAB TEST FIXTURE standing in for an owner-controlled
                                                     external trust anchor; assumed NOT attacker-writable)

The assumption that owner-trust/ is outside the attacker's reach is only an assumption in this lab:
on a real host it is the owner's job to keep the trust anchor (or its fingerprint) somewhere the CCP
host cannot modify, and to keep the verifier and its configuration under the same control.
"""
import os

from .anchor import FileAnchorBackend, generate_keypair, initialize_ledger

LEDGER_ID = "hvccp-main"


def lab_paths(base):
    base = os.path.abspath(base)
    return {"data_dir": os.path.join(base, "var"), "anchor_dir": os.path.join(base, "var.anchor"),
            "key_dir": os.path.join(base, "keys"), "trust_anchor": os.path.join(base, "owner-trust", "trust_anchor.json")}


def init_lab(base, ledger_id=LEDGER_ID, signed_at="2026-11-22T00:00:00Z"):
    p = lab_paths(base)
    os.makedirs(p["data_dir"], exist_ok=True)
    key = generate_keypair(p["key_dir"])
    initialize_ledger(FileAnchorBackend(p["anchor_dir"]), key, ledger_id, os.path.join(p["data_dir"], "ledger.jsonl"),
                      p["trust_anchor"], signed_at)
    return {**p, "signing_key": key, "ledger_id": ledger_id}


def lab_state(base, keys_file=None):
    from .api import State
    p = init_lab(base)
    return State(p["data_dir"], keys_file, trust_anchor=p["trust_anchor"], anchor_dir=p["anchor_dir"],
                 signing_key=p["signing_key"], ledger_id=p["ledger_id"])
