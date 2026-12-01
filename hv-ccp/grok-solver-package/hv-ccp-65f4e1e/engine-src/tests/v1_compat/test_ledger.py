# Phase-B D1: Ledger.verify() now requires an external anchor; chain-only checks use verify_chain().
import json

import pytest

from hvccp.ledger import Ledger, LedgerError, record_run, release_extraction
from hvccp.pipeline import run
from fixtures import PROFILE, base_records

CLK = lambda: "2026-11-22T13:00:00Z"


def test_chain_idempotency_and_tamper(tmp_path):
    L = Ledger(str(tmp_path / "l.jsonl"), clock=CLK)
    out = run(base_records(), PROFILE)
    record_run(L, out)
    record_run(L, out)  # replay: no new events
    ev = L.read()
    assert [e["event_type"] for e in ev] == ["BUNDLE_SEALED", "RUN_COMPLETED"]
    assert L.verify_chain()
    with pytest.raises(LedgerError):
        L.append("RUN_COMPLETED", ev[1]["idempotency_key"], {"status": "FORGED"})
    lines = open(L.path).read().splitlines()
    e = json.loads(lines[1]); e["payload"]["status"] = "INFEASIBLE"
    lines[1] = json.dumps(e, sort_keys=True)
    open(L.path, "w").write("\n".join(lines) + "\n")
    with pytest.raises(LedgerError):
        L.verify_chain()
    with pytest.raises(LedgerError):
        L.append("X", "k", {})  # refuses to extend a tampered chain


def test_infeasible_raises_blocker_and_cannot_be_released(tmp_path):
    L = Ledger(str(tmp_path / "l.jsonl"), clock=CLK)
    out = run(base_records(cap="16000.00"), PROFILE)
    record_run(L, out)
    assert L.read()[-1]["event_type"] == "BLOCKER_RAISED"
    with pytest.raises(LedgerError):
        release_extraction(L, out["artifactHash"], "moataz")


def test_release_needs_named_human(tmp_path):
    L = Ledger(str(tmp_path / "l.jsonl"), clock=CLK)
    out = run(base_records(), PROFILE)
    record_run(L, out)
    for bad in ("", "system", "agent:copilot"):
        with pytest.raises(LedgerError):
            release_extraction(L, out["artifactHash"], bad)
    ev, new = release_extraction(L, out["artifactHash"], "moataz")
    assert new and ev["actor"] == "human:moataz" and L.verify_chain()
