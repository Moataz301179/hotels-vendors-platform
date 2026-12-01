"""plan_v2: joint procurement + finance MILP (HV quote award, multi-period).

Decision variables x[h, offer, tier, route, t] (integer units delivered to hotel h
in period t, bought under an all-units volume tier and a payment/funding route).
Constraints (families are tagged for the certificate and elastic diagnostics):
  inventory   par_min <= opening + cum(receipts) - cum(demand) <= storage_max   [quantity]
  budget      sum(price*x) <= cap per (hotel, category)                         [budget]
  supplier_capacity  sum(x) <= capacity per (supplier, period)                  [supplier_capacity]
  offer_max   sum_h(x) <= max_qty_per_period per (offer, period)                [supplier_capacity]
  moq         min_qty*w <= sum(x) <= M*w per (hotel, offer, period)
  split       sum_offers(w) <= max_suppliers_per_line per (hotel, sku, period)
  mov         sum(price*x) >= MOV*y, sum(x) <= M*y per (hotel, supplier, period)
  drop        y <= Y per (supplier, zone, period); fee*Y in objective (consolidated delivery)
  tier        min_qty*z <= sum(x) <= M*z, sum_b z = 1 per offer (pooled across hotels)
  facility    sum(cash_to_supplier*x_FUNDED) <= facility limit per hotel        [finance]
  cash        payments falling due in period p <= cash budget (if given)        [finance]
Objective: hotel PV cost (cost of capital over payment delay) + reliability
penalty - rebate (policy, default 0) + consolidated delivery fees. Integer piastres.
"""
from collections import defaultdict
from decimal import Decimal

from ..problem import pay_period
from ..solverkit import Model, exact_check

COUPLING = ("tier", "supplier_capacity", "offer_max")


def shortage_penalty_p(P, gap_rel="0"):
    """Per-unit shortage penalty (integer piastres), or None when policy.shortage_penalty_enabled is off.

    Formula: pen = ceil(U / (1 - gap)) + 1, where gap = solver_options.mip_rel_gap and
    U = sum over demanded (hotel, sku) of required_units * max(1, max option unit_cost_p)
        + sum over hotels, suppliers, periods of delivery_fee_p.
    U upper-bounds the objective of any plan that fills every unit. A gap-optimal incumbent
    satisfies obj <= F / (1 - gap) <= U / (1 - gap) when a full-fill plan of cost F exists, so a
    plan with even one short unit (obj >= pen) is strictly worse than that bound and cannot be
    returned as the incumbent inside mip_rel_gap."""
    if not P.policy.get("shortage_penalty_enabled", False):
        return None
    from ..finance import ceil_div, piastres
    gap = Decimal(str(gap_rel))
    if not (Decimal(0) <= gap < Decimal(1)):
        raise ValueError(f"mip_rel_gap out of range for shortage penalty: {gap}")
    maxc = defaultdict(int)
    for op in P.options:
        maxc[(op.hotel, op.sku)] = max(maxc[(op.hotel, op.sku)], op.unit_cost_p, 1)
    U = 0
    for (h, k), d in sorted(P.demand.items()):
        inv = P.inventory.get((h, k))
        need = sum(d) + (max(0, inv["par_min"] - inv["opening_qty"]) if inv is not None else 0)
        U += need * maxc.get((h, k), 1)
    fees = sum(piastres(sp["delivery_fee_egp"]) for sp in P.suppliers.values())
    U += fees * P.T * max(1, len(P.hotels))
    gd = Decimal(1) - gap
    return int(-((-Decimal(U)) // gd)) + 1


class Spec:
    def __init__(self, hotels=None, coupling=True, cost_adj=None, fixed_tier=None, cap_left=None,
                 offer_left=None, elastic=None, tie_break=False, drop_mode="zone", y_cost=None, shortage=None):
        self.hotels = hotels              # subset of hotels (zone subproblem) or None
        self.coupling = coupling          # include network coupling rows
        self.cost_adj = cost_adj or {}    # callable-free dict: ("ob",o,b)/("st",s,t)/("ot",o,t) -> float
        self.fixed_tier = fixed_tier      # offer -> tier min_qty allowed (primal heuristic)
        self.cap_left = cap_left          # (s,t) -> remaining capacity (sequential primal)
        self.offer_left = offer_left      # (o,t) -> remaining offer qty
        self.elastic = elastic or set()   # relaxation classes with slack variables
        self.tie_break = tie_break
        self.drop_mode = drop_mode        # "zone": consolidated Y vars; "hotel": fee/multiplier on y (decomposition)
        self.shortage = shortage          # None, or {"gap": mip_rel_gap str[, "penalty_override": int (test control)]}
        self.y_cost = y_cost if y_cost is not None else {}       # (s, zone, t) -> cost of y in hotel mode (default: full fee)


def build(P, spec):
    hotels = sorted(spec.hotels) if spec.hotels is not None else P.hotels_list()
    hset = set(hotels)
    m = Model("plan_v2")
    X = {}         # (opt_index, t) -> var
    by_hk_t = defaultdict(list)
    ub_hkt = {}
    for (h, k), d in P.demand.items():
        inv = P.inventory.get((h, k))
        if inv is not None:  # receipts_t = I_t - I_{t-1} + d_t <= storage_max - par_min + d_t
            for t in range(1, P.T + 1):
                ub_hkt[(h, k, t)] = inv["storage_max"] - min(inv["par_min"], inv["opening_qty"]) + d[t - 1] \
                    if t == 1 else inv["storage_max"] - inv["par_min"] + d[t - 1]
    for i, op in enumerate(P.options):
        if op.hotel not in hset:
            continue
        if spec.fixed_tier is not None and spec.fixed_tier.get(op.offer, 0) != op.tier:
            continue
        o = P.offers[op.offer]
        for t in op.periods:
            ub = min(o["max_qty_per_period"], ub_hkt.get((op.hotel, op.sku, t), 0))
            if spec.offer_left is not None:
                ub = min(ub, max(0, spec.offer_left.get((op.offer, t), 0)))
            if spec.cap_left is not None:
                ub = min(ub, max(0, spec.cap_left.get((op.supplier, t), 0)))
            if ub <= 0:
                continue
            c = op.unit_cost_p + spec.cost_adj.get(("ob", op.offer, op.tier), 0) \
                + spec.cost_adj.get(("st", op.supplier, t), 0) + spec.cost_adj.get(("ot", op.offer, t), 0)
            X[(i, t)] = m.var(("x", i, t), 0, ub, c, True)
            by_hk_t[(op.hotel, op.sku, t)].append((i, t))
    slack = {}
    spen = None
    if spec.shortage is not None:
        spen = spec.shortage.get("penalty_override")
        if spen is None:
            spen = shortage_penalty_p(P, spec.shortage.get("gap", "0"))

    def add_slack(cls, key, cost=0):
        j = m.var(("slack", cls, key), 0, None, cost, False)
        slack[(cls, key)] = j
        return j

    # inventory / par / storage (cumulative)
    for (h, k), d in sorted(P.demand.items()):
        if h not in hset or (h, k) not in P.inventory:
            continue
        inv = P.inventory[(h, k)]
        cum = 0
        for t in range(1, P.T + 1):
            cum += d[t - 1]
            coefs = {X[v]: 1 for tt in range(1, t + 1) for v in by_hk_t.get((h, k, tt), [])}
            lo = inv["par_min"] - inv["opening_qty"] + cum
            hi = inv["storage_max"] - inv["opening_qty"] + cum
            if spen is not None:  # priced shortage: lo-side slack costs spen per unit; hi side stays hard
                m.row(dict(coefs), None, hi, "inventory_hi", {"hotel_id": h, "sku": k, "period": t})
                coefs[add_slack("shortage", (h, k, t), spen)] = 1
                m.row(coefs, lo, None, "inventory", {"hotel_id": h, "sku": k, "period": t})
                continue
            if "quantity" in spec.elastic:
                coefs[add_slack("quantity", (h, k, t))] = 1
            m.row(coefs, lo, hi, "inventory", {"hotel_id": h, "sku": k, "period": t})
    # budgets
    bud = defaultdict(dict)
    for (i, t), j in X.items():
        op = P.options[i]
        bud[(op.hotel, op.category)][j] = op.price_p
    for key in sorted(bud):
        if key in P.budgets:
            coefs = dict(bud[key])
            if "budget" in spec.elastic:
                coefs[add_slack("budget", key)] = -1
            m.row(coefs, None, P.budgets[key], "budget", {"hotel_id": key[0], "category": key[1]})
    # facility (FUNDED route) and cash budgets
    fac = defaultdict(dict)
    cash = defaultdict(dict)
    for (i, t), j in X.items():
        op = P.options[i]
        if op.route == "FUNDED":
            fac[op.hotel][j] = op.funded_use_p
        pp = pay_period(t, op.pay_delay_days, P.period_days)
        if pp <= P.T:
            cash[(op.hotel, pp)][j] = op.price_p
    for h in sorted(fac):
        coefs = dict(fac[h])
        if "finance" in spec.elastic:
            coefs[add_slack("finance", ("facility", h))] = -1
        from ..finance import piastres
        m.row(coefs, None, piastres(P.hotels[h]["facility_limit_egp"]), "facility", {"hotel_id": h})
    for key in sorted(cash):
        if key in P.cash_budgets:
            coefs = dict(cash[key])
            if "finance" in spec.elastic:
                coefs[add_slack("finance", ("cash",) + key)] = -1
            m.row(coefs, None, P.cash_budgets[key], "cash_budget", {"hotel_id": key[0], "period": key[1]})
    # coupling: supplier capacity per period, offer max per period, pooled tiers
    if spec.coupling:
        st = defaultdict(dict)
        ot = defaultdict(dict)
        for (i, t), j in X.items():
            op = P.options[i]
            st[(op.supplier, t)][j] = 1
            ot[(op.offer, t)][j] = 1
        for key in sorted(st):
            coefs = dict(st[key])
            if "supplier_capacity" in spec.elastic:
                coefs[add_slack("supplier_capacity", key)] = -1
            cap = P.suppliers[key[0]]["capacity_per_period"]
            if spec.cap_left is not None:  # zone-level fallback: residual share of network capacity
                cap = min(cap, max(0, spec.cap_left.get(key, 0)))
            m.row(coefs, None, cap, "supplier_capacity",
                  {"supplier_ref": key[0], "period": key[1]})
        for key in sorted(ot):
            if len(ot[key]) > 1:
                coefs = dict(ot[key])
                if "supplier_capacity" in spec.elastic:
                    coefs[add_slack("supplier_capacity", ("offer",) + key)] = -1
                omx = P.offers[key[0]]["max_qty_per_period"]
                if spec.offer_left is not None:
                    omx = min(omx, max(0, spec.offer_left.get(key, 0)))
                m.row(coefs, None, omx, "offer_max",
                      {"offer_id": key[0], "period": key[1]})
        ob = defaultdict(dict)
        for (i, t), j in X.items():
            op = P.options[i]
            ob[(op.offer, op.tier)][j] = 1
        for o in sorted({k[0] for k in ob} if spec.fixed_tier is None else ()):  # fixed tiers: pooled check is network-wide
            tl = [tm for (tm, _c, _k) in P.tiers[o]]
            if len(tl) <= 1:
                continue
            zs = {}
            for b in tl:
                if (o, b) not in ob:
                    continue
                bigm = sum(m.ub[j] for j in ob[(o, b)])
                z = m.var(("z", o, b), 0, 1, 0, True)
                zs[b] = z
                coefs = dict(ob[(o, b)])
                if b > 0:
                    m.row({**coefs, z: -b}, 0, None, "tier_min", {"offer_id": o, "tier": b})
                for j in sorted(coefs):  # disaggregated (tight) link x_j <= ub_j * z
                    m.row({j: 1, z: -m.ub[j]}, None, 0, "tier_link", {"offer_id": o, "tier": b})
            m.row({z: 1 for z in zs.values()}, None, 1, "tier_one", {"offer_id": o})
    if not spec.coupling and (spec.cap_left is not None or spec.offer_left is not None):
        # residual network capacity in a single-hotel re-plan: the per-variable bounds above
        # are not enough (several offers/tiers/routes of one supplier share the residual), so
        # aggregate rows are required. Found by the independent certifier at 100 hotels.
        st = defaultdict(dict)
        ot = defaultdict(dict)
        for (i, t), j in X.items():
            op = P.options[i]
            st[(op.supplier, t)][j] = 1
            ot[(op.offer, t)][j] = 1
        if spec.cap_left is not None:
            for key in sorted(st):
                if len(st[key]) > 1:
                    m.row(dict(st[key]), None, max(0, spec.cap_left.get(key, 0)), "supplier_capacity_residual",
                          {"supplier_ref": key[0], "period": key[1]})
        if spec.offer_left is not None:
            for key in sorted(ot):
                if len(ot[key]) > 1:
                    m.row(dict(ot[key]), None, max(0, spec.offer_left.get(key, 0)), "offer_max_residual",
                          {"offer_id": key[0], "period": key[1]})
    # MOQ / split binaries
    w = {}
    hot_o_t = defaultdict(list)
    for (i, t), j in X.items():
        op = P.options[i]
        hot_o_t[(op.hotel, op.offer, t)].append(j)
    maxsplit = P.policy.get("max_suppliers_per_line")
    offers_per_hkt = defaultdict(set)
    for (h, o, t) in hot_o_t:
        offers_per_hkt[(h, P.offers[o]["sku"], t)].add(o)
    for key in sorted(hot_o_t):
        h, o, t = key
        need_split = maxsplit is not None and len(offers_per_hkt[(h, P.offers[o]["sku"], t)]) > maxsplit
        moq = P.offers[o]["min_qty"]
        if moq <= 1 and not need_split:
            continue
        js = hot_o_t[key]
        bigm = sum(m.ub[j] for j in js)
        if moq > bigm:  # can never meet MOQ: forbid
            for j in js:
                m.ub[j] = 0
            continue
        wj = m.var(("w", h, o, t), 0, 1, 0, True)
        w[key] = wj
        if moq > 1:
            m.row({**{j: 1 for j in js}, wj: -moq}, 0, None, "moq", {"hotel_id": h, "offer_id": o, "period": t})
        for j in js:
            m.row({j: 1, wj: -m.ub[j]}, None, 0, "moq_link", {"hotel_id": h, "offer_id": o, "period": t})
    if maxsplit is not None:
        for (h, k, t), os_ in sorted(offers_per_hkt.items()):
            ws = [w[(h, o, t)] for o in sorted(os_) if (h, o, t) in w]
            if len(ws) > maxsplit:
                m.row({x: 1 for x in ws}, None, maxsplit, "split", {"hotel_id": h, "sku": k, "period": t})
    # MOV per (hotel, supplier, period) and consolidated zone drops
    hst = defaultdict(dict)
    for (i, t), j in X.items():
        op = P.options[i]
        hst[(op.hotel, op.supplier, t)][j] = op.price_p
    Y = {}
    for key in sorted(hst):
        h, s, t = key
        sup = P.suppliers[s]
        from ..finance import piastres
        mov, fee = piastres(sup["min_order_value_egp"]), piastres(sup["delivery_fee_egp"])
        if mov == 0 and fee == 0:
            continue
        js = hst[key]
        bigm = sum(m.ub[j] for j in js)
        z = P.hotels[h]["zone"]
        ycost = spec.y_cost.get((s, z, t), fee) if spec.drop_mode == "hotel" else 0
        y = m.var(("y", h, s, t), 0, 1, ycost, True)
        for j in sorted(js):
            m.row({j: 1, y: -m.ub[j]}, None, 0, "drop_link", {"hotel_id": h, "supplier_ref": s, "period": t})
        if mov > 0:
            m.row({**js, y: -mov}, 0, None, "mov", {"hotel_id": h, "supplier_ref": s, "period": t})
        if fee > 0 and spec.drop_mode == "zone":
            if (s, z, t) not in Y:
                Y[(s, z, t)] = m.var(("Y", s, z, t), 0, 1, fee, False)
            m.row({y: 1, Y[(s, z, t)]: -1}, None, 0, "zone_drop", {"supplier_ref": s, "zone": z, "period": t})
    return m, X, slack, Y


def objective_of(P, m, xi):
    return sum(m.cost[j] * xi[j] for j in range(m.n))


def extract(P, m, X, Y, xi):
    alloc = []
    for (i, t), j in sorted(X.items(), key=lambda kv: kv[1]):
        q = xi[j]
        if q <= 0:
            continue
        op = P.options[i]
        alloc.append({"hotel_id": op.hotel, "offer_id": op.offer, "supplier_ref": op.supplier, "sku": op.sku,
                      "category": op.category, "period": t, "tier_min_qty": op.tier, "route": op.route, "qty": q,
                      "hotel_unit_price_p": op.price_p, "supplier_unit_receipt_p": op.supplier_cash_p,
                      "pay_delay_days": op.pay_delay_days,
                      "pay_period": pay_period(t, op.pay_delay_days, P.period_days),
                      "conditional_on_eta_clearance": op.route == "FUNDED"})
    alloc.sort(key=lambda a: (a["hotel_id"], a["sku"], a["period"], a["offer_id"], a["tier_min_qty"], a["route"]))
    drops = sorted([{"supplier_ref": s, "zone": z, "period": t} for (s, z, t), j in Y.items() if xi[j] > 0],
                   key=lambda d: (d["supplier_ref"], d["zone"], d["period"]))
    return alloc, drops


def solve(P, profile, spec=None, time_limit=None, mip_start=None):
    spec = spec or Spec()
    m, X, slack, Y = build(P, spec)
    r = m.solve(profile["solver_options"], time_limit=time_limit, mip_start=mip_start)
    return m, X, slack, Y, r


def warm_start_vector(P, m, X):
    """Learned warm start: previous decision quantities, as a MIP start (path only;
    it is part of the hashed bundle, so replay is identical)."""
    if not P.warm:
        return None
    v = [0.0] * m.n
    for (i, t), j in X.items():
        op = P.options[i]
        if op.tier == 0 and op.route in ("TERMS", "CASH"):
            v[j] = float(min(P.warm.get((op.hotel, op.offer, t), 0), m.ub[j]))
    return v


def solve_decision(P, profile, time_limit=None, use_warm=True):
    """Decision mode: OPTIMAL only, then a stage-2 lexicographic tie-break that
    keeps the cost and picks the canonical-rank-minimal plan; exact post-check."""
    spec = Spec(shortage={"gap": profile["solver_options"].get("mip_rel_gap", "0")}
                if P.policy.get("shortage_penalty_enabled", False) else None)
    m, X, slack, Y = build(P, spec)
    ms = warm_start_vector(P, m, X) if use_warm else None
    r = m.solve(profile["solver_options"], time_limit=time_limit, mip_start=ms)
    out = {"stage1": r, "model": m, "X": X, "Y": Y}
    if r.status != "OPTIMAL":
        return out
    xi = r.ints()
    opt = objective_of(P, m, xi)
    tie = "stage1_only"
    # stage 2 runs by a size rule, never a wall-clock rule, so whether it runs is deterministic
    if P.policy.get("tie_break") == "stage2_canonical_rank" and m.n <= P.policy.get("stage2_max_vars", 1500):
        m2 = Model("plan_v2_stage2")
        m2.lb, m2.ub, m2.integer, m2.vnames, m2.vindex = list(m.lb), list(m.ub), list(m.integer), list(m.vnames), dict(m.vindex)
        m2.rows = list(m.rows) + [({j: c for j, c in enumerate(m.cost) if c != 0}, None, opt, "stage1_objective", {})]
        xs = sorted(X.values())
        m2.cost = [0] * m.n
        for rank, j in enumerate(xs, 1):
            m2.cost[j] = rank
        r2 = m2.solve(profile["solver_options"], mip_start=[float(v) for v in xi])
        if r2.status == "OPTIMAL":
            x2 = r2.ints()
            if objective_of(P, m, x2) == opt and not exact_check(m, x2):
                xi, tie = x2, "stage2_rank"
        out["stage2"] = r2
    out["xi"], out["objective_p"], out["tie_break"] = xi, opt, tie
    out["violations"] = exact_check(m, xi)
    out["shortage"] = sorted(((k[1], int(round(xi[j]))) for k, j in slack.items() if k[0] == "shortage" and round(xi[j]) > 0),
                             key=lambda e: e[0])
    out["shortage_penalty_p"] = spec.shortage and shortage_penalty_p(P, spec.shortage["gap"])
    return out


def elastic_diagnostics(P, profile, order=None, time_limit=None):
    """Lexicographic elastic relaxation. order = relaxation order (first relaxed
    first). We minimise slack of the LAST class first (protect it most), fix it,
    then the next, so the earliest class absorbs whatever remains."""
    order = order or P.policy["relaxation_order"]
    classes = set(order)
    spec = Spec(elastic=classes)
    m, X, slack, Y = build(P, spec)
    for j in range(m.n):
        m.cost[j] = 0
    fixed = {}
    stages = []
    for cls in reversed(order):
        js = [j for (c, _k), j in slack.items() if c == cls]
        if not js:
            stages.append({"class": cls, "required_relaxation": 0})
            continue
        for j in range(m.n):
            m.cost[j] = 1 if j in set(js) else 0
        r = m.solve(profile["solver_options"], time_limit=time_limit)
        if r.status != "OPTIMAL":
            return {"status": r.status, "stages": stages}
        val = int(round(r.obj))
        stages.append({"class": cls, "required_relaxation": val})
        m.row({j: 1 for j in js}, None, val, "elastic_fix", {"class": cls})
        fixed[cls] = r
    last = r
    detail = []
    for (cls, key), j in sorted(slack.items(), key=lambda kv: kv[1]):
        v = last.x[j]
        if v > 1e-6:
            detail.append({"class": cls, "key": [str(x) for x in (key if isinstance(key, tuple) else (key,))],
                           "required_relaxation": int(round(v)),
                           "units": "piastres" if cls in ("budget", "finance") else "units"})
    return {"status": "OPTIMAL", "relaxation_order": order, "stages": stages, "violations": detail}
