"""Tier 3 write-back outbox (MOCK, human-gated). Builds PO-draft intents from a released
artifact. Nothing is ever sent from this standalone build: dispatch() refuses. In
integration, HV would consume APPROVED intents through its own PO flow."""
import json
import os
from collections import defaultdict

from ..canonical import sha256_hex
from ..ledger import LedgerError, _is_named_human
from ..release_gates import assert_funded_releasable


class Outbox:
    def __init__(self, ledger, path):
        self.ledger, self.path = ledger, path

    def _read(self):
        if not os.path.exists(self.path):
            return {}
        return json.load(open(self.path))

    def _write(self, d):
        os.makedirs(os.path.dirname(os.path.abspath(self.path)), exist_ok=True)
        tmp = self.path + ".tmp"
        with open(tmp, "w") as f:
            json.dump(d, f, sort_keys=True, ensure_ascii=False)
        os.replace(tmp, self.path)

    def create_intents(self, artifact, artifact_hash, target_system="HV_PLATFORM"):
        if artifact["status"] not in ("OPTIMAL", "OPTIMAL_WITHIN_GAP", "FEASIBLE_CERTIFIED"):
            raise LedgerError(f"cannot stage write-back for {artifact['status']}")
        groups = defaultdict(list)
        for a in artifact["allocation"]:
            groups[(a["hotel_id"], a["supplier_ref"], a["period"])].append(
                {"sku": a["sku"], "offer_id": a["offer_id"], "qty": a["qty"], "unit_price_egp": a["unit_price_egp"],
                 "route": a["route"], "terms_days": a.get("pay_delay_days"), "conditional_on_eta_clearance": a["conditional_on_eta_clearance"]})
        d = self._read()
        ids = []
        for (h, s, t), lines in sorted(groups.items()):
            body = {"artifactHash": artifact_hash, "target_system": target_system, "hotel_id": h,
                    "supplier_ref": s, "period": t, "lines": lines, "kind": "PO_DRAFT"}
            iid = "obx_" + sha256_hex(body)[:20]
            if iid not in d:
                d[iid] = {**body, "intent_id": iid, "status": "PENDING_APPROVAL"}
                self.ledger.append("WRITEBACK_STAGED", "obx:" + iid, {"intent_id": iid, "artifactHash": artifact_hash})
            ids.append(iid)
        self._write(d)
        return ids

    def approve(self, intent_id, approver, eta_evidence=None, funder_id=None):
        if not _is_named_human(approver):
            raise LedgerError("write-back approval requires a named human")
        d = self._read()
        it = d[intent_id]
        released = any(e["event_type"] == "EXTRACTION_RELEASED" and e["payload"]["artifactHash"] == it["artifactHash"]
                       for e in self.ledger.read())
        if not released:
            raise LedgerError("artifact not released by a named human; cannot approve write-back")
        assert_funded_releasable(it["lines"], eta_evidence, it["hotel_id"], it["period"], funder_id=funder_id)  # fail closed
        it["status"] = "APPROVED_MOCK_NOT_SENT"
        self._write(d)
        self.ledger.append("WRITEBACK_APPROVED", "obxok:" + intent_id, {"intent_id": intent_id}, actor="human:" + approver)
        return it

    def list(self):
        return sorted(self._read().values(), key=lambda x: x["intent_id"])

    def dispatch(self, intent_id):
        raise PermissionError("mock outbox: no external writes from the standalone CCP build")
