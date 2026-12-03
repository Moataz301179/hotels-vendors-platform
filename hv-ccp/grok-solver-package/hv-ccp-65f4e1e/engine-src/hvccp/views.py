"""Role-scoped projections of a decision. The full artifact (supplier refs, supplier cash
receipts) is the auditor/ops record; hotels only ever see the hotel view."""
import re

from .gates import SUPPLIER_KEY_FIELDS, assert_anonymous

ANON_RE = re.compile(r"^SUP-[0-9a-f]{16}$")

HOTEL_LINE_FIELDS = ("hotel_id", "sku", "category", "period", "qty", "unit_price_egp", "line_total_egp",
                     "supplier_key", "pay_delay_days", "conditional_on_eta_clearance", "quantity_uom", "quantity_precision")
HOTEL_FORBIDDEN = {"supplier_ref", "supplier_unit_receipt_p", "supplier_receipt_total_p", "offer_id", "cash_price_egp"}


HOTEL_TOP_FIELDS = {"artifactHash", "signalBundleHash", "status", "scope", "hotel_id", "objective_egp", "hotel_total_egp",
                    "allocation", "savings", "explanation", "certificate", "quarantine", "other_quarantined_count", "counts"}
HOTEL_Q_FIELDS = ("quarantine_id", "occurrence", "gate", "reason_code", "reason", "record_type", "field")
_PROFILE_FIELDS = None


def _profile_fields():
    """Known (record_type -> field names) from the shipped profiles: only these names may be echoed."""
    global _PROFILE_FIELDS
    if _PROFILE_FIELDS is None:
        import json
        import os
        out = {}
        d = os.path.join(os.path.dirname(__file__), "..", "profiles")
        for fn in sorted(os.listdir(d)):
            if fn.endswith(".json"):
                for rt, spec in json.load(open(os.path.join(d, fn))).get("record_types", {}).items():
                    out.setdefault(rt, set()).update(spec["fields"])
        _PROFILE_FIELDS = out
    return _PROFILE_FIELDS


def hotel_view(out, tenant_salt, hotel_id=None):
    """ALLOW-LIST projection (Phase-B D2/D3). Nothing reaches a hotel unless its key is listed
    here; quarantine entries carry codes and schema field names only, never raw values.
    With hotel_id, lines, totals, explanation and quarantine are scoped to that hotel."""
    from .finance import egp
    from .reasons import ALL_CODES
    from .validator.explain import explain_hotel
    a = out["artifact"]
    lines = [{k: ln[k] for k in HOTEL_LINE_FIELDS if k in ln} for ln in a.get("allocation", [])
             if hotel_id is None or ln["hotel_id"] == hotel_id]
    if a.get('quantity_contract', {}).get('version') == 'hv_plan_v3':
        originals = [ln for ln in a.get('allocation', []) if hotel_id is None or ln['hotel_id'] == hotel_id]
        for line, original in zip(lines, originals):
            line['qty'] = original['quantity_base_units']
            line['unit_price_egp'] = original['unit_price_base_egp']
    pf = _profile_fields()
    qv, other = [], 0
    for q in out["quarantine"]:
        raw = q.get("raw") if isinstance(q.get("raw"), dict) else {}
        if hotel_id is not None and raw.get("hotel_id") != hotel_id:
            other += 1
            continue
        rt = raw.get("record_type") if raw.get("record_type") in pf else None
        fld = q.get("field") if (rt and q.get("field") in pf[rt] and q.get("field") not in SUPPLIER_KEY_FIELDS
                                 and q.get("field") not in HOTEL_FORBIDDEN) else None
        code = q.get("reason_code")
        qv.append({"quarantine_id": q.get("quarantine_id"), "occurrence": q.get("occurrence", 0), "gate": q.get("gate"),
                   "reason_code": code, "reason": ALL_CODES[code][1] if code in ALL_CODES else None,
                   "record_type": rt, "field": fld})
    v = {"artifactHash": out["artifactHash"], "signalBundleHash": out["signalBundleHash"], "status": a["status"],
         "scope": "hotel" if hotel_id is not None else "tenant", "allocation": lines,
         "explanation": explain_hotel(a, hotel_id),
         "certificate": {k: a["certificate"][k] for k in ("verdict", "gap")} if a.get("certificate") else None,
         "quarantine": qv, "counts": out["bundle"]["counts"]}
    if hotel_id is not None:
        v["hotel_id"] = hotel_id
        v["hotel_total_egp"] = egp(sum(int(ln["line_total_p"]) for ln in a.get("allocation", []) if ln["hotel_id"] == hotel_id))
        v["other_quarantined_count"] = other
    else:
        v["objective_egp"] = a.get("objective_egp")
        v["savings"] = a.get("savings")
    _assert_hotel_safe(v, _supplier_refs(out))
    return v


def _supplier_refs(out):
    refs = set()
    for r in out["bundle"].get("admitted", []):
        for k in SUPPLIER_KEY_FIELDS:
            if isinstance(r.get(k), str) and r.get(k):
                refs.add(r[k])
    for q in out["quarantine"]:
        raw = q.get("raw") if isinstance(q.get("raw"), dict) else {}
        for k in SUPPLIER_KEY_FIELDS:
            if isinstance(raw.get(k), str) and raw.get(k):
                refs.add(raw[k])
    return refs


def _assert_hotel_safe(v, supplier_refs=()):
    """Fail closed: key allow-lists at every level + no supplier reference anywhere in the text."""
    import json
    bad = [k for k in v if k not in HOTEL_TOP_FIELDS]
    for ln in v.get("allocation", []):
        bad += [k for k in ln if k not in HOTEL_LINE_FIELDS]
        if "supplier_key" in ln and not ANON_RE.match(str(ln["supplier_key"])):
            bad.append("supplier_key")
    for q in v.get("quarantine", []):
        bad += [k for k in q if k not in HOTEL_Q_FIELDS]
    if bad:
        raise AssertionError("HV_SOLVER_ANONYMITY_DRIFT: non-allow-listed " + ",".join(sorted(set(bad))[:5]))
    assert_anonymous(v)
    s = json.dumps(v, ensure_ascii=False)
    leaked = sorted(r for r in supplier_refs if len(r) >= 3 and r in s)
    if leaked:
        raise AssertionError("HV_SOLVER_ANONYMITY_DRIFT: supplier reference in hotel view")


def ops_view(out):
    a = out["artifact"]
    return {"artifactHash": out["artifactHash"], "signalBundleHash": out["signalBundleHash"], "artifact": a,
            "counts": out["bundle"]["counts"], "quarantine": out["quarantine"]}


def funder_view(out):
    a = out["artifact"]
    lines = [{k: ln[k] for k in ("hotel_id", "period", "qty", "route", "hotel_unit_price_p", "supplier_unit_receipt_p",
                                 "pay_period", "conditional_on_eta_clearance", "supplier_key")}
             for ln in a.get("allocation", []) if ln["route"] == "FUNDED"]
    return {"artifactHash": out["artifactHash"], "status": a["status"], "funded_lines": lines,
            "explanation": a.get("explanation", {}).get("funder"),
            "certificate": {k: a["certificate"][k] for k in ("verdict", "gap")} if a.get("certificate") else None}
