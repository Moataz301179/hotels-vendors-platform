"""G4 shadow readiness audit (lab): reads shadow telemetry JSONL and reports whether 7-14 days of
shadow evidence support a G4 readiness decision. Read-only. Prints a JSON report.

Thresholds taken from g0_metric: delta quality >= 3.0%, coverage >= 90%.
Quarantine-rate ceiling (default 5%) is a conservative internal default, NOT approved by Mozi: OPEN.
G4_EVIDENCE_COMPLETE means 'these checks pass on this file', never a go-live decision.
Limits: telemetry is produced by the same runner it audits; 'zero dispatch executed' is self-reported and
not reconciled with an independent outbound log (OPEN).
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import math
import os
import sys

from shadow_mode_runner import verify_certificate

MIN_DAYS, MAX_DAYS = 7, 14
MAX_GAP_DAYS = 2
REQ_NUM = ("issued_at", "net_coverage_pct", "delta_quality_pct", "quarantine_rate", "cycle_lines_seen",
           "cycle_lines_quarantined", "blocked_unverified_eta", "blocked_native_credit", "dispatch_blocked", "dispatch_executed")


def _num(v) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def audit(lines: list[str], key: bytes, *, hotel_id: str | None = None, max_quarantine_rate: float = 0.05,
          min_delta: float = 3.0, min_cov: float = 90.0) -> dict:
    certs, blocked, bad_sig, malformed, bad_schema, chain_breaks, unknown = [], 0, 0, 0, 0, 0, 0
    prev, expect_seq = None, None
    for ln in lines:
        if not ln.strip():
            continue
        try:
            r = json.loads(ln)
        except ValueError:
            malformed += 1
            continue
        # hash chain: seq consecutive, prev == sha256 of the previous raw line
        if not isinstance(r, dict) or not isinstance(r.get("seq"), int) or not isinstance(r.get("prev"), str):
            chain_breaks += 1
        else:
            if expect_seq is not None and (r["seq"] != expect_seq or r["prev"] != prev):
                chain_breaks += 1
            elif expect_seq is None and r["seq"] == 0 and r["prev"] != "GENESIS":
                chain_breaks += 1
            expect_seq = r["seq"] + 1
            prev = hashlib.sha256(ln.rstrip("\n").encode()).hexdigest()
        t = r.get("type") if isinstance(r, dict) else None
        if t == "dispatch_blocked":
            blocked += 1
        elif t == "cycle":
            c = r.get("certificate")
            if not verify_certificate(c, key):
                bad_sig += 1
                continue
            b = c["body"]
            if (b.get("shadow") is not True or b.get("verdict") not in ("PASS", "FAIL") or not all(_num(b.get(k)) for k in REQ_NUM)
                    or (hotel_id is not None and b.get("hotel_id") != hotel_id) or b.get("solver_cert_verified") is not True
                    and b.get("verdict") == "PASS"):
                bad_schema += 1
                continue
            certs.append(b)
        else:
            unknown += 1
    n = len(certs)
    days = sorted({dt.datetime.fromtimestamp(c["issued_at"], dt.timezone.utc).date() for c in certs})
    span = (days[-1] - days[0]).days + 1 if days else 0
    gaps_ok = all((b - a).days <= MAX_GAP_DAYS for a, b in zip(days, days[1:]))
    avg = lambda k: (sum(c[k] for c in certs) / n) if n else None
    seen = sum(c["cycle_lines_seen"] for c in certs)
    quar = sum(c["cycle_lines_quarantined"] for c in certs)
    agg_q = (quar / seen) if seen else None
    max_cycle_q = max((c["quarantine_rate"] for c in certs), default=None)
    checks = {
        "window_7_to_14_days_contiguous": MIN_DAYS <= len(days) and span <= MAX_DAYS and gaps_ok,
        "all_records_valid_and_signed": n > 0 and bad_sig == 0 and malformed == 0 and bad_schema == 0 and unknown == 0,
        "hash_chain_intact": chain_breaks == 0 and n > 0,
        "all_cycles_pass": n > 0 and all(c["verdict"] == "PASS" for c in certs),
        "avg_delta_quality_ok": n > 0 and avg("delta_quality_pct") >= min_delta,
        "avg_coverage_ok": n > 0 and avg("net_coverage_pct") >= min_cov,
        "quarantine_rate_ok": n > 0 and agg_q is not None and agg_q <= max_quarantine_rate and max_cycle_q <= max_quarantine_rate,
        "zero_outbound_dispatch_executed": n > 0 and all(c["dispatch_executed"] == 0 for c in certs),
    }
    reasons = [k for k, v in checks.items() if not v]
    return {
        "verdict": "G4_EVIDENCE_COMPLETE" if not reasons else "G4_NOT_READY",
        "not_a_go_live_decision": True,
        "failed_checks": reasons, "checks": checks, "cycles": n, "days": [d.isoformat() for d in days], "span_days": span,
        "avg_delta_quality_pct": avg("delta_quality_pct"), "avg_net_coverage_pct": avg("net_coverage_pct"),
        "aggregate_quarantine_rate": agg_q, "max_cycle_quarantine_rate": max_cycle_q,
        "quarantined_unverified_eta_total": max((c["blocked_unverified_eta"] for c in certs), default=0),
        "quarantined_native_credit_total": max((c["blocked_native_credit"] for c in certs), default=0),
        "outbound_dispatch_blocked_events_unsigned": blocked,
        "invalid": {"bad_signature": bad_sig, "malformed_json": malformed, "bad_schema": bad_schema,
                    "chain_breaks": chain_breaks, "unknown_record_types": unknown},
        "open": ["quarantine-rate ceiling 5% is an internal default, not approved by Mozi",
                 "dispatch_executed is self-reported, not reconciled with an independent outbound log",
                 "totals use the runner's lifetime counters (max over file); a runner restart resets them",
                 "HMAC only; Ed25519 later hardening", "evidence is only as real as the inputs (sample vs live data)"],
    }


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("telemetry")
    ap.add_argument("--hotel-id")
    ap.add_argument("--max-quarantine-rate", type=float, default=0.05)
    a = ap.parse_args(argv)
    key = os.environ.get("HVCCP_SHADOW_HMAC_KEY", "").encode()
    if len(key) < 32:
        print("HVCCP_SHADOW_HMAC_KEY missing or short", file=sys.stderr)
        return 2
    with open(a.telemetry, encoding="utf-8") as f:
        rep = audit(f.readlines(), key, hotel_id=a.hotel_id, max_quarantine_rate=a.max_quarantine_rate)
    print(json.dumps(rep, indent=2, sort_keys=True))
    return 0 if rep["verdict"] == "G4_EVIDENCE_COMPLETE" else 1


if __name__ == "__main__":
    raise SystemExit(main())
