"""Admitted records -> a typed planning Problem (pure, deterministic).

Everything here is derived only from admitted records (already hashed into the
signal bundle) and the profile policy, in canonical sorted order.
Eligibility exclusions are reported as notes, never silently dropped.
"""
from collections import defaultdict
from dataclasses import dataclass, field

from .finance import NATIVE_CREDIT_CODE, ceil_div, credit_gate, piastres, pv_piastres, resolve_dual_price

ROUTES = ("TERMS", "FUNDED", "CASH")


@dataclass
class Option:
    """One purchasable (hotel, offer, tier, route) combination; delivery periods vary."""
    hotel: str
    offer: str
    supplier: str
    sku: str
    category: str
    tier: int            # min_qty_total of the tier (0 = base price)
    route: str
    price_p: int         # what the hotel pays per unit (piastres)
    supplier_cash_p: int  # what the supplier receives per unit (FUNDED: from funder at 48h)
    unit_cost_p: int     # objective coefficient per unit (PV + penalty - rebate)
    pay_delay_days: int
    periods: tuple       # feasible delivery periods
    funded_use_p: int    # facility usage per unit (FUNDED only)


@dataclass
class Problem:
    T: int
    period_days: int
    hotels: dict
    skus: dict
    demand: dict          # (h,k) -> [qty_t1..qty_tT]
    demand_p90: dict
    inventory: dict       # (h,k) -> dict
    offers: dict
    tiers: dict           # offer -> sorted list of (min_qty, credit_p|None, cash_p|None)
    suppliers: dict
    budgets: dict         # (h,cat) -> piastres
    cash_budgets: dict    # (h,t) -> piastres
    options: list
    scores: dict
    forecasts: dict
    warm: dict
    funder_rate_bps: int
    notes: list = field(default_factory=list)
    blockers: list = field(default_factory=list)
    policy: dict = field(default_factory=dict)

    def hotels_list(self):
        return sorted(self.hotels)


def _by(admitted, rt):
    return [r for r in admitted if r["record_type"] == rt]


def build_problem(admitted, profile):
    pol = profile["policy"]
    hz = _by(admitted, "horizon")
    blockers, notes = [], []
    if len(hz) != 1:
        blockers.append({"code": "BLK_NO_HORIZON", "count": len(hz)})
        T, pdays = 1, 7
    else:
        T, pdays = hz[0]["periods"], hz[0]["period_days"]
    hotels = {r["hotel_id"]: r for r in _by(admitted, "hotel")}
    skus = {r["sku"]: r for r in _by(admitted, "sku")}
    suppliers = {r["supplier_ref"]: r for r in _by(admitted, "supplier")}
    scores = {r["supplier_ref"]: r for r in _by(admitted, "supplier_score")}
    forecasts = {(r["sku"], r["cluster"]): r for r in _by(admitted, "price_forecast")}
    all_funders = sorted(_by(admitted, "funder"), key=lambda r: r["funder_id"])
    funders = [f for f in all_funders if credit_gate(f["funder_id"])["allowed"]]
    for f in all_funders:
        if not credit_gate(f["funder_id"])["allowed"]:
            notes.append({"code": NATIVE_CREDIT_CODE, "funder_id": f["funder_id"]})
    funder_rate = funders[0]["rate_bps_annual"] if funders else None
    demand, demand_p90 = {}, {}
    for r in sorted(_by(admitted, "demand"), key=lambda r: (r["hotel_id"], r["sku"], r["period"])):
        if r["hotel_id"] not in hotels:
            blockers.append({"code": "BLK_MISSING_HOTEL", "hotel_id": r["hotel_id"]})
            continue
        if r["sku"] not in skus:
            b = {"code": "BLK_UNKNOWN_SKU", "hotel_id": r["hotel_id"], "sku": r["sku"]}
            if b not in blockers:  # fail closed: never silently drop demand
                blockers.append(b)
            continue
        if r["period"] > T:
            notes.append({"code": "N_DEMAND_OUTSIDE_HORIZON", "hotel_id": r["hotel_id"], "sku": r["sku"], "period": r["period"]})
            continue
        key = (r["hotel_id"], r["sku"])
        demand.setdefault(key, [0] * T)[r["period"] - 1] = r["qty"]
        demand_p90.setdefault(key, [0] * T)[r["period"] - 1] = r.get("qty_p90", r["qty"])
    if not demand:
        blockers.append({"code": "BLK_NO_DEMAND"})
    inventory = {(r["hotel_id"], r["sku"]): r for r in _by(admitted, "inventory")}
    for key in sorted(demand):
        if key not in inventory:
            blockers.append({"code": "BLK_MISSING_INVENTORY", "hotel_id": key[0], "sku": key[1]})
    budgets = {(r["hotel_id"], r["category"]): piastres(r["cap_egp"]) for r in _by(admitted, "budget")}
    for (h, k) in sorted(demand):
        cat = skus[k]["category"]
        if (h, cat) not in budgets:
            b = {"code": "BLK_MISSING_BUDGET", "hotel_id": h, "category": cat}
            if b not in blockers:
                blockers.append(b)
    cash_budgets = {(r["hotel_id"], r["period"]): piastres(r["cap_egp"]) for r in _by(admitted, "cash_budget")}
    approvals = {(r["hotel_id"], r["supplier_ref"]): r["status"] for r in _by(admitted, "approval")}
    brand_rules = defaultdict(set)
    for r in _by(admitted, "brand_rule"):
        brand_rules[(r["hotel_id"], r["sku"])].add(r["brand"])
    offers = {r["offer_id"]: r for r in _by(admitted, "offer")}
    tiers = {}
    for oid, o in sorted(offers.items()):
        base = (0, piastres(o["unit_price_egp"]) if "unit_price_egp" in o else None,
                piastres(o["cash_price_egp"]) if "cash_price_egp" in o else None)
        tiers[oid] = [base]
    for r in sorted(_by(admitted, "offer_tier"), key=lambda r: (r["offer_id"], r["min_qty_total"])):
        if r["offer_id"] not in offers:
            notes.append({"code": "N_TIER_WITHOUT_OFFER", "offer_id": r["offer_id"]})
            continue
        tiers[r["offer_id"]].append((r["min_qty_total"], piastres(r["unit_price_egp"]) if "unit_price_egp" in r else None,
                                     piastres(r["cash_price_egp"]) if "cash_price_egp" in r else None))
    warm = {(r["hotel_id"], r["offer_id"], r["period"]): r["qty"] for r in _by(admitted, "warm_start")}

    settle = pol.get("funder_settlement_days", 2)
    rebate_bps = pol.get("hotel_rebate_share_bps", 0)
    options = []
    demanded_skus_by_hotel = defaultdict(set)
    for (h, k) in demand:
        demanded_skus_by_hotel[h].add(k)
    for oid, o in sorted(offers.items()):
        s = o["supplier_ref"]
        if o["sku"] not in skus:
            notes.append({"code": "N_OFFER_UNKNOWN_SKU", "offer_id": oid})
            continue
        if s not in suppliers:
            notes.append({"code": "N_OFFER_SUPPLIER_NOT_ADMITTED", "offer_id": oid})
            continue
        k = o["sku"]
        cat = skus[k]["category"]
        lo = max(1 + o["lead_time_periods"], o["valid_from_period"])
        hi = min(o["valid_to_period"], T)
        periods = tuple(range(lo, hi + 1))
        if not periods:
            notes.append({"code": "N_OFFER_NO_FEASIBLE_PERIOD", "offer_id": oid})
            continue
        # Phase-B D5: an unscored supplier is not "perfect": configurable cold-start penalty (placeholder).
        pen_bps = ((scores[s]["penalty_bps"] if s in scores else pol.get("cold_start_penalty_bps", 0))
                   if pol.get("apply_reliability_penalty", True) else 0)
        for h in sorted(hotels):
            if k not in demanded_skus_by_hotel[h]:
                continue
            if pol.get("approval_policy") == "require_APPROVED" and approvals.get((h, s)) != "APPROVED":
                notes.append({"code": "N_SUPPLIER_NOT_APPROVED_FOR_HOTEL", "offer_id": oid, "hotel_id": h})
                continue
            rule = brand_rules.get((h, k))
            if rule is not None and o["brand"] not in rule:
                notes.append({"code": "N_BRAND_NOT_APPROVED", "offer_id": oid, "hotel_id": h, "brand": o["brand"]})
                continue
            hot = hotels[h]
            coc = hot["cost_of_capital_bps"] if pol.get("use_present_value", True) else 0
            for (tmin, credit, cash) in tiers[oid]:
                routes = []
                if credit is not None:
                    if not o.get("requires_early_payment", False):
                        routes.append(("TERMS", credit, credit, o["payment_terms_days"], 0))
                    dp = resolve_dual_price(credit, cash, o.get("supplier_confirmed_conversion", False))
                    funded_ok = dp["factorable"] and hot["facility_status"] == "ACTIVE"
                    if funder_rate is None:  # no non-native funder: FUNDED is never offered (HV_NO_NATIVE_CREDIT gate)
                        funded_ok = False
                    if funded_ok and pol.get("funded_route_requires_funder_viability", True):
                        if funder_rate is None:
                            funded_ok = False
                        else:  # funder earns at least its cost of capital over the financed days
                            days = max(o["payment_terms_days"] - settle, 0)
                            need = dp["cash"] * funder_rate * days
                            funded_ok = (credit - dp["cash"]) * 10_000 * 365 >= need
                    if funded_ok:
                        surplus = 0
                        if rebate_bps and funder_rate is not None:
                            days = max(o["payment_terms_days"] - settle, 0)
                            fcost = dp["cash"] * funder_rate * days // (10_000 * 365)
                            surplus = max(credit - dp["cash"] - fcost, 0) * rebate_bps // 10_000
                        routes.append(("FUNDED", credit, dp["cash"], o["payment_terms_days"], surplus))
                elif cash is not None:  # cash-only quote: hotel pays the cash price on receipt (HV R3)
                    routes.append(("CASH", cash, cash, 0, 0))
                # dominance: FUNDED costs the hotel the same as TERMS and only adds facility usage,
                # so it is kept only when TERMS is unavailable or a rebate makes it cheaper
                rmap = {r[0]: r for r in routes}
                if "TERMS" in rmap and "FUNDED" in rmap and rmap["FUNDED"][4] <= 0:
                    routes = [r for r in routes if r[0] != "FUNDED"]
                for (rt, price, sup_cash, delay, rebate) in routes:
                    cost = pv_piastres(price, delay, coc) + price * pen_bps // 10_000 - rebate
                    options.append(Option(h, oid, s, k, cat, tmin, rt, price, sup_cash, cost, delay, periods,
                                          sup_cash if rt == "FUNDED" else 0))
    covered = {(op.hotel, op.sku) for op in options}
    for key in sorted(demand):
        if key not in covered and sum(demand[key]) > 0:
            blockers.append({"code": "BLK_NO_OFFERS", "hotel_id": key[0], "sku": key[1]})
    P = Problem(T, pdays, hotels, skus, demand, demand_p90, inventory, offers, tiers, suppliers, budgets,
                cash_budgets, options, scores, forecasts, warm, funder_rate, notes, blockers, pol)
    P.admitted = admitted
    return P


def pay_period(t, delay_days, period_days):
    """Period in which a delivery in period t is paid (1-based)."""
    return t + ceil_div(delay_days, period_days) if delay_days > 0 else t
