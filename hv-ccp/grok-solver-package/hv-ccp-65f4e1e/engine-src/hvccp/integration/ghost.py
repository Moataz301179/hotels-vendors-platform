"""Virtual Ghost shadow adapter.

Emits objects shaped exactly like HV lib/ghost/types.ts GhostFinding (verified by a
read-only repo read on 22 Nov 2026). HV's GhostEvidenceRef.source union has no CCP
source; "CcpDecision" / "CcpAnomaly" below are an ASSUMED extension that HV would have
to add. Ghost in HV is findings-based (not a shadow comparator); the shadow scoreboard
and autonomy gate live here in the CCP, and Ghost only displays the findings.
ACCEPTED on a finding is never an expenditure approval or an order release (HV rule).
"""
import json
import re
from decimal import ROUND_FLOOR, ROUND_CEILING, Decimal

from ..canonical import sha256_hex

GHOST_CATEGORIES = ("LEAKAGE", "WASTAGE", "SHRINKAGE", "ABNORMAL_CONSUMPTION", "INVENTORY_VARIANCE",
                    "COST_OVERRUN", "PROCUREMENT_ANOMALY")
DISCLAIMER = "INFERENCE — evidence-backed observation; NOT a verified fraud claim."
ASSUMED_SOURCES = ("CcpDecision", "CcpAnomaly")


class _Num:
    def __init__(self, text):
        self.text = text


def _finding(tenant_id, category, title, evidence, confidence_bps, cost, action, created_at):
    assert category in GHOST_CATEGORIES
    f = {"tenantId": tenant_id, "category": category, "title": title, "evidenceLabel": "INFERENCE",
         "confidence": _Num(str(Decimal(confidence_bps) / 10_000)), "evidence": evidence,
         "estimatedCost": cost, "recommendedAction": action, "lifecycle": "PROPOSED",
         "decidedBy": None, "decidedAt": None, "decidedReason": None, "createdAt": created_at, "disclaimer": DISCLAIMER}
    f["id"] = "ccp_" + sha256_hex(to_json(f))[:24]
    return f


def _cost(low_p, high_p, basis):
    lo = int((Decimal(low_p) / 100).to_integral_value(ROUND_FLOOR))
    hi = int((Decimal(high_p) / 100).to_integral_value(ROUND_CEILING))
    return {"low": lo, "high": hi, "currency": "EGP", "basis": basis}


def shadow_findings(tenant_id, artifact, artifact_hash, actual_cost_p, created_at, min_gap_bps=200):
    """Missed-saving finding when the certified CCP plan beats what the hotel actually did
    (same demand, same horizon) by >= min_gap_bps (PLACEHOLDER)."""
    if artifact.get("status") not in ("OPTIMAL", "OPTIMAL_WITHIN_GAP", "FEASIBLE_CERTIFIED") or actual_cost_p is None:
        return []
    ccp = artifact["objective_p"]
    gap = actual_cost_p - ccp
    if gap <= 0 or gap * 10_000 < min_gap_bps * actual_cost_p:
        return []
    lb = artifact["certificate"].get("bound_p") if artifact.get("certificate") else None
    high = actual_cost_p - (lb if lb is not None else ccp)
    ev = [{"source": "CcpDecision", "recordId": artifact_hash,
           "observation": f"Certified plan ({artifact['status']}) costs EGP {Decimal(ccp) / 100:.2f} PV vs EGP {Decimal(actual_cost_p) / 100:.2f} actually committed."}]
    return [_finding(tenant_id, "PROCUREMENT_ANOMALY", "Procurement plan cost above certified CCP plan", ev,
                     9000 if artifact["status"] == "OPTIMAL" else 7500,
                     _cost(gap, max(high, gap), "actual committed PV cost minus certified CCP plan (low) / minus proven lower bound (high)"),
                     "Review the CCP plan for the next cycle; this is shadow mode and authorises nothing.", created_at)]


def anomaly_findings(tenant_id, anomalies, created_at):
    out = []
    for a in anomalies:
        if a["kind"] == "INVOICE_OVERRUN":
            gap = (Decimal(a["invoice_total_egp"]) - Decimal(a["po_total_egp"])) * 100
            out.append(_finding(tenant_id, "COST_OVERRUN", "Invoice above purchase order",
                                [{"source": "CcpAnomaly", "recordId": a["ref"], "observation": f"Invoice exceeds PO by {a['overrun_bps']} bps."}],
                                8000, _cost(gap, gap, "invoice total minus PO total"), "Check the invoice against the PO and GRN.", created_at))
        elif a["kind"] == "PRICE_OUTLIER":
            out.append(_finding(tenant_id, "PROCUREMENT_ANOMALY", f"Unusual unit price for {a['sku']}",
                                [{"source": "CcpAnomaly", "recordId": a["ref"], "observation": f"Price {a['observed_egp']} EGP vs median {a['median_egp']} EGP (robust z {a['robust_z']})."}],
                                6000, None, "Confirm unit/pack size and price with the supplier.", created_at))
    return out


def to_json(obj):
    """Serialise with exact numeric text for `confidence` (HV expects a JSON number)."""
    marks = {}

    def enc(o):
        if isinstance(o, _Num):
            k = f"__NUM{len(marks)}__"
            marks[k] = o.text
            return k
        raise TypeError(type(o))
    s = json.dumps(obj, default=enc, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return re.sub(r'"(__NUM\d+__)"', lambda m: marks[m.group(1)], s)


def validate_ghost_shape(f):
    """Structural check against the HV GhostFinding interface (field set and enums)."""
    need = {"id", "tenantId", "category", "title", "evidenceLabel", "confidence", "evidence", "estimatedCost",
            "recommendedAction", "lifecycle", "decidedBy", "decidedAt", "decidedReason", "createdAt", "disclaimer"}
    d = json.loads(to_json(f)) if not isinstance(f.get("confidence"), (int, float)) else f
    errs = []
    if set(d) != need:
        errs.append(f"fields {sorted(set(d) ^ need)}")
    if d.get("category") not in GHOST_CATEGORIES:
        errs.append("category")
    if d.get("evidenceLabel") != "INFERENCE" or d.get("lifecycle") not in ("PROPOSED", "ACCEPTED", "DISMISSED"):
        errs.append("label/lifecycle")
    if not isinstance(d.get("confidence"), (int, float)) or not 0 <= d["confidence"] <= 1:
        errs.append("confidence")
    c = d.get("estimatedCost")
    if c is not None and (set(c) != {"low", "high", "currency", "basis"} or c["currency"] != "EGP" or c["low"] > c["high"]):
        errs.append("estimatedCost")
    for e in d.get("evidence", []):
        if set(e) != {"source", "recordId", "observation"}:
            errs.append("evidence")
    return errs
