"""Deterministic pre-solve de-scoping (lab wrapper). Isolates blocked SKUs before HiGHS."""
from __future__ import annotations
from collections import defaultdict
from typing import Any


def descoped_records(
    records: list[dict],
    *,
    now_period: int = 1,
) -> tuple[list[dict], list[dict]]:
    """Return (kept_records, blocked_findings).

    Blocks:
    - offers with max_qty_per_period <= 0
    - offers expired relative to now_period (valid_to_period < now_period)
    - demand SKUs with zero usable offer capacity after filters
    """
    findings: list[dict] = []
    offers = [r for r in records if r.get("record_type") == "offer"]
    usable_skus: set[str] = set()
    blocked_offer_ids: set[str] = set()

    for o in offers:
        oid = o.get("offer_id")
        max_q = int(o.get("max_qty_per_period") or 0)
        v_to = int(o.get("valid_to_period") or 0)
        v_from = int(o.get("valid_from_period") or 1)
        if max_q <= 0:
            findings.append({
                "code": "NO_USABLE_OFFER_CAPACITY",
                "offer_id": oid,
                "sku": o.get("sku"),
                "reason": "max_qty_per_period<=0",
            })
            if oid:
                blocked_offer_ids.add(oid)
            continue
        if v_to < now_period or v_from > now_period and v_to < now_period:
            findings.append({
                "code": "STALE_QUOTE",
                "offer_id": oid,
                "sku": o.get("sku"),
                "reason": f"valid_to_period={v_to}<now={now_period}",
            })
            if oid:
                blocked_offer_ids.add(oid)
            continue
        usable_skus.add(o.get("sku"))

    # capacity by sku from remaining offers
    cap: dict[str, int] = defaultdict(int)
    for o in offers:
        if o.get("offer_id") in blocked_offer_ids:
            continue
        cap[o["sku"]] += int(o.get("max_qty_per_period") or 0)

    demand_skus = {r["sku"] for r in records if r.get("record_type") == "demand"}
    blocked_skus = set()
    for sku in demand_skus:
        if cap.get(sku, 0) <= 0 or sku not in usable_skus:
            blocked_skus.add(sku)
            findings.append({
                "code": "NO_USABLE_OFFER_CAPACITY",
                "sku": sku,
                "reason": "no_live_offer_capacity",
            })

    kept = []
    for r in records:
        rt = r.get("record_type")
        if rt == "offer" and r.get("offer_id") in blocked_offer_ids:
            continue
        if rt == "offer_tier" and r.get("offer_id") in blocked_offer_ids:
            continue
        if rt in ("demand", "inventory") and r.get("sku") in blocked_skus:
            continue
        kept.append(r)

    return kept, findings
