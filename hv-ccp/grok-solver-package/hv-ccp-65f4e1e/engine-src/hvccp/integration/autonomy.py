"""Shadow scoreboard + per-category autonomy gate (L0 shadow -> L1 approve -> L2 auto within limits).
Promotion is never automatic: criteria must hold AND a named human must approve (ledger event).
Demotion is automatic on certificate/post-check failure. Thresholds come from config/autonomy.json
(PLACEHOLDERS)."""
import json
import os
from collections import defaultdict
from decimal import Decimal

CFG = json.load(open(os.path.join(os.path.dirname(__file__), "..", "config", "autonomy.json")))
ORDER = ["L0", "L1", "L2"]


class Scoreboard:
    def __init__(self):
        self.cycles = defaultdict(list)   # (tenant, category) -> [cycle dict]

    def record(self, tenant, category, ccp_cost_p, actual_cost_p, status, cert_verdict, overridden=False, level="L0"):
        self.cycles[(tenant, category)].append({"ccp_p": ccp_cost_p, "actual_p": actual_cost_p, "status": status,
                                                "cert": cert_verdict, "overridden": overridden, "level": level})

    def summary(self, tenant, category):
        c = self.cycles[(tenant, category)]
        n = len(c)
        comparable = [x for x in c if x["ccp_p"] is not None and x["actual_p"] is not None]
        nw = sum(1 for x in comparable if x["ccp_p"] <= x["actual_p"])
        return {"cycles": n, "comparable": len(comparable),
                "not_worse_share_bps": nw * 10_000 // len(comparable) if comparable else 0,
                "certificate_failures": sum(1 for x in c if x["cert"] not in ("PASS", None)),
                "postcheck_failures": sum(1 for x in c if x["status"] == "POSTCHECK_FAILED"),
                "l1_cycles": sum(1 for x in c if x["level"] == "L1"),
                "override_share_bps": (sum(1 for x in c if x["overridden"] and x["level"] == "L1") * 10_000 //
                                       max(1, sum(1 for x in c if x["level"] == "L1"))),
                "claimed_saving_p": sum(x["actual_p"] - x["ccp_p"] for x in comparable)}


def eligible(summary, frm, to, realised_vs_claimed_bps=None):
    rule = CFG["promotion"][f"{frm}->{to}"]
    why = []
    if frm == "L0":
        if summary["cycles"] < rule["min_shadow_cycles"]:
            why.append(f"needs {rule['min_shadow_cycles']} shadow cycles, has {summary['cycles']}")
        if summary["not_worse_share_bps"] < rule["min_not_worse_share_bps"]:
            why.append(f"not-worse share {summary['not_worse_share_bps']} < {rule['min_not_worse_share_bps']} bps")
        if summary["postcheck_failures"] > rule["max_postcheck_failures"]:
            why.append("post-check failures present")
    else:
        if summary["l1_cycles"] < rule["min_l1_cycles"]:
            why.append(f"needs {rule['min_l1_cycles']} L1 cycles, has {summary['l1_cycles']}")
        if summary["override_share_bps"] > rule["max_override_share_bps"]:
            why.append("override share too high")
        if realised_vs_claimed_bps is None or realised_vs_claimed_bps < rule["min_realised_vs_claimed_bps"]:
            why.append("realised-vs-claimed savings evidence missing or too low")
    if summary["certificate_failures"] > rule["max_certificate_failures"]:
        why.append("certificate failures present")
    return (not why), why


class AutonomyGate:
    def __init__(self, ledger):
        self.ledger = ledger

    def level(self, tenant, category):
        lvl = "L0"
        for e in self.ledger.read():
            p = e["payload"]
            if e["event_type"] in ("AUTONOMY_PROMOTED", "AUTONOMY_DEMOTED") and p["tenant"] == tenant and p["category"] == category:
                lvl = p["to"]
        return lvl

    def promote(self, tenant, category, summary, approver, realised_vs_claimed_bps=None):
        frm = self.level(tenant, category)
        if frm == "L2":
            raise ValueError("already at L2")
        to = ORDER[ORDER.index(frm) + 1]
        ok, why = eligible(summary, frm, to, realised_vs_claimed_bps)
        if not ok:
            raise ValueError("promotion refused: " + "; ".join(why))
        if not approver or approver == "system" or approver.startswith("agent:") or approver.strip() != approver:
            raise ValueError("promotion requires a named human approver")
        return self.ledger.append("AUTONOMY_PROMOTED", f"autonomy:{tenant}:{category}:{frm}->{to}:{summary['cycles']}",
                                  {"tenant": tenant, "category": category, "from": frm, "to": to, "summary": summary},
                                  actor="human:" + approver)

    def demote(self, tenant, category, reason):
        frm = self.level(tenant, category)
        to = CFG["demotion"].get(reason, "L0")
        if ORDER.index(to) >= ORDER.index(frm):
            return None
        return self.ledger.append("AUTONOMY_DEMOTED", f"demote:{tenant}:{category}:{len(self.ledger.read())}",
                                  {"tenant": tenant, "category": category, "from": frm, "to": to, "reason": reason})

    def may_auto_release(self, tenant, category, artifact):
        """L2 limits check; anything outside falls back to a named-human release (L1)."""
        if self.level(tenant, category) != "L2":
            return False, "category not at L2"
        lim = CFG["l2_limits"]
        if category in lim["categories_excluded"]:
            return False, "category excluded from L2"
        if artifact["status"] not in lim["statuses"]:
            return False, f"status {artifact['status']} not auto-releasable"
        if artifact.get("certificate", {}).get("verdict") != "PASS":
            return False, "certificate not PASS"
        tot = sum(Decimal(a["line_total_egp"]) for a in artifact["allocation"] if a["category"] == category)
        if tot > Decimal(lim["max_order_value_egp"]):
            return False, f"category order value {tot} EGP above L2 limit"
        return True, "within L2 limits"
