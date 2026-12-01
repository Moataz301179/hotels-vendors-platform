"""Plain-language explanations generated from the certified artifact (deterministic
templates, no model calls). Hotel view uses anonymous supplier keys and never shows
a supplier cash price for dual-priced offers (HV rule: 'Never shows supplier cash
price to hotel'). Funder view shows the financing facts the funder needs."""
from collections import defaultdict

from ..finance import egp


def explain_hotel(artifact, hotel_id=None):
    """hotel_id given => text scoped to that hotel only (Phase-B D3)."""
    st = artifact["status"]
    if st == "BLOCKED":
        codes = sorted({b["code"] for b in artifact["diagnostics"].get("blockers", [])})
        return ("No decision was made because required data is missing: " + ", ".join(codes) +
                ". Nothing was assumed or set to zero; add the missing records and run again.")
    if st in ("INFEASIBLE",):
        el = artifact["diagnostics"].get("elastic_relaxation", {})
        parts = []
        for s in el.get("stages", []):
            if s["required_relaxation"]:
                unit = "EGP" if s["class"] in ("budget", "finance") else "units"
                amt = egp(s["required_relaxation"]) if unit == "EGP" else str(s["required_relaxation"])
                parts.append(f"{s['class'].replace('_', ' ')} short by {amt} {unit}")
        return ("The order cannot be met within every rule at once. Following the agreed relaxation order "
                f"({' -> '.join(el.get('relaxation_order', []))}), the smallest change that makes it possible is: "
                + ("; ".join(parts) or "see diagnostics") + ". No award was issued; a blocker awaits a named approver.")
    if st not in ("OPTIMAL", "OPTIMAL_WITHIN_GAP", "FEASIBLE_CERTIFIED"):
        return f"No award was issued (status {st}). The engine never releases an unproven decision."
    alloc = [a for a in artifact["allocation"] if hotel_id is None or a["hotel_id"] == hotel_id]
    by_h = defaultdict(lambda: [0, 0, set(), set()])
    for a in alloc:
        r = by_h[a["hotel_id"]]
        r[0] += a["qty"]
        r[1] += int(a["line_total_p"])
        r[2].add(a["supplier_key"])
        r[3].add(a["route"])
    cert = artifact["certificate"]
    lines = []
    for h, (q, tot, sk, routes) in sorted(by_h.items()):
        lines.append(f"{h}: {q} units from {len(sk)} supplier(s), total EGP {egp(tot)} on {', '.join(sorted(routes))} terms.")
    gap = cert.get("gap")
    proof = ("proven optimal" if st == "OPTIMAL" else f"within {gap} of the best possible cost (proven bound)")
    sv = artifact.get("savings", {}) if hotel_id is None else {}
    sav = ""
    if sv.get("vs_should_cost_p") is not None:
        sav = f" Versus the should-cost benchmark this plan saves EGP {egp(sv['vs_should_cost_p'])} (claimed, not realised until receipt and invoice match)."
    elif sv.get("status"):
        sav = f" Savings vs should-cost: {sv['status']}."
    return (f"Recommended plan is {proof}. It respects every budget, par level, storage limit, supplier capacity, "
            f"minimum order and approved-supplier/brand rule ({sum(f['checked'] for f in cert['families'].values())} checks, "
            f"{cert['violation_count']} violations, re-checked by independent code). " + " ".join(lines) + sav)


def explain_funder(artifact):
    funded = [a for a in artifact.get("allocation", []) if a["route"] == "FUNDED"]
    if not funded:
        return "No line in this decision uses the funder early-payment route."
    tot_cash = sum(int(a["supplier_receipt_total_p"]) for a in funded)
    tot_credit = sum(int(a["line_total_p"]) for a in funded)
    return (f"{len(funded)} line(s) use early payment: the funder pays suppliers EGP {egp(tot_cash)} about 48 hours after "
            f"acceptance and collects EGP {egp(tot_credit)} from the hotel on the original N45/N60 terms. Every funded line passed "
            "the dual-price rules (buffer >= 8%, or 12% conversion with supplier confirmation), the hotel facility is ACTIVE, "
            "and each line is conditional on ETA e-invoice clearance. Decision proof: artifactHash plus a signed ledger head "
            "in the evidence pack.")
