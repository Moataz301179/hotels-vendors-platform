"""Append-only, hash-chained JSONL event ledger with idempotency keys.

API exposes append/read/verify only; there is no update or delete path.
event_hash = sha256(JCS(event minus event_hash)); prev_hash links the chain.

Fixes over the PoC:
- D3-F2 (Medium): every read-verify-append runs under an exclusive fcntl lock on
  `<ledger>.lock`, so concurrent appenders (threads or processes) cannot fork
  the chain.
- D3-F1 (High) / Phase-B D1 (High): truncation AND rollback are detected against an
  EXTERNAL anchor store with a monotonic counter (anchor.AnchorBackend). verify()
  requires the anchor and fails closed without it; verify_chain() is chain-only.
"""
import datetime as _dt
import fcntl
import json
import os
from contextlib import contextmanager

from .canonical import sha256_hex

GENESIS = "0" * 64


class LedgerError(RuntimeError):
    pass


class Ledger:
    def __init__(self, path, clock=None, anchor_store=None):
        self.path = path
        self.clock = clock or (lambda: _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"))
        self.anchor_store = anchor_store  # optional AnchorStore: checkpoint after every append

    @contextmanager
    def _locked(self):
        d = os.path.dirname(os.path.abspath(self.path))
        os.makedirs(d, exist_ok=True)
        with open(self.path + ".lock", "a") as lf:
            fcntl.flock(lf.fileno(), fcntl.LOCK_EX)
            try:
                yield
            finally:
                fcntl.flock(lf.fileno(), fcntl.LOCK_UN)

    @staticmethod
    def line_form(ev):
        """The ONLY accepted byte form of a ledger line (what append() writes)."""
        return json.dumps(ev, ensure_ascii=False, sort_keys=True)

    def read(self):
        from .canonical import StrictJSONError, read_canonical_jsonl
        try:
            return read_canonical_jsonl(self.path, self.line_form, "LEDGER")
        except StrictJSONError as e:
            raise LedgerError(str(e)) from None

    @staticmethod
    def verify_events(events):
        prev = GENESIS
        keys = set()
        for i, e in enumerate(events):
            body = {k: v for k, v in e.items() if k != "event_hash"}
            if e.get("seq") != i:
                raise LedgerError(f"seq gap at {i}")
            if e.get("prev_hash") != prev:
                raise LedgerError(f"broken chain at seq {i}")
            if sha256_hex(body) != e.get("event_hash"):
                raise LedgerError(f"hash mismatch at seq {i}")
            if e["idempotency_key"] in keys:
                raise LedgerError(f"duplicate idempotency key at seq {i}")
            keys.add(e["idempotency_key"])
            prev = e["event_hash"]
        return True

    def verify_chain(self):
        """Chain-only integrity (seq, prev_hash, hashes, idempotency). Does NOT detect
        truncation or rollback; use verify() for that."""
        self.verify_events(self.read())
        return True

    def verify(self, freshness=None, require_freshness=False):
        """Fail-closed: chain check PLUS the checkpoint store, with identity taken ONLY from the
        explicitly configured TrustAnchor inside the AnchorStore (ANCHOR_REQUIRED without one).
        Returns a report dict (truthy). `freshness` = independent FreshnessWitness; without one the
        report says freshness NOT_PROVEN (rollback to an older validly signed state is not excluded)."""
        from .anchor import AnchorError
        events = self.read()
        self.verify_events(events)
        if self.anchor_store is None:
            raise AnchorError("ANCHOR_REQUIRED: verify() needs an AnchorStore built from a TrustAnchor")
        return self.anchor_store.check(events, freshness=freshness, require_freshness=require_freshness)

    def head(self):
        ev = self.read()
        return {"count": len(ev), "head_hash": ev[-1]["event_hash"] if ev else GENESIS}

    def append(self, event_type, idempotency_key, payload, actor="system"):
        with self._locked():
            events = self.read()
            self.verify_events(events)  # refuse to extend a tampered chain
            if self.anchor_store is not None:
                self.anchor_store.check(events)  # refuse to extend a rolled-back / unanchored ledger
            for e in events:
                if e["idempotency_key"] == idempotency_key:
                    if e["event_type"] != event_type or sha256_hex(e["payload"]) != sha256_hex(payload):
                        raise LedgerError("idempotency key reused with different content")
                    return e, False  # replay-safe no-op
            body = {"seq": len(events), "prev_hash": events[-1]["event_hash"] if events else GENESIS,
                    "event_type": event_type, "idempotency_key": idempotency_key, "actor": actor,
                    "recorded_at": self.clock(), "payload": payload}
            ev = {**body, "event_hash": sha256_hex(body)}
            with open(self.path, "a", encoding="utf-8") as f:
                f.write(self.line_form(ev) + "\n")
                f.flush()
                os.fsync(f.fileno())
            if self.anchor_store is not None:
                self.anchor_store.checkpoint(events + [ev], self.clock())
            return ev, True


def record_run(ledger, out):
    a = out["artifact"]
    ledger.append("BUNDLE_SEALED", "bundle:" + out["signalBundleHash"],
                  {"signalBundleHash": out["signalBundleHash"], "counts": out["bundle"]["counts"],
                   "quarantine_ids": out["bundle"]["quarantine_refs"]})
    ledger.append("RUN_COMPLETED", "artifact:" + out["artifactHash"],
                  {"artifactHash": out["artifactHash"], "signalBundleHash": out["signalBundleHash"], "status": a["status"]})
    if a["status"] not in ("OPTIMAL", "OPTIMAL_WITHIN_GAP", "FEASIBLE_CERTIFIED"):
        ledger.append("BLOCKER_RAISED", "blocker:" + out["artifactHash"],
                      {"artifactHash": out["artifactHash"], "status": a["status"], "requires": "human_approval"})


def _is_named_human(approver):
    return bool(approver) and approver.strip() == approver and approver != "system" and not approver.startswith("agent:")


def release_extraction(ledger, artifact_hash, approver):
    """Human gate: only a named human may release, and only an OPTIMAL/certified recorded artifact."""
    if not _is_named_human(approver):
        raise LedgerError("release requires a named human approver")
    runs = [e for e in ledger.read() if e["event_type"] == "RUN_COMPLETED" and e["payload"]["artifactHash"] == artifact_hash]
    if not runs:
        raise LedgerError("unknown artifact")
    if runs[0]["payload"]["status"] not in ("OPTIMAL", "OPTIMAL_WITHIN_GAP", "FEASIBLE_CERTIFIED"):
        raise LedgerError(f"cannot release {runs[0]['payload']['status']} artifact")
    return ledger.append("EXTRACTION_RELEASED", "release:" + artifact_hash,
                         {"artifactHash": artifact_hash}, actor="human:" + approver)
