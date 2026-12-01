"""Independent optimality/feasibility certificate checker (post-solve validator).

Deliberately separate code: it does NOT import the problem builder or any model.
It re-derives eligibility, prices, payment routes and every constraint family
directly from the admitted records and the profile policy, in exact integer
piastres, and recomputes the objective. Pure functions only, no I/O, no floats:
kept small so it can be mirrored in Lean 4 (planned formal-verification stage).
"""
from collections import defaultdict
from decimal import ROUND_HALF_EVEN, Decimal

BPS = 10_000


def _p(s):
    q = Decimal(s) * 100
    assert q == q.to_integral_value()
    return int(q)


def _pv(amount, days, bps):
    return int((Decimal(amount) * (1 - Decimal(bps) * Decimal(days) / (Decimal(BPS) * 365))).to_integral_value(ROUND_HALF_EVEN))


def _dual(credit, cash, confirmed):
    if credit is None:
        return False, cash
    if cash is None:
        return bool(confirmed), credit * (BPS - 1200) // BPS
    return (credit - cash) * BPS // credit >= 800, cash


def _ceil(a, b):
    return -((-a) // b)


def certify(admitted, policy, allocation, drops, claimed_objective_p, bound_p):
    R = defaultdict(list)
    for r in admitted:
        R[r["record_type"]].append(r)
    hz = R["horizon"][0]
    T, pdays = hz["periods"], hz["period_days"]
    hotels = {r["hotel_id"]: r for r in R["hotel"]}
    skus = {r["sku"]: r for r in R["sku"]}
    offers = {r["offer_id"]: r for r in R["offer"]}
    sup = {r["supplier_ref"]: r for r in R["supplier"]}
    score = {r["supplier_ref"]: r["penalty_bps"] for r in R["supplier_score"]}
    appr = {(r["hotel_id"], r["supplier_ref"]): r["status"] for r in R["approval"]}
    brands = defaultdict(set)
    for r in R["brand_rule"]:
        brands[(r["hotel_id"], r["sku"])].add(r["brand"])
    tiers = defaultdict(dict)
    for o in offers.values():
        tiers[o["offer_id"]][0] = (_p(o["unit_price_egp"]) if "unit_price_egp" in o else None,
                                   _p(o["cash_price_egp"]) if "cash_price_egp" in o else None)
    for t in R["offer_tier"]:
        tiers[t["offer_id"]][t["min_qty_total"]] = (_p(t["unit_price_egp"]) if "unit_price_egp" in t else None,
                                                    _p(t["cash_price_egp"]) if "cash_price_egp" in t else None)
    funder = sorted(R["funder"], key=lambda r: r["funder_id"])
    frate = funder[0]["rate_bps_annual"] if funder else None
    demand = defaultdict(lambda: [0] * T)
    for r in R["demand"]:
        if r["period"] <= T:
            demand[(r["hotel_id"], r["sku"])][r["period"] - 1] = r["qty"]
    inv = {(r["hotel_id"], r["sku"]): r for r in R["inventory"]}
    budgets = {(r["hotel_id"], r["category"]): _p(r["cap_egp"]) for r in R["budget"]}
    cashb = {(r["hotel_id"], r["period"]): _p(r["cap_egp"]) for r in R["cash_budget"]}
    settle = policy.get("funder_settlement_days", 2)
    pen_on = policy.get("apply_reliability_penalty", True)
    pv_on = policy.get("use_present_value", True)

    fam = defaultdict(lambda: {"checked": 0, "violations": 0, "min_slack": None})
    viol = []

    def chk(name, slack, detail):
        f = fam[name]
        f["checked"] += 1
        f["min_slack"] = slack if f["min_slack"] is None else min(f["min_slack"], slack)
        if slack < 0:
            f["violations"] += 1
            viol.append({"family": name, "slack": slack, **detail})

    obj = 0
    rec = defaultdict(int)
    spend = defaultdict(int)
    st, ot, hot, hst_val, facility, cashp = (defaultdict(int) for _ in range(6))
    tier_of = defaultdict(set)
    pooled = defaultdict(int)
    split = defaultdict(set)
    for a in allocation:
        h, o, t, b, route, q = a["hotel_id"], a["offer_id"], a["period"], a["tier_min_qty"], a["route"], a["qty"]
        ok = q > 0 and h in hotels and o in offers and b in tiers[o]
        if not ok:
            chk("eligibility", -1, {"line": [h, o, t]})
            continue
        of = offers[o]
        s, k = of["supplier_ref"], of["sku"]
        hot_ = hotels[h]
        elig = (k in skus and s in sup and appr.get((h, s)) == "APPROVED"
                and ((h, k) not in brands or of["brand"] in brands[(h, k)])
                and max(1 + of["lead_time_periods"], of["valid_from_period"]) <= t <= min(of["valid_to_period"], T)
                and (h, k) in demand)
        credit, cash = tiers[o][b]
        if route == "TERMS":
            elig = elig and credit is not None and not of.get("requires_early_payment", False)
            price, delay, fuse = credit, of["payment_terms_days"], 0
        elif route == "FUNDED":
            fact, sc = _dual(credit, cash, of.get("supplier_confirmed_conversion", False))
            viable = True
            if policy.get("funded_route_requires_funder_viability", True):
                viable = frate is not None and credit is not None and \
                    (credit - sc) * BPS * 365 >= sc * frate * max(of["payment_terms_days"] - settle, 0)
            elig = elig and credit is not None and fact and hot_["facility_status"] == "ACTIVE" and viable
            price, delay, fuse = credit, of["payment_terms_days"], sc
        elif route == "CASH":
            elig = elig and credit is None and cash is not None
            price, delay, fuse = cash, 0, 0
        else:
            elig = False
            price, delay, fuse = 0, 0, 0
        chk("eligibility", 0 if elig else -1, {"line": [h, o, t, b, route]})
        if not elig:
            continue
        coc = hot_["cost_of_capital_bps"] if pv_on else 0
        pen = score.get(s, policy.get("cold_start_penalty_bps", 0)) if pen_on else 0
        rebate = 0
        if route == "FUNDED" and policy.get("hotel_rebate_share_bps", 0) and frate is not None:
            days = max(of["payment_terms_days"] - settle, 0)
            rebate = max(credit - fuse - fuse * frate * days // (BPS * 365), 0) * policy["hotel_rebate_share_bps"] // BPS
        obj += (_pv(price, delay, coc) + price * pen // BPS - rebate) * q
        rec[(h, k, t)] += q
        spend[(h, skus[k]["category"])] += price * q
        st[(s, t)] += q
        ot[(o, t)] += q
        hot[(h, o, t)] += q
        hst_val[(h, s, t)] += price * q
        facility[h] += fuse * q
        pp = t + _ceil(delay, pdays) if delay > 0 else t
        if pp <= T:
            cashp[(h, pp)] += price * q
        tier_of[o].add(b)
        pooled[o] += q
        split[(h, k, t)].add(o)
    for (h, k), d in sorted(demand.items()):
        if (h, k) not in inv:
            continue
        iv = inv[(h, k)]
        level = iv["opening_qty"]
        for t in range(1, T + 1):
            level += rec[(h, k, t)] - d[t - 1]
            chk("par_min", level - iv["par_min"], {"hotel_id": h, "sku": k, "period": t})
            chk("storage_max", iv["storage_max"] - level, {"hotel_id": h, "sku": k, "period": t})
    for key, v in sorted(spend.items()):
        chk("budget", budgets[key] - v if key in budgets else -1, {"key": list(key)})
    for (s, t), v in sorted(st.items()):
        chk("supplier_capacity", sup[s]["capacity_per_period"] - v, {"supplier_ref": s, "period": t})
    for (o, t), v in sorted(ot.items()):
        chk("offer_max", offers[o]["max_qty_per_period"] - v, {"offer_id": o, "period": t})
    for (h, o, t), v in sorted(hot.items()):
        chk("moq", v - offers[o]["min_qty"], {"hotel_id": h, "offer_id": o, "period": t})
    mx = policy.get("max_suppliers_per_line")
    if mx is not None:
        for key, os_ in sorted(split.items()):
            chk("split", mx - len(os_), {"key": list(map(str, key))})
    for (h, s, t), v in sorted(hst_val.items()):
        chk("mov", v - _p(sup[s]["min_order_value_egp"]), {"hotel_id": h, "supplier_ref": s, "period": t})
    for o, bs in sorted(tier_of.items()):
        chk("tier_single", 0 if len(bs) == 1 else -1, {"offer_id": o})
        chk("tier_min", pooled[o] - max(bs), {"offer_id": o})
    for h, v in sorted(facility.items()):
        if v > 0:
            lim = _p(hotels[h]["facility_limit_egp"])
            chk("facility", lim - v, {"hotel_id": h})
    for key, v in sorted(cashp.items()):
        if key in cashb:
            chk("cash_budget", cashb[key] - v, {"key": list(map(str, key))})
    # consolidated drops: every delivering (supplier, zone, period) pays its fee once
    need = {(offers[a["offer_id"]]["supplier_ref"], hotels[a["hotel_id"]]["zone"], a["period"])
            for a in allocation if a["qty"] > 0 and a["offer_id"] in offers and a["hotel_id"] in hotels}
    fees = sum(_p(sup[s]["delivery_fee_egp"]) for (s, z, t) in need if s in sup)
    obj += fees
    claimed_drops = {(d["supplier_ref"], d["zone"], d["period"]) for d in drops}
    fee_need = {k for k in need if k[0] in sup and _p(sup[k[0]]["delivery_fee_egp"]) > 0}
    chk("drops_consistent", 0 if fee_need <= claimed_drops else -1, {"missing": sorted(map(list, fee_need - claimed_drops))})
    obj_ok = claimed_objective_p == obj
    gap = None
    if bound_p is not None:
        if bound_p > obj:
            chk("bound_valid", -1, {"bound_p": bound_p, "objective_p": obj})
        gap = str((Decimal(obj - bound_p) / Decimal(max(abs(obj), 1))).quantize(Decimal("0.000001")))
    passed = not viol and obj_ok
    return {"schema": "ccp.certificate/1", "verdict": "PASS" if passed else "FAIL",
            "objective_recomputed_p": obj, "objective_claimed_p": claimed_objective_p, "objective_match": obj_ok,
            "bound_p": bound_p, "gap": gap, "families": {k: dict(v) for k, v in sorted(fam.items())},
            "violations": viol[:50], "violation_count": len(viol)}
