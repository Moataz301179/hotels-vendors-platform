"""AI validator pass (deterministic default implementation; LLM pluggable).

Runs AFTER the three hard gates on admitted records. It can only REMOVE records
(quarantine with G3_AI_VALIDATOR_FLAG) or escalate; it can never admit, edit, or
re-value a record, so it is never the sole gate. Each flag carries a plain-language
explanation. Thresholds are PLACEHOLDERS.
"""
from collections import defaultdict
from decimal import Decimal

UNIT_CONFUSION_RATIO = Decimal(3)   # PLACEHOLDER
PEER_Z = Decimal("3.5")             # PLACEHOLDER


def _med(v):
    v = sorted(v)
    return v[(len(v) - 1) // 2]


class RulesValidator:
    name = "ai-validator-rules-1.0.0"

    def validate(self, admitted):
        """-> list of (index, field, detail_plain_language)."""
        flags = []
        fc = defaultdict(list)
        for r in admitted:
            if r.get("record_type") == "price_forecast" and r.get("p50_egp") is not None:
                fc[r["sku"]].append(Decimal(r["p50_egp"]))
        peers = defaultdict(list)
        for i, r in enumerate(admitted):
            if r.get("record_type") == "offer" and r.get("unit_price_egp") is not None:
                peers[r["sku"]].append((i, Decimal(r["unit_price_egp"])))
        for i, r in enumerate(admitted):
            if r.get("record_type") != "offer" or r.get("unit_price_egp") is None:
                continue
            p = Decimal(r["unit_price_egp"])
            if fc.get(r["sku"]):
                base = _med(fc[r["sku"]])
                if base > 0 and (p > base * UNIT_CONFUSION_RATIO or p * UNIT_CONFUSION_RATIO < base):
                    flags.append((i, "unit_price_egp",
                                  f"Price {p} EGP is more than {UNIT_CONFUSION_RATIO}x away from the usual {base} EGP for "
                                  f"{r['sku']}; likely a unit/pack-size mix-up. Held for review, not used."))
                    continue
            vals = [v for (_j, v) in peers[r["sku"]]]
            if len(vals) >= 5:
                m = _med(vals)
                mad = _med([abs(v - m) for v in vals])
                if mad > 0 and abs(Decimal("0.6745") * (p - m) / mad) > PEER_Z:
                    flags.append((i, "unit_price_egp",
                                  f"Price {p} EGP is far from the other offers for {r['sku']} (median {m} EGP). Held for review."))
        return flags


class LLMValidator:
    """Stub: an LLM may only ADD flags (same contract). Not configured on this box."""
    name = "ai-validator-llm-stub"

    def __init__(self, adapter):
        self.adapter = adapter

    def validate(self, admitted):
        if not self.adapter.available:
            return []
        raise NotImplementedError
