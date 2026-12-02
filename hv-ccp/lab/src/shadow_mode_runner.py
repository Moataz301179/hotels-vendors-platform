"""Shadow-mode runner (lab). Mirrors ERP/POS payloads and demand snapshots, runs the G0 metric,
emits signed PASS/FAIL certificates + telemetry, and HARD-BLOCKS every outbound PO dispatch.

Fail closed: refuses to start unless SHADOW_MODE is exactly "true". No network I/O in this module.
Signing: HMAC-SHA256 with a key from env HVCCP_SHADOW_HMAC_KEY (Ed25519 variant is OPEN).
Not a billing figure; sample/synthetic inputs only until a real pilot is approved.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import os
import time
import threading
from dataclasses import dataclass, field
from typing import Any

from erp_pos_connector import ingest_mixed_payload
from g0_metric import compute_delta_quality

BLOCK_UNVERIFIED_ETA = "unverified_eta_tax_uuid"
BLOCK_NATIVE_CREDIT = "funder_not_allowlisted"   # screen_line reason for a non-allowlisted/native-credit funder
G0_MIN_DELTA_PCT = 3.0   # same constants as g0_metric.MetricResult.pass_g0
G0_MIN_COVERAGE_PCT = 90.0


_CAP = object()  # capability only from_env() holds; blocks direct construction that skips the SHADOW_MODE check
THRESHOLDS_VERSION = "g0-3.0-90.0/v1"


class ShadowModeError(RuntimeError):
    pass


class ShadowDispatchBlocked(ShadowModeError):
    pass


def _canon(obj: Any) -> bytes:
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=True).encode()


def sha256_hex(obj: Any) -> str:
    return hashlib.sha256(_canon(obj)).hexdigest()


def _key_from_env(env: dict) -> bytes:
    k = env.get("HVCCP_SHADOW_HMAC_KEY", "")
    if not isinstance(k, str) or len(k.encode()) < 32:
        raise ShadowModeError("SHADOW_HMAC_KEY_MISSING_OR_SHORT")  # need >= 32 bytes
    return k.encode()


def sign_certificate(body: dict, key: bytes) -> dict:
    sig = hmac.new(key, _canon(body), hashlib.sha256).hexdigest()
    return {"body": body, "alg": "HMAC-SHA256", "signature": sig}


def verify_certificate(cert: dict, key: bytes) -> bool:
    if not isinstance(cert, dict) or cert.get("alg") != "HMAC-SHA256":
        return False
    body, sig = cert.get("body"), cert.get("signature")
    if not isinstance(body, dict) or not isinstance(sig, str):
        return False
    try:
        exp = hmac.new(key, _canon(body), hashlib.sha256).hexdigest()
    except (TypeError, ValueError):
        return False
    return hmac.compare_digest(exp, sig)


@dataclass
class ShadowRunner:
    hotel_id: str
    key: bytes = field(repr=False, compare=False)
    telemetry_path: str | None = None
    hovin_suppliers: frozenset = frozenset()
    _cap: object = field(default=None, repr=False, compare=False)
    _seq: int = 0
    _prev: str = "GENESIS"
    _cycle_mark: tuple = (0, 0)
    _lock: Any = field(default_factory=threading.Lock, repr=False, compare=False)
    stats: dict = field(default_factory=lambda: {
        "lines_seen": 0, "lines_quarantined": 0, "blocked_unverified_eta": 0,
        "blocked_native_credit": 0, "dispatch_blocked": 0, "dispatch_executed": 0, "cycles": 0})

    def __post_init__(self):
        if self._cap is not _CAP:
            raise ShadowModeError("USE_ShadowRunner.from_env")
        if not isinstance(self.key, bytes) or len(self.key) < 32:
            raise ShadowModeError("SHADOW_HMAC_KEY_MISSING_OR_SHORT")

    @classmethod
    def from_env(cls, hotel_id: str, env: dict | None = None, **kw) -> "ShadowRunner":
        env = dict(os.environ if env is None else env)
        if env.get("SHADOW_MODE") != "true":
            raise ShadowModeError("SHADOW_MODE_NOT_TRUE")
        return cls(hotel_id=hotel_id, key=_key_from_env(env), telemetry_path=env.get("HVCCP_SHADOW_TELEMETRY"), _cap=_CAP, **kw)

    # ---- mirror ERP/POS payload (read-only, no write-back) ----
    def mirror(self, payload: dict, *, now: float | None = None, period: int = 1):
        r = ingest_mixed_payload(payload, hotel_id=self.hotel_id, now=now, period=period)
        total = len(r.demand_records) + len(r.inventory_records) + len(r.quarantined)
        self.stats["lines_seen"] += total
        self.stats["lines_quarantined"] += len(r.quarantined)
        for q in r.quarantined:
            if q.get("reason") == BLOCK_UNVERIFIED_ETA:
                self.stats["blocked_unverified_eta"] += 1
            elif q.get("reason") == BLOCK_NATIVE_CREDIT:
                self.stats["blocked_native_credit"] += 1
        return r

    # ---- one shadow cycle: metric + signed certificate + telemetry ----
    def run_cycle(self, *, demand_records: list[dict], allocation: list[dict], actual_price_index: dict,
                  inventory_records: list[dict] | None = None, solver_certificate: dict | None = None,
                  solver_cert_verified: bool = False, now: float | None = None) -> dict:
        now = time.time() if now is None else now
        m = compute_delta_quality(demand_records=demand_records, allocation=allocation,
                                  actual_price_index=actual_price_index, inventory_records=inventory_records)
        # solver certificate must be PASS AND independently verified by the caller (engine verifier); fail closed otherwise
        solver_ok = (isinstance(solver_certificate, dict) and solver_certificate.get("verdict") == "PASS"
                     and solver_cert_verified is True)
        reasons = []
        if not solver_ok:
            reasons.append("SOLVER_CERTIFICATE_NOT_PASS")
        if m.coverage_pct < G0_MIN_COVERAGE_PCT:
            reasons.append("COVERAGE_BELOW_90")
        if m.delta_quality_pct is None or m.delta_quality_pct < G0_MIN_DELTA_PCT:
            reasons.append("DELTA_QUALITY_BELOW_3PCT")
        seen = self.stats["lines_seen"] - self._cycle_mark[0]
        quar = self.stats["lines_quarantined"] - self._cycle_mark[1]
        self._cycle_mark = (self.stats["lines_seen"], self.stats["lines_quarantined"])
        qrate = (quar / seen) if seen else 0.0
        idx = sorted([list(map(str, k)) + [v] for k, v in actual_price_index.items()])
        body = {
            "hotel_id": self.hotel_id, "shadow": True, "issued_at": now,
            "verdict": "PASS" if not reasons else "FAIL", "fail_reasons": reasons,
            "net_coverage_pct": m.coverage_pct, "delta_quality_pct": m.delta_quality_pct,
            "quarantine_rate": round(qrate, 6), "cycle_lines_seen": seen, "cycle_lines_quarantined": quar,
            "thresholds_version": THRESHOLDS_VERSION, "solver_cert_verified": bool(solver_cert_verified),
            "solver_cert_sha256": sha256_hex(solver_certificate) if isinstance(solver_certificate, dict) else None,
            "blocked_unverified_eta": self.stats["blocked_unverified_eta"],
            "blocked_native_credit": self.stats["blocked_native_credit"],
            "dispatch_blocked": self.stats["dispatch_blocked"], "dispatch_executed": self.stats["dispatch_executed"],
            "inputs_sha256": sha256_hex({"d": demand_records, "a": allocation, "p": idx, "i": inventory_records or []}),
        }
        cert = sign_certificate(body, self.key)
        self.stats["cycles"] += 1
        self._emit({"type": "cycle", "ts": now, "certificate": cert})
        return cert

    # ---- outbound: always blocked in shadow mode (stricter than HOVIN-only) ----
    def dispatch_po(self, supplier_id: str, po: dict) -> None:
        self.stats["dispatch_blocked"] += 1
        self._emit({"type": "dispatch_blocked", "ts": time.time(), "supplier_id": str(supplier_id),
                    "hovin_supplier": supplier_id in self.hovin_suppliers, "po_sha256": sha256_hex(po)})
        raise ShadowDispatchBlocked("SHADOW_MODE_OUTBOUND_PO_BLOCKED")

    def _emit(self, rec: dict) -> None:
        """Append one hash-chained record (seq + prev). Errors propagate (no silent evidence loss)."""
        if not self.telemetry_path:
            return
        with self._lock:
            rec = dict(rec, seq=self._seq, prev=self._prev)
            line = json.dumps(rec, sort_keys=True)
            with open(self.telemetry_path, "a", encoding="utf-8") as f:
                f.write(line + "\n")
                f.flush()
                os.fsync(f.fileno())
            self._prev = hashlib.sha256(line.encode()).hexdigest()
            self._seq += 1
