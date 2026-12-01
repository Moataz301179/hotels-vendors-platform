"""Tier 4 evidence pack + independent verifier.

The pack lets a funder/auditor re-verify a decision without trusting the CCP service:
  - signal bundle -> sha256 == signalBundleHash
  - artifact -> sha256 == artifactHash; artifact.signalBundleHash matches
  - independent certificate re-run from the bundle (separate code path)
  - ledger SUFFIX from the decision's first event to the head (full bodies), chained,
    and the head matches an Ed25519-signed checkpoint (fixes the tail-truncation gap:
    the signed head digest travels with the pack)
  - dual-price eligibility per FUNDED line, illustrative fee breakdown (chargeable False),
    HV liability disclaimer.
Security rests on SHA-256 collision resistance + Ed25519 and on the verifier holding the
CCP public key out-of-band (where the head anchor lives is an open owner decision).
"""
from ..anchor import check_against_anchor
from ..canonical import sha256_hex
from ..finance import LIABILITY_DISCLAIMER, fee_breakdown, resolve_dual_price
from ..ledger import Ledger
from ..validator.certify import certify


def build_pack(out, profile, ledger, anchor_store, hotel_tier="CORE"):
    a, h = out["artifact"], out["artifactHash"]
    events = ledger.read()
    idx = [i for i, e in enumerate(events) if e["payload"].get("artifactHash") == h
           or e["payload"].get("signalBundleHash") == out["signalBundleHash"]]
    if not idx:
        raise ValueError("decision not recorded in ledger")
    head = anchor_store.latest()
    suffix = events[min(idx): head["body"]["count"]]
    funded = []
    for ln in a.get("allocation", []):
        if ln["route"] == "FUNDED":
            funded.append({"offer_id": ln["offer_id"], "hotel_id": ln["hotel_id"], "period": ln["period"], "qty": ln["qty"],
                           "credit_unit_p": ln["hotel_unit_price_p"], "cash_unit_p": ln["supplier_unit_receipt_p"],
                           "conditional_on_eta_clearance": True})
    spend = sum(ln["line_total_p"] for ln in a.get("allocation", []))
    return {"schema": "ccp.evidence_pack/1", "signalBundle": out["bundle"], "signalBundleHash": out["signalBundleHash"],
            "artifact": a, "artifactHash": h, "profile_policy": profile["policy"],
            "ledger_suffix": suffix, "ledger_suffix_start_seq": min(idx), "head_checkpoint": head,
            "public_key_b64": anchor_store.public_key(), "funded_lines": funded,
            "fee_breakdown_illustrative": fee_breakdown(spend, hotel_tier) if spend else None,
            "disclaimer": LIABILITY_DISCLAIMER}


def verify_pack(pack, trusted_public_key_b64):
    """Pure verifier. Returns {"verdict": VERIFIED|REJECTED, "checks": {...}}."""
    c = {}
    c["bundle_hash"] = sha256_hex(pack["signalBundle"]) == pack["signalBundleHash"]
    c["artifact_hash"] = sha256_hex(pack["artifact"]) == pack["artifactHash"]
    c["artifact_binds_bundle"] = pack["artifact"].get("signalBundleHash") == pack["signalBundleHash"]
    a = pack["artifact"]
    if a.get("allocation"):
        cert = certify(pack["signalBundle"]["admitted"], pack["profile_policy"], a["allocation"], a.get("drops", []),
                       a["objective_p"], a["certificate"]["bound_p"])
        c["certificate_rerun_pass"] = cert["verdict"] == "PASS" and cert["objective_recomputed_p"] == a["objective_p"]
    else:
        c["certificate_rerun_pass"] = None
    # ledger suffix: internal chain + signed head
    sfx, start = pack["ledger_suffix"], pack["ledger_suffix_start_seq"]
    ok = True
    try:
        for j, e in enumerate(sfx):
            body = {k: v for k, v in e.items() if k != "event_hash"}
            if e["seq"] != start + j or sha256_hex(body) != e["event_hash"]:
                ok = False
            if j and e["prev_hash"] != sfx[j - 1]["event_hash"]:
                ok = False
        cp = pack["head_checkpoint"]
        padded = [None] * start + sfx   # positions before the suffix are not needed for the head check
        if trusted_public_key_b64 != pack["public_key_b64"]:
            ok = False
        check_against_anchor(padded if sfx else [], cp, trusted_public_key_b64)
        if cp["body"]["count"] != start + len(sfx):
            ok = False
    except Exception:
        ok = False
    c["ledger_suffix_signed_head"] = ok
    c["decision_in_ledger"] = any(e["payload"].get("artifactHash") == pack["artifactHash"] for e in sfx)
    for f in pack["funded_lines"]:
        d = resolve_dual_price(f["credit_unit_p"], f["cash_unit_p"], True)
        if not d["factorable"]:
            c["funded_lines_dual_price"] = False
    c.setdefault("funded_lines_dual_price", True)
    c["fee_not_chargeable"] = pack["fee_breakdown_illustrative"] is None or pack["fee_breakdown_illustrative"]["chargeable"] is False
    c["disclaimer_present"] = pack.get("disclaimer") == LIABILITY_DISCLAIMER
    bad = [k for k, v in c.items() if v is False]
    return {"verdict": "REJECTED" if bad else "VERIFIED", "checks": c, "failed": bad}
