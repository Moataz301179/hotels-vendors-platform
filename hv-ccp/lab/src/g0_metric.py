"""G0 metric — period-accurate fill (perishable vs dry) + Δ_quality. Lab only."""
from __future__ import annotations
from dataclasses import dataclass, field
from decimal import Decimal, ROUND_HALF_EVEN
from typing import Any, Iterable

PERISHABLE_MARKERS = ("TOM", "CHK", "EGG", "OIL")


def is_perishable_sku(sku: str) -> bool:
    return sku.startswith("FNB-") and any(m in sku for m in PERISHABLE_MARKERS)


@dataclass
class LineResult:
    sku: str
    period: int
    qty: int
    p_actual_same_period_p: int
    p_solver_p: int
    contribution_p: int


@dataclass
class MetricResult:
    delta_quality_p: int
    delta_quality_pct: float | None
    baseline_spend_p: int
    solver_spend_p: int
    demand_qty_total: int
    allocated_qty_total: int
    coverage_pct: float
    perishable_period_fill_pct: float
    dry_period_fill_pct: float
    lines: list[LineResult] = field(default_factory=list)
    notes: list[str] = field(default_factory=list)

    @property
    def pass_g0(self) -> bool | None:
        if self.baseline_spend_p <= 0:
            return None
        return (
            self.delta_quality_pct is not None
            and self.delta_quality_pct >= 3.0
            and self.coverage_pct >= 90.0
        )

    @property
    def stop_g0(self) -> bool | None:
        if self.baseline_spend_p <= 0:
            return None
        if self.coverage_pct < 80.0:
            return True
        if self.delta_quality_pct is not None and self.delta_quality_pct < 1.5:
            return True
        return False


def _piastres(x: Any) -> int:
    if isinstance(x, int):
        return x
    if isinstance(x, str):
        return int((Decimal(x) * 100).quantize(Decimal("1"), rounding=ROUND_HALF_EVEN))
    if isinstance(x, float):
        raise ValueError("float money not allowed")
    raise TypeError(type(x))


def build_actual_price_index(records: Iterable[dict]) -> dict[tuple[str, int], int]:
    offers_by_sku: dict[str, list[dict]] = {}
    for r in records:
        if r.get("record_type") != "offer":
            continue
        offers_by_sku.setdefault(r["sku"], []).append(r)
    index: dict[tuple[str, int], int] = {}
    for sku, offers in offers_by_sku.items():
        prices = []
        for o in offers:
            if o.get("unit_price_egp"):
                prices.append(_piastres(o["unit_price_egp"]))
            elif o.get("cash_price_egp"):
                prices.append(_piastres(o["cash_price_egp"]))
        if not prices:
            continue
        prices.sort()
        pick = prices[min(len(prices) - 1, max(0, (3 * len(prices)) // 4))]
        for t in range(1, 13):
            index[(sku, t)] = pick
    return index


def compute_delta_quality(
    *,
    demand_records: list[dict],
    allocation: list[dict],
    actual_price_index: dict[tuple[str, int], int],
    inventory_records: list[dict] | None = None,
    use_net_of_inventory: bool = True,
) -> MetricResult:
    notes: list[str] = []
    demand_map: dict[tuple[str, str, int], int] = {}
    for r in demand_records:
        if r.get("record_type") and r["record_type"] != "demand":
            continue
        key = (r["hotel_id"], r["sku"], int(r["period"]))
        demand_map[key] = demand_map.get(key, 0) + int(r["qty"])

    opening: dict[tuple[str, str], int] = {}
    storage: dict[tuple[str, str], int] = {}
    if inventory_records:
        for r in inventory_records:
            if r.get("record_type") and r["record_type"] != "inventory":
                continue
            k = (r["hotel_id"], r["sku"])
            opening[k] = opening.get(k, 0) + int(r.get("opening_qty") or 0)
            storage[k] = int(r.get("storage_max") or 0)

    need_map: dict[tuple[str, str, int], int] = {}
    remaining = dict(opening)
    for hotel_id, sku, period in sorted(demand_map.keys(), key=lambda x: (x[0], x[1], x[2])):
        d = demand_map[(hotel_id, sku, period)]
        if is_perishable_sku(sku):
            need_map[(hotel_id, sku, period)] = d
        elif use_net_of_inventory:
            inv_key = (hotel_id, sku)
            take = min(d, remaining.get(inv_key, 0))
            remaining[inv_key] = remaining.get(inv_key, 0) - take
            need_map[(hotel_id, sku, period)] = d - take
        else:
            need_map[(hotel_id, sku, period)] = d

    alloc_by: dict[tuple[str, str, int], int] = {}
    for line in allocation or []:
        key = (line["hotel_id"], line["sku"], int(line["period"]))
        alloc_by[key] = alloc_by.get(key, 0) + int(line.get("qty") or 0)

    fill_perish_num = fill_perish_den = 0
    fill_dry_num = fill_dry_den = 0
    carry: dict[tuple[str, str], int] = {}

    for hotel_id, sku, period in sorted(need_map.keys(), key=lambda x: (x[0], x[1], x[2])):
        need = need_map[(hotel_id, sku, period)]
        recv = alloc_by.get((hotel_id, sku, period), 0)
        hk = (hotel_id, sku)
        if is_perishable_sku(sku):
            met = min(need, recv)
            fill_perish_num += met
            fill_perish_den += need
        else:
            available = carry.get(hk, 0) + recv
            met = min(need, available)
            carry[hk] = available - met
            cap = storage.get(hk, 10**9)
            if carry[hk] > cap:
                carry[hk] = cap
            fill_dry_num += met
            fill_dry_den += need

    demand_qty_total = sum(need_map.values())
    allocated_toward_need = fill_perish_num + fill_dry_num
    coverage = 0.0 if demand_qty_total == 0 else 100.0 * allocated_toward_need / demand_qty_total
    perish_pct = 0.0 if fill_perish_den == 0 else 100.0 * fill_perish_num / fill_perish_den
    dry_pct = 0.0 if fill_dry_den == 0 else 100.0 * fill_dry_num / fill_dry_den

    baseline_spend_p = 0
    solver_spend_p = 0
    lines: list[LineResult] = []
    for (hotel_id, sku, period), qty_needed in sorted(need_map.items()):
        p_actual = actual_price_index.get((sku, period))
        if p_actual is None:
            notes.append(f"missing_actual_price:{sku}:p{period}")
            continue
        baseline_spend_p += p_actual * qty_needed

    for line in allocation or []:
        q = int(line.get("qty") or 0)
        sku = line["sku"]
        period = int(line["period"])
        p_sol = int(line["hotel_unit_price_p"]) if "hotel_unit_price_p" in line else _piastres(line["unit_price_egp"])
        solver_spend_p += p_sol * q
        p_actual = actual_price_index.get((sku, period))
        if p_actual is None:
            for t in range(1, 13):
                if (sku, t) in actual_price_index:
                    p_actual = actual_price_index[(sku, t)]
                    break
        if p_actual is None:
            continue
        lines.append(LineResult(sku, period, q, p_actual, p_sol, (p_actual - p_sol) * q))

    delta_p = sum(l.contribution_p for l in lines)
    pct = (100.0 * delta_p / baseline_spend_p) if baseline_spend_p > 0 else None

    return MetricResult(
        delta_quality_p=delta_p,
        delta_quality_pct=pct,
        baseline_spend_p=baseline_spend_p,
        solver_spend_p=solver_spend_p,
        demand_qty_total=demand_qty_total,
        allocated_qty_total=allocated_toward_need,
        coverage_pct=coverage,
        perishable_period_fill_pct=perish_pct,
        dry_period_fill_pct=dry_pct,
        lines=lines,
        notes=notes,
    )


DEFAULT_SCALE = 1000


def to_scaled_qty(qty_natural, scale: int = DEFAULT_SCALE) -> int:
    d = Decimal(str(qty_natural)) * Decimal(scale)
    return int(d.quantize(Decimal("1"), rounding=ROUND_HALF_EVEN))


def from_scaled_qty(qty_scaled: int, scale: int = DEFAULT_SCALE) -> Decimal:
    return (Decimal(qty_scaled) / Decimal(scale)).quantize(Decimal("0.001"))
