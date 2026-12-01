"""Deterministic ERP/POS ↔ hv-ccp canonical adapter (lab, isolated).

Supports payload shapes inspired by Oracle Opera / Materials Control, SunSystems,
Foodics, and Odoo. Schema-validated; fail-closed on outbound without cert+approver.
"""
from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_EVEN
from typing import Any

from option_a_adapter import to_ccp_qty, from_ccp_qty, scale_for

SUPPORTED_SOURCES = frozenset({"opera", "materials_control", "sunsystems", "foodics", "odoo", "generic"})


@dataclass
class IngestResult:
    demand_records: list[dict]
    inventory_records: list[dict]
    quarantined: list[dict]
    source: str


def _dec(x: Any) -> Decimal:
    return Decimal(str(x))


def _map_uom_qty(sku: str, qty: Any, uom: str | None) -> tuple[int, str]:
    """Convert external qty/UOM to Option A milli-units (int). Zero float path."""
    q = _dec(qty)
    u = (uom or "unit").lower()
    # trivial UOM normalize into base (no float)
    if u in ("g", "gram", "grams"):
        q = q / Decimal(1000)  # → kg
    elif u in ("ml", "milliliter", "millilitre"):
        q = q / Decimal(1000)  # → l
    scaled = to_ccp_qty(sku, q)
    return scaled, scale_for(sku).base_unit


def _extract_lines(payload: dict) -> list[dict]:
    src = (payload.get("source") or payload.get("system") or "generic").lower()
    if src in ("opera", "materials_control"):
        return list(payload.get("items") or payload.get("lines") or [])
    if src == "sunsystems":
        return list(payload.get("transactions") or payload.get("lines") or [])
    if src == "foodics":
        return list(payload.get("products") or payload.get("inventory_items") or payload.get("lines") or [])
    if src == "odoo":
        return list(payload.get("stock_quants") or payload.get("order_lines") or payload.get("lines") or [])
    return list(payload.get("lines") or payload.get("items") or [])


def ingest_erp_payload(payload: dict, *, hotel_id: str, period: int = 1, observed_at: str = "2026-12-01T12:00:00Z") -> IngestResult:
    """Map ERP/POS payload → canonical demand + inventory; quarantine bad lines only."""
    source = (payload.get("source") or payload.get("system") or "generic").lower()
    if source not in SUPPORTED_SOURCES:
        source = "generic"

    demand: list[dict] = []
    inventory: list[dict] = []
    quarantined: list[dict] = []

    for i, line in enumerate(_extract_lines(payload)):
        n_d, n_i = len(demand), len(inventory)
        try:
            sku = line.get("sku") or line.get("item_code") or line.get("product_code") or line.get("default_code")
            if not sku or not isinstance(sku, str):
                raise ValueError("missing_sku")
            # qty: demand signal (par gap or order qty)
            raw_qty = None
            for _k in ("qty", "quantity", "qty_demand", "reorder_qty"):
                if line.get(_k) is not None:
                    raw_qty = line[_k]
                    break
            if raw_qty is None:
                raise ValueError("missing_qty")
            # reject native float in payload numbers that are binary floats without string form
            if isinstance(raw_qty, float):
                raise ValueError("float_qty_not_allowed_use_string_or_int")
            uom = line.get("uom") or line.get("unit") or line.get("uom_name")
            qty_scaled, base_uom = _map_uom_qty(sku, raw_qty, uom)
            if qty_scaled < 0:
                raise ValueError("negative_qty")
            if qty_scaled == 0:
                raise ValueError("zero_qty")

            demand.append({
                "record_type": "demand",
                "hotel_id": hotel_id,
                "sku": sku,
                "period": int(line.get("period") or period),
                "qty": qty_scaled,
                "qty_natural": str(raw_qty),
                "qty_scale": scale_for(sku).scale,
                "source": "ERP",
                "model_version": f"erp-pos-{source}-1.0.0",
                "observed_at": observed_at,
                "external_item_code": line.get("item_code") or line.get("product_code") or sku,
                "uom_base": base_uom,
            })

            soh = line.get("stock_on_hand") or line.get("qty_available") or line.get("on_hand")
            par = line.get("par_level") or line.get("par_min") or line.get("reorder_point")
            if soh is not None or par is not None:
                if isinstance(soh, float) or isinstance(par, float):
                    raise ValueError("float_inventory_not_allowed")
                opening = to_ccp_qty(sku, soh or 0)
                par_min = to_ccp_qty(sku, par or 0)
                inventory.append({
                    "record_type": "inventory",
                    "hotel_id": hotel_id,
                    "sku": sku,
                    "opening_qty": opening,
                    "par_min": par_min,
                    "storage_max": max(opening + par_min + to_ccp_qty(sku, line.get("storage_max") or par_min or 1), opening),
                    "observed_at": observed_at,
                })
        except Exception as e:
            del demand[n_d:], inventory[n_i:]  # atomic per line
            quarantined.append({
                "code": "QUARANTINED_LINE",
                "line_index": i,
                "reason": str(e),
                "raw": {k: line.get(k) for k in list(line.keys())[:12]} if isinstance(line, dict) else {},
            })

    return IngestResult(demand_records=demand, inventory_records=inventory, quarantined=quarantined, source=source)


def export_approved_po(
    *,
    allocation: list[dict],
    certificate: dict | None,
    approved_by: str | None,
    hotel_id: str,
    target: str = "generic",
) -> dict:
    """Emit ERP-ready PO only with PASS cert + named approver. Strip supplier cost/margin."""
    if not isinstance(certificate, dict) or certificate.get("verdict") != "PASS":
        raise RuntimeError("EXPORT_REQUIRES_PASS_CERTIFICATE")
    if not isinstance(approved_by, str) or not approved_by.strip():
        raise RuntimeError("EXPORT_REQUIRES_NAMED_APPROVER")
    # certificate scope/expiry: enforced WHEN the certificate carries the fields (making them mandatory is OPEN)
    if "hotel_id" in certificate and certificate["hotel_id"] != hotel_id:
        raise RuntimeError("EXPORT_CERTIFICATE_SCOPE_MISMATCH")
    if "expires_at" in certificate:
        _t = _epoch(certificate["expires_at"])
        if _t is None or _t < _time.time():
            raise RuntimeError("EXPORT_CERTIFICATE_EXPIRED")

    lines = []
    for a in allocation or []:
        if not isinstance(a, dict) or not isinstance(a.get("sku"), str):
            raise RuntimeError("EXPORT_MALFORMED_ALLOCATION")
        if a.get("hotel_id") and a["hotel_id"] != hotel_id:
            continue
        sku = a["sku"]
        try:
            qty_scaled = int(a.get("qty") or 0)
        except (TypeError, ValueError, OverflowError):
            raise RuntimeError("EXPORT_MALFORMED_ALLOCATION")
        # reverse Option A for ERP natural qty string
        natural = str(from_ccp_qty(sku, qty_scaled)) if scale_for(sku).scale > 1 else str(qty_scaled)
        lines.append({
            "sku": sku,
            "qty": natural,
            "uom": scale_for(sku).base_unit,
            "period": a.get("period"),
            "supplier_key": a["supplier_key"] if __import__("re").fullmatch(r"SUP-[0-9a-f]{16}", str(a.get("supplier_key") or "")) else "SUP-REDACTED",
            # explicit strip — never export hotel-visible internal margin fields
            # no unit_price from supplier cash, no supplier_unit_receipt_p
            "route": a.get("route"),
        })

    payload = {
        "document_type": "PURCHASE_ORDER_DRAFT",
        "hotel_id": hotel_id,
        "target_erp": target,
        "approved_by": approved_by,
        "certificate_verdict": "PASS",
        "lines": lines,
    }
    return payload


# ---- STAGE2_FAULT_SCREEN: per-line screens; bad lines quarantined, valid lines continue ----
import time as _time
from datetime import datetime as _dt, timezone as _tz

STALE_FNB_SECONDS = 48 * 3600        # OPEN-PROPOSED (Mozi prompt: F&B quotes stale after 48h)
STALE_DRY_SECONDS = 14 * 24 * 3600   # OPEN-PROPOSED (dry/HK stale after 14d)


def _epoch(v):
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        return float(v)
    if isinstance(v, str):
        try:
            return _dt.fromisoformat(v.replace("Z", "+00:00")).astimezone(_tz.utc).timestamp()
        except ValueError:
            return None
    return None


def screen_line(line: dict, *, now: float, funder_id: str | None = None) -> str | None:
    """Return a quarantine reason, or None if the line passes the stage-2 screens."""
    sku = str(line.get("sku") or line.get("item_code") or line.get("product_code") or line.get("default_code") or "")
    qo = line.get("quote_observed_at")
    if qo is not None:
        t = _epoch(qo)
        if t is None:
            return "unparseable_quote_time"
        limit = STALE_FNB_SECONDS if sku.startswith("FNB-") else STALE_DRY_SECONDS
        if now - t > limit:
            return "stale_quote_fnb_gt_48h" if sku.startswith("FNB-") else "stale_quote_dry_hk_gt_14d"
    route = line.get("route")
    if route is not None and not isinstance(route, str):
        return "invalid_route"
    td = line.get("terms_days")
    if route == "TERMS" and td is not None:
        if isinstance(td, bool) or not (isinstance(td, int) or (isinstance(td, str) and td.strip().isdigit())):
            return "invalid_terms_days"
        td = int(td)
    if route == "FUNDED" or (route == "TERMS" and td in (45, 60)):
        from hvccp.finance import credit_gate
        from hvccp.release_gates import _verified
        if not credit_gate(line.get("funder_id", funder_id))["allowed"]:
            return "funder_not_allowlisted"
        if not _verified(line.get("eta"), now):
            return "unverified_eta_tax_uuid"
    return None


def ingest_mixed_payload(payload: dict, *, hotel_id: str, now: float | None = None, period: int = 1,
                         observed_at: str = "2026-12-01T12:00:00Z") -> IngestResult:
    """Screen each line, quarantine bad ones (QUARANTINED_LINE), ingest the rest unchanged."""
    if not isinstance(payload, dict):
        raise ValueError("INVALID_PAYLOAD")
    now = _time.time() if now is None else now
    lines = _extract_lines(payload)
    good, quarantined, idx_map = [], [], []
    for i, ln in enumerate(lines):
        if not isinstance(ln, dict):
            quarantined.append({"code": "QUARANTINED_LINE", "line_index": i, "reason": "row_not_object", "raw": {}})
            continue
        try:
            why = screen_line(ln, now=now)
        except Exception as e:  # fail closed
            why = "screen_error:" + type(e).__name__
        if why:
            quarantined.append({"code": "QUARANTINED_LINE", "line_index": i, "reason": why,
                                "raw": {k: ln.get(k) for k in list(ln.keys())[:12]}})
        else:
            good.append(ln); idx_map.append(i)
    sub = dict(payload); sub["lines"] = good
    for k in ("items", "transactions", "products", "inventory_items", "stock_quants", "order_lines"):
        sub.pop(k, None)
    r = ingest_erp_payload(sub, hotel_id=hotel_id, period=period, observed_at=observed_at)
    for q in r.quarantined:
        q["line_index"] = idx_map[q["line_index"]]
    r.quarantined = quarantined + r.quarantined
    return r
