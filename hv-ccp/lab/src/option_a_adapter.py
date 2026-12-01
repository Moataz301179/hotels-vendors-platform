"""Isolated Option A adapter sketch — milli-units + per-SKU scale metadata.

Branch-local / sandbox only. Does not modify HV production schemas.
Maps natural quantities ↔ scaled integers for CCP int qty contracts.
"""
from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_EVEN
from typing import Iterable


DEFAULT_SCALE = 1000  # milli-units


@dataclass(frozen=True)
class SkuScale:
    sku: str
    scale: int = DEFAULT_SCALE  # natural * scale = integer qty for CCP
    base_unit: str = "unit"
    note: str = "Option A fixed-point; no Math.ceil before allocation"


# Example metadata table (lab)
SKU_SCALES: dict[str, SkuScale] = {
    "FNB-TOM-KG": SkuScale("FNB-TOM-KG", 1000, "kg"),
    "FNB-OIL-L": SkuScale("FNB-OIL-L", 1000, "l"),
    "FNB-EGG-UNIT": SkuScale("FNB-EGG-UNIT", 1, "unit", "already discrete"),
    "HK-TOWEL-UNIT": SkuScale("HK-TOWEL-UNIT", 1, "unit"),
}


def scale_for(sku: str) -> SkuScale:
    return SKU_SCALES.get(sku, SkuScale(sku=sku, scale=DEFAULT_SCALE))


def to_ccp_qty(sku: str, qty_natural: Decimal | float | int | str) -> int:
    sc = scale_for(sku).scale
    d = Decimal(str(qty_natural)) * Decimal(sc)
    return int(d.quantize(Decimal("1"), rounding=ROUND_HALF_EVEN))


def from_ccp_qty(sku: str, qty_scaled: int) -> Decimal:
    sc = scale_for(sku).scale
    return (Decimal(qty_scaled) / Decimal(sc)).quantize(Decimal("0.001"))


def scale_demand_records(records: Iterable[dict]) -> list[dict]:
    """Return copies with qty scaled for CCP; attach scale metadata on each row."""
    out = []
    for r in records:
        if r.get("record_type") != "demand":
            out.append(dict(r))
            continue
        rr = dict(r)
        natural = r["qty"]
        rr["qty_natural"] = natural
        rr["qty"] = to_ccp_qty(r["sku"], natural)
        rr["qty_scale"] = scale_for(r["sku"]).scale
        if "qty_p90" in r:
            rr["qty_p90_natural"] = r["qty_p90"]
            rr["qty_p90"] = to_ccp_qty(r["sku"], r["qty_p90"])
        out.append(rr)
    return out


# --- NET_45 / NET_60 HV schema extension proposal (documentation only) ---

HV_PAYMENT_TERMS_EXTENSION_PROPOSAL = {
    "title": "Add NET_45 and NET_60 to PaymentTermsCode",
    "rationale": (
        "CCP offer.terms_code accepts N45/N60/NET_30/NET_60/NET_90/DUE_ON_RECEIPT. "
        "INTEGRATION.md notes HV PaymentTermsCode lacks NET_45. Required before live pilot."
    ),
    "proposed_enum_values": [
        "NET_30",
        "NET_45",
        "NET_60",
        "NET_90",
        "N45",  # alias retained for CCP parity during transition
        "N60",
        "DUE_ON_RECEIPT",
    ],
    "fields": {
        "terms_code": "enum above",
        "payment_terms_days": "int 0..180 (source of truth for solver)",
    },
    "migration": "Additive enum values only; map existing N45→NET_45 at boundary if unified",
    "status": "PROPOSAL_ONLY — no production migration in this gate",
}
