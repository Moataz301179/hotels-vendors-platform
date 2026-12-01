"""Network-scale cross-hotel optimisation by Lagrangian decomposition.

Coupling constraints of the monolithic plan_v2 MILP are dualised:
  pooled volume tiers   minQ_b*z_ob <= X_ob (alpha) and X_ob <= M_ob*z_ob (beta)
  supplier capacity     X_st <= cap_s (mu);  offer max  X_ot <= maxq_o (nu)
  consolidated drops    y_hst <= Y_szt (pi)
so the Lagrangian splits into one MILP per hotel plus closed-form tier (z) and
drop (Y) subproblems. Each hotel subproblem is solved single-threaded to a
deterministic relative gap; its proven dual bound (not its incumbent) enters the
Lagrangian bound, so LB is a valid lower bound on the monolithic optimum.
Multipliers follow a projected subgradient with a fixed iteration count (no
wall-clock dependence -> deterministic). Hotel subproblems run in a process
pool; results are assembled in canonical order, so parallelism does not change
the answer.

Primal recovery (upper bound): tiers are fixed to what the Lagrangian iterate
pools; capacity is shared across zones in proportion to Lagrangian usage; within
a zone hotels are solved in canonical order and a supplier already dropping to
the zone in a period costs the next hotel nothing (greedy consolidation). Tiers
not actually earned are downgraded and the pass is re-solved.
"""
import math
import multiprocessing as mp
import time
from collections import defaultdict

from ..finance import piastres
from .plan import Spec, build

_G = {}


class _YC(dict):
    """y cost in the relaxed subproblem: the multiplier pi (0 if none), never the fee."""
    def get(self, k, default=None):
        return dict.get(self, k, 0.0)


def _hotel_solve(args):
    h, cost_adj, y_cost, opts, fixed_tier, cap_left, offer_left = args
    P = _G["P"]
    spec = Spec(hotels=[h], coupling=False, cost_adj=cost_adj, drop_mode="hotel", y_cost=y_cost,
                fixed_tier=fixed_tier, cap_left=cap_left, offer_left=offer_left)
    m, X, slack, Y = build(P, spec)
    if m.n == 0:
        return h, "OPTIMAL", 0.0, 0.0, {}, {}, {}, 0.0
    r = m.solve(opts)
    if r.x is None or r.status != "OPTIMAL":
        return h, r.status, None, r.bound, {}, {}, {}, r.wall
    xi = r.ints()
    xs = {(i, t): xi[j] for (i, t), j in X.items() if xi[j] > 0}
    ys = {}
    for key, j in m.vindex.items():
        if key[0] == "y" and xi[j] > 0:
            ys[key[1:]] = 1
    ubs = {}
    for (i, t), j in X.items():
        op = P.options[i]
        ubs[(op.offer, op.tier)] = ubs.get((op.offer, op.tier), 0) + m.ub[j]
    return h, r.status, r.obj, r.bound, xs, ys, ubs, r.wall


def _map(pool, fn, items):
    return list(pool.map(fn, items, chunksize=1)) if pool else [fn(a) for a in items]


def aggregate_zone_records(P):
    """Master problem data: each zone becomes one pseudo-hotel. Every hotel-level
    constraint is replaced by its zone sum or a weaker version (approval/brand =
    union, MOQ/MOV/split dropped, cost of capital = zone max so PV cost is a lower
    bound), so the master is a RELAXATION: its proven bound is a valid lower bound
    on the network optimum, and its pooled tier choice and zone capacity use guide
    the per-hotel subproblems."""
    from decimal import Decimal
    from ..canonical import dec_str
    adm = P.admitted
    zone = {h: r["zone"] for h, r in P.hotels.items()}
    zh = defaultdict(list)
    for h in sorted(zone):
        zh[zone[h]].append(h)
    out = []
    TS = "2026-11-20T09:00:00Z"
    for r in adm:
        if r["record_type"] in ("horizon", "sku", "funder", "supplier_score", "price_forecast"):
            out.append(r)
        elif r["record_type"] == "offer":
            out.append({**r, "min_qty": 1})
        elif r["record_type"] == "offer_tier":
            out.append(r)
        elif r["record_type"] == "supplier":
            out.append({**r, "min_order_value_egp": "0"})
    for z, hs in sorted(zh.items()):
        H = [P.hotels[h] for h in hs]
        act = [x for x in H if x["facility_status"] == "ACTIVE"]
        out.append({"record_type": "hotel", "hotel_id": z, "zone": z, "cluster": H[0]["cluster"], "hotel_tier": H[0]["hotel_tier"],
                    "cost_of_capital_bps": max(x["cost_of_capital_bps"] for x in H),
                    "facility_status": "ACTIVE" if act else "NONE",
                    "facility_limit_egp": dec_str(sum(Decimal(x["facility_limit_egp"]) for x in act)) if act else "0",
                    "observed_at": TS})
    agg = defaultdict(int)
    agg_inv = defaultdict(lambda: [0, 0, 0])
    agg_bud, agg_cash = defaultdict(Decimal), defaultdict(Decimal)
    appr, brand_free, brands = set(), set(), defaultdict(set)
    rules = defaultdict(set)
    for r in adm:
        if r["record_type"] == "brand_rule":
            rules[(r["hotel_id"], r["sku"])].add(r["brand"])
    for r in adm:
        rt = r["record_type"]
        if rt == "demand":
            agg[(zone[r["hotel_id"]], r["sku"], r["period"])] += r["qty"]
        elif rt == "inventory":
            v = agg_inv[(zone[r["hotel_id"]], r["sku"])]
            v[0] += r["opening_qty"]; v[1] += r["par_min"]; v[2] += r["storage_max"]
        elif rt == "budget":
            agg_bud[(zone[r["hotel_id"]], r["category"])] += Decimal(r["cap_egp"])
        elif rt == "cash_budget":
            agg_cash[(zone[r["hotel_id"]], r["period"])] += Decimal(r["cap_egp"])
        elif rt == "approval" and r["status"] == "APPROVED":
            appr.add((zone[r["hotel_id"]], r["supplier_ref"]))
    for (h, k) in P.demand:
        if (h, k) in rules:
            brands[(zone[h], k)] |= rules[(h, k)]
        else:
            brand_free.add((zone[h], k))
    for (z, k, t), q in sorted(agg.items()):
        out.append({"record_type": "demand", "hotel_id": z, "sku": k, "period": t, "qty": q, "source": "FORECAST", "observed_at": TS})
    for (z, k), (o_, p_, s_) in sorted(agg_inv.items()):
        out.append({"record_type": "inventory", "hotel_id": z, "sku": k, "opening_qty": o_, "par_min": p_, "storage_max": s_, "observed_at": TS})
    for (z, c), v in sorted(agg_bud.items()):
        out.append({"record_type": "budget", "hotel_id": z, "category": c, "cap_egp": dec_str(v), "observed_at": TS})
    for (z, t), v in sorted(agg_cash.items()):
        out.append({"record_type": "cash_budget", "hotel_id": z, "period": t, "cap_egp": dec_str(v), "observed_at": TS})
    for (z, s) in sorted(appr):
        out.append({"record_type": "approval", "hotel_id": z, "supplier_ref": s, "status": "APPROVED", "observed_at": TS})
    for (z, k), bs in sorted(brands.items()):
        if (z, k) in brand_free:
            continue
        for b in sorted(bs):
            out.append({"record_type": "brand_rule", "hotel_id": z, "sku": k, "brand": b, "observed_at": TS})
    return out


def solve_master(P, profile, gap="0.001", time_limit=None):
    from ..problem import build_problem
    from .plan import Spec as _S, solve as _solve
    recs = aggregate_zone_records(P)
    pol = dict(profile["policy"]); pol["max_suppliers_per_line"] = None
    MP = build_problem(recs, {**profile, "policy": pol})
    m, X, sl, Y, r = _solve(MP, {**profile, "solver_options": {**profile["solver_options"], "mip_rel_gap": gap}},
                            _S(), time_limit=time_limit)
    if r.x is None:
        return None
    xi = r.ints()
    usage = defaultdict(lambda: defaultdict(int))
    pooled = defaultdict(lambda: defaultdict(int))
    for (i, t), j in X.items():
        if xi[j] > 0:
            op = MP.options[i]
            usage[op.hotel][("st", op.supplier, t)] += xi[j]
            usage[op.hotel][("ot", op.offer, t)] += xi[j]
            pooled[op.offer][op.tier] += xi[j]
    tiers = {o: (max(bs, key=lambda b: (bs[b], b)) if bs else 0) for o, bs in pooled.items()}
    return {"status": r.status, "bound_p": math.floor(r.bound) if r.bound is not None else None,
            "objective_p": r.obj, "usage": usage, "tiers": tiers, "wall": r.wall}


def solve_network(P, profile, iterations=8, workers=4, sub_gap="0.001", sweeps=2, global_sweeps=1, master=True, price_directed=False):
    t0 = time.perf_counter()
    _G["P"] = P
    opts = {**profile["solver_options"], "mip_rel_gap": sub_gap}
    hotels = P.hotels_list()
    zone = {h: P.hotels[h]["zone"] for h in hotels}
    fee = {s: piastres(v["delivery_fee_egp"]) for s, v in P.suppliers.items()}
    tiers = {o: [b for (b, _c, _k) in P.tiers[o]] for o in P.tiers}
    alpha, beta, mu, nu, pi = (defaultdict(float) for _ in range(5))
    best_lb, ub_est, theta, stall = -math.inf, None, 1.0, 0
    history, Mob, last, cpu = [], None, None, 0.0
    avg_n, avg_X, avg_uz = 0, defaultdict(int), defaultdict(lambda: defaultdict(int))
    pool = mp.get_context("fork").Pool(workers) if workers > 1 else None
    try:
        for it in range(iterations):
            cost_adj = {}
            for (o, b), v in alpha.items():
                cost_adj[("ob", o, b)] = cost_adj.get(("ob", o, b), 0) - v
            for (o, b), v in beta.items():
                cost_adj[("ob", o, b)] = cost_adj.get(("ob", o, b), 0) + v
            for (s, t), v in mu.items():
                cost_adj[("st", s, t)] = v
            for (o, t), v in nu.items():
                cost_adj[("ot", o, t)] = v
            yc = _YC(pi)
            res = _map(pool, _hotel_solve, [(h, cost_adj, yc, opts, None, None, None) for h in hotels])
            res.sort(key=lambda r: r[0])
            if any(r[2] is None or r[3] is None or not math.isfinite(r[3]) for r in res):
                return {"status": "SUBPROBLEM_FAILED",
                        "detail": [list(r[:2]) for r in res if r[2] is None or r[3] is None or not math.isfinite(r[3])],
                        "wall_s": time.perf_counter() - t0, "cpu_s": cpu}
            cpu += sum(r[7] for r in res)
            if Mob is None:
                Mob = defaultdict(int)
                for r in res:
                    for k, v in r[6].items():
                        Mob[k] += v
            Xob, Xst, Xot, ysum = (defaultdict(int) for _ in range(4))
            for (h, st, obj, bound, xs, ys, ubs, wall) in res:
                for (i, t), q in xs.items():
                    op = P.options[i]
                    Xob[(op.offer, op.tier)] += q
                    Xst[(op.supplier, t)] += q
                    Xot[(op.offer, t)] += q
                for (hh, s, t) in ys:
                    ysum[(s, zone[hh], t)] += 1
            L = sum(r[3] for r in res)
            zsel = {}
            for o in sorted(tiers):
                best, arg = 0.0, None
                for b in tiers[o]:
                    c = alpha[(o, b)] * b - beta[(o, b)] * Mob.get((o, b), 0)
                    if c < best:
                        best, arg = c, b
                L += best
                zsel[o] = arg
            Ysel = {}
            for (s, z, t), v in list(pi.items()):
                c = fee[s] - v
                Ysel[(s, z, t)] = 1 if c < 0 else 0
                L += min(0.0, c)
            L -= sum(v * P.suppliers[s]["capacity_per_period"] for (s, t), v in mu.items())
            L -= sum(v * P.offers[o]["max_qty_per_period"] for (o, t), v in nu.items())
            if L > best_lb + 1e-6:
                best_lb, stall = L, 0
            else:
                stall += 1
                if stall >= 2:
                    theta, stall = theta / 2, 0
            if ub_est is None:
                ub_est = L * 1.02 + 1
            g = {}
            for o in tiers:
                for b in tiers[o]:
                    zb = 1 if zsel[o] == b else 0
                    if b > 0:
                        g[("a", o, b)] = b * zb - Xob[(o, b)]
                    g[("b", o, b)] = Xob[(o, b)] - Mob.get((o, b), 0) * zb
            for s in P.suppliers:
                for t in range(1, P.T + 1):
                    g[("m", s, t)] = Xst[(s, t)] - P.suppliers[s]["capacity_per_period"]
            for o in P.offers:
                for t in range(1, P.T + 1):
                    g[("n", o, t)] = Xot[(o, t)] - P.offers[o]["max_qty_per_period"]
            for k in sorted(set(ysum) | set(pi)):
                g[("p",) + k] = ysum.get(k, 0) - Ysel.get(k, 0)
            norm = sum(v * v for v in g.values()) or 1.0
            step = theta * max(ub_est - L, 1.0) / norm
            tg = {"a": alpha, "b": beta, "m": mu, "n": nu, "p": pi}
            for k in sorted(g, key=str):
                d = tg[k[0]]
                d[k[1:]] = max(0.0, d[k[1:]] + step * g[k])
            history.append({"iter": it, "lagrangian_bound_p": math.floor(L)})
            if it >= iterations // 2:  # ergodic (averaged) iterate for primal recovery
                avg_n += 1
                for k, v in Xob.items():
                    avg_X[k] += v
                for (h, st_, obj_, bound_, xs_, ys_, ubs_, wall_) in res:
                    for (i, t), q in xs_.items():
                        op = P.options[i]
                        avg_uz[zone[h]][("st", op.supplier, t)] += q
                        avg_uz[zone[h]][("ot", op.offer, t)] += q
            last = {"Xob": Xob, "res": res}
        # ---- primal recovery from the averaged iterate
        Xo = defaultdict(int)
        for (o, b), q in avg_X.items():
            Xo[o] += q
        Xo = {o: v // max(avg_n, 1) for o, v in Xo.items()}
        fixed = {o: max([b for b in tiers[o] if b <= Xo.get(o, 0)] or [0]) for o in tiers}
        usage_z = avg_uz
        # candidate tier fixings: (a) what the Lagrangian iterate pools, (b) optimistic: the highest
        # tier reachable by the network's eligible demand for that SKU. Each is repaired by downgrade
        # rounds; the cheapest verified plan wins (deterministic order, ties -> first).
        dem_sku = defaultdict(int)
        for (h, k), d in P.demand.items():
            dem_sku[k] += sum(d)
        cands = []
        if master:
            ms = solve_master(P, profile)
            if ms is not None:
                cpu += ms["wall"]
                if ms["bound_p"] is not None and ms["status"] in ("OPTIMAL",):
                    history.append({"master_bound_p": ms["bound_p"]})
                    best_lb = max(best_lb, ms["bound_p"])
                cands.append(("master", {o: ms["tiers"].get(o, 0) for o in tiers}, ms["usage"]))
        cands += [("base_tier", {o: 0 for o in tiers}), ("lagrangian", fixed),
                 ("optimistic", {o: max([b for b in tiers[o] if b <= dem_sku[P.offers[o]["sku"]]] or [0]) for o in tiers})]
        best = None
        rounds = []
        for cand in cands:
            name, fx = cand[0], dict(cand[1])
            uz = cand[2] if len(cand) > 2 else usage_z
            for rnd in range(4):
                sol, ok, wall = _primal_pass(P, pool, opts, hotels, zone, fee, fx, uz, {} if not price_directed else pi, sweeps)
                cpu += wall
                if not ok:
                    rounds.append({"candidate": name, "round": rnd, "status": "PRIMAL_INFEASIBLE"})
                    sol = None
                    break
                real = defaultdict(int)
                for (h, i, t), q in sol.items():
                    real[P.options[i].offer] += q
                down = {o: max([b for b in tiers[o] if b <= real[o]] or [0]) for o in tiers if fx[o] > real[o]}
                rounds.append({"candidate": name, "round": rnd, "downgraded_tiers": len(down)})
                if not down:
                    break
                fx.update(down)
            else:
                sol = None
            if sol is None:
                continue
            val0 = _true_obj(P, sol, zone, fee)
            sol, nimp, wall = _global_sweep(P, opts, hotels, zone, fee, fx, sol, global_sweeps)
            cpu += wall
            val = _true_obj(P, sol, zone, fee)
            rounds.append({"candidate": name, "objective_before_sweep_p": val0, "objective_p": val, "hotels_improved": nimp})
            if best is None or val < best[0]:
                best = (val, sol, fx, name)
        if best is None:
            return {"status": "NO_PRIMAL", "history": history, "rounds": rounds,
                    "lower_bound_p": math.floor(best_lb), "wall_s": time.perf_counter() - t0, "cpu_s": cpu}
        _v, sol, fixed, chosen = best
        drops = set()
        obj = 0
        for (h, i, t), q in sol.items():
            op = P.options[i]
            obj += op.unit_cost_p * q
            if fee[op.supplier] > 0:
                drops.add((op.supplier, zone[h], t))
        obj += sum(fee[s] for (s, z, t) in drops)
        lb = math.floor(best_lb)
        return {"status": "FEASIBLE", "objective_p": obj, "lower_bound_p": lb,
                "gap": (obj - lb) / max(abs(obj), 1), "solution": sol, "fixed_tiers": fixed,
                "drops": sorted(drops), "history": history, "rounds": rounds, "tier_candidate": chosen,
                "wall_s": time.perf_counter() - t0, "cpu_s": cpu, "iterations": iterations, "workers": workers}
    finally:
        if pool:
            pool.close()
            pool.join()


def _zone_pass(args):
    """Construct (price-directed greedy) then improve (Gauss-Seidel sweeps) one zone's plan."""
    z, hs, opts, fixed, cap_left, offer_left, fee, pi, sweeps = args
    P = _G["P"]
    share_cap, share_off = dict(cap_left), dict(offer_left)
    plans = {}
    wall = 0.0
    sup_t = [(s, t) for s in sorted(P.suppliers) for t in range(1, P.T + 1)]

    def users(exclude):
        u = defaultdict(int)
        for h2, xs in plans.items():
            if h2 == exclude:
                continue
            for (i, t) in {(i, t) for (i, t) in xs}:
                u[(P.options[i].supplier, t)] += 0
            for (s, t) in {(P.options[i].supplier, t) for (i, t) in xs}:
                u[(s, t)] += 1
        return u

    def apply(xs, sign):
        for (i, t), q in xs.items():
            op = P.options[i]
            cap_left[(op.supplier, t)] -= sign * q
            offer_left[(op.offer, t)] -= sign * q

    def true_cost(h, xs, u):
        c = sum(P.options[i].unit_cost_p * q for (i, t), q in xs.items())
        c += sum(fee[s] for (s, t) in {(P.options[i].supplier, t) for (i, t) in xs} if u.get((s, t), 0) == 0)
        return c

    for h in hs:  # construction: suppliers already dropping cost 0, others their Lagrangian fee share
        u = users(None)
        ycost = {(s, z, t): (0 if u.get((s, t), 0) else min(fee[s], pi.get((s, z, t), fee[s]))) for (s, t) in sup_t}
        _h, st, obj, bound, xs, ys, ubs, w = _hotel_solve((h, {}, ycost, opts, fixed, cap_left, offer_left))
        wall += w
        if obj is None:  # greedy construction stuck on shared capacity: coupled zone MILP fallback
            sol, w2 = _zone_mip(P, z, hs, opts, fixed, share_cap, share_off)
            return z, sol, wall + w2
        plans[h] = xs
        apply(xs, 1)
    for _ in range(sweeps):  # improvement: re-plan each hotel against the others' true drops
        changed = False
        for h in hs:
            u = users(h)
            old = plans[h]
            apply(old, -1)
            ycost = {(s, z, t): (0 if u.get((s, t), 0) else fee[s]) for (s, t) in sup_t}
            _h, st, obj, bound, xs, ys, ubs, w = _hotel_solve((h, {}, ycost, opts, fixed, cap_left, offer_left))
            wall += w
            if obj is not None and true_cost(h, xs, u) < true_cost(h, old, u):
                plans[h] = xs
                changed = True
            apply(plans[h], 1)
        if not changed:
            break
    sol = {(h, i, t): q for h, xs in plans.items() for (i, t), q in xs.items()}
    return z, sol, wall


ZONE_MIP_OPTS = {"mip_rel_gap": "0.01", "mip_max_nodes": 20000}  # node-limited => deterministic


def _zone_mip(P, z, hs, opts, fixed, cap_left, offer_left):
    """All hotels of one zone in one MILP, coupled on the zone's capacity share, fixed tiers.
    Node-limited (never time-limited) so the result is reproducible."""
    spec = Spec(hotels=hs, coupling=True, fixed_tier=fixed, cap_left=cap_left, offer_left=offer_left, drop_mode="zone")
    m, X, slack, Y = build(P, spec)
    r = m.solve({**opts, **ZONE_MIP_OPTS})
    if r.x is None:
        return None, r.wall
    xi = r.ints()
    return {(P.options[i].hotel, i, t): xi[j] for (i, t), j in X.items() if xi[j] > 0}, r.wall


def _primal_pass(P, pool, opts, hotels, zone, fee, fixed, usage_z, pi=None, sweeps=2):
    pi = dict(pi or {})
    zones = sorted({zone[h] for h in hotels})
    caps = {(s, t): P.suppliers[s]["capacity_per_period"] for s in P.suppliers for t in range(1, P.T + 1)}
    omax = {(o, t): P.offers[o]["max_qty_per_period"] for o in P.offers for t in range(1, P.T + 1)}
    shares = {z: ({}, {}) for z in zones}
    for kind, total in (("st", caps), ("ot", omax)):
        for key, cap in sorted(total.items()):
            use = {z: usage_z[z].get((kind,) + key, 0) for z in zones}
            tot = sum(use.values())
            spare = max(cap - tot, 0)
            alloc = {z: (use[z] if tot <= cap else (use[z] * cap) // max(tot, 1)) + spare // len(zones) for z in zones}
            rem = cap - sum(alloc.values())
            for z in zones:
                if rem <= 0:
                    break
                alloc[z] += 1
                rem -= 1
            for z in zones:
                shares[z][0 if kind == "st" else 1][key] = alloc[z]
    args = [(z, [h for h in hotels if zone[h] == z], opts, fixed, dict(shares[z][0]), dict(shares[z][1]), fee, pi, sweeps)
            for z in zones]
    out = _map(pool, _zone_pass, args)
    out.sort(key=lambda r: r[0])
    sol, wall, failed = {}, 0.0, []
    used_st, used_ot = defaultdict(int), defaultdict(int)

    def take(s):
        sol.update(s)
        for (h, i, t), q in s.items():
            used_st[(P.options[i].supplier, t)] += q
            used_ot[(P.options[i].offer, t)] += q
    for z, s, w in out:
        wall += w
        if s is None:
            failed.append(z)
        else:
            take(s)
    for z in failed:  # fallback: failed zones re-run sequentially on all leftover capacity
        cl = {k: caps[k] - used_st[k] for k in caps}
        ol = {k: omax[k] - used_ot[k] for k in omax}
        _z, s, w = _zone_pass((z, [h for h in hotels if zone[h] == z], opts, fixed, cl, ol, fee, pi, sweeps))
        wall += w
        if s is None:
            # last resort: one network-wide coupled MILP (fixed tiers, node-limited, deterministic)
            full, w = _zone_mip(P, "ALL", hotels, opts, fixed, caps, omax)
            wall += w
            if full is None:  # free tiers too: the monolithic model itself, node-limited
                full, w = _zone_mip(P, "ALL", hotels, opts, None, caps, omax)
                wall += w
            return (full, True, wall) if full is not None else (None, False, wall)
        take(s)
    return sol, True, wall


def _true_obj(P, sol, zone, fee):
    drops = set()
    obj = 0
    for (h, i, t), q in sol.items():
        op = P.options[i]
        obj += op.unit_cost_p * q
        if fee[op.supplier] > 0:
            drops.add((op.supplier, zone[h], t))
    return obj + sum(fee[s] for (s, z, t) in drops)


def _global_sweep(P, opts, hotels, zone, fee, fixed, sol, sweeps):
    """Network-wide Gauss-Seidel improvement with the FULL residual capacity: remove one
    hotel's plan, re-solve it against everyone else's drops and capacity use, keep it only
    if the exact network objective drops. Monotone, deterministic (canonical hotel order).
    Note: re-plans keep tier choices fixed, and a re-plan may lower an offer's pooled quantity
    below its tier minimum, so tiers are re-verified after each accepted move."""
    plans = defaultdict(dict)
    for (h, i, t), q in sol.items():
        plans[h][(i, t)] = q
    cap = {(s, t): P.suppliers[s]["capacity_per_period"] for s in P.suppliers for t in range(1, P.T + 1)}
    omax = {(o, t): P.offers[o]["max_qty_per_period"] for o in P.offers for t in range(1, P.T + 1)}
    used_st, used_ot, pooled = defaultdict(int), defaultdict(int), defaultdict(int)
    drops_n = defaultdict(int)
    for h, xs in plans.items():
        for (i, t), q in xs.items():
            op = P.options[i]
            used_st[(op.supplier, t)] += q
            used_ot[(op.offer, t)] += q
            pooled[op.offer] += q
        for (s, t) in {(P.options[i].supplier, t) for (i, t) in xs}:
            drops_n[(s, zone[h], t)] += 1
    improved, wall = 0, 0.0

    def hotel_cost(h, xs, others):
        c = sum(P.options[i].unit_cost_p * q for (i, t), q in xs.items())
        return c + sum(fee[s] for (s, t) in {(P.options[i].supplier, t) for (i, t) in xs}
                       if others.get((s, zone[h], t), 0) == 0)

    for _ in range(sweeps):
        for h in hotels:
            old = plans.get(h, {})
            others = dict(drops_n)
            for (s, t) in {(P.options[i].supplier, t) for (i, t) in old}:
                others[(s, zone[h], t)] -= 1
            cl = {k: cap[k] - used_st[k] for k in cap}
            ol = {k: omax[k] - used_ot[k] for k in omax}
            for (i, t), q in old.items():
                cl[(P.options[i].supplier, t)] += q
                ol[(P.options[i].offer, t)] += q
            ycost = {(s, zone[h], t): (0 if others.get((s, zone[h], t), 0) > 0 else fee[s])
                     for s in P.suppliers for t in range(1, P.T + 1)}
            _h, st, obj, bound, xs, ys, ubs, w = _hotel_solve((h, {}, ycost, opts, fixed, cl, ol))
            wall += w
            if obj is None or hotel_cost(h, xs, others) >= hotel_cost(h, old, others):
                continue
            newpool = dict(pooled)
            for (i, t), q in old.items():
                newpool[P.options[i].offer] -= q
            for (i, t), q in xs.items():
                newpool[P.options[i].offer] = newpool.get(P.options[i].offer, 0) + q
            if any(newpool.get(o, 0) < fixed.get(o, 0) and newpool.get(o, 0) > 0 for o in fixed) or \
               any(pooled.get(o, 0) > 0 and newpool.get(o, 0) < fixed.get(o, 0) for o in fixed):
                continue  # would lose an earned tier: reject (keeps every tier minimum satisfied)
            for (i, t), q in old.items():
                op = P.options[i]
                used_st[(op.supplier, t)] -= q
                used_ot[(op.offer, t)] -= q
            for (i, t), q in xs.items():
                op = P.options[i]
                used_st[(op.supplier, t)] += q
                used_ot[(op.offer, t)] += q
            pooled = newpool
            for (s, t) in {(P.options[i].supplier, t) for (i, t) in old}:
                drops_n[(s, zone[h], t)] -= 1
            for (s, t) in {(P.options[i].supplier, t) for (i, t) in xs}:
                drops_n[(s, zone[h], t)] += 1
            plans[h] = xs
            improved += 1
    out = {(h, i, t): q for h, xs in plans.items() for (i, t), q in xs.items()}
    return out, improved, wall
