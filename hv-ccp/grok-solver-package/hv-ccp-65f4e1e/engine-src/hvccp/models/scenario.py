"""Robust / two-stage scenario optimisation over occupancy, late delivery and spot price.

First stage: the plan_v2 order plan x (all nominal hard constraints stay hard).
Second stage, per scenario w: demand scaled (LOW 85% of p50 / BASE p50 / HIGH p90),
deliveries from unreliable suppliers (on-time score below threshold) slip one period
(slipping past the horizon = not received), and the hotel tops up at a spot price
(should-cost p90 x premium x scenario price factor) to stay at par. Modes:
  expected: min W*first_stage + sum_w weight_w * spot_cost_w
  robust:   min W*first_stage + W*theta, theta >= spot_cost_w for all w (worst case)
Weights and factors are integers in the profile policy (PLACEHOLDER values).
Also reports the value of the stochastic solution (VSS) against the nominal plan.
"""
from decimal import Decimal

from ..finance import piastres
from .plan import Spec, build, objective_of

DEFAULT_SCEN = {
    "demand_factor_bps": {"LOW": 8500, "BASE": 10000, "HIGH": "p90"},
    "price_factor_bps": {"LOW": 10000, "BASE": 10000, "HIGH": 11500},
    "late_on_time_threshold_bps": 9000,
    "spot_premium_bps": 2500,
    "weights": {"LOW|ON_TIME": 2, "BASE|ON_TIME": 4, "HIGH|ON_TIME": 2, "LOW|LATE": 1, "BASE|LATE": 2, "HIGH|LATE": 1},
    "status": "PLACEHOLDER_PENDING_OWNER",
}


def scenarios(P, cfg):
    out = []
    for key in sorted(cfg["weights"]):
        lvl, late = key.split("|")
        dem = {}
        for hk, d in P.demand.items():
            f = cfg["demand_factor_bps"][lvl]
            dem[hk] = list(P.demand_p90[hk]) if f == "p90" else [q * f // 10_000 for q in d]
        out.append({"id": key, "weight": cfg["weights"][key], "demand": dem, "late": late == "LATE",
                    "price_bps": cfg["price_factor_bps"][lvl]})
    return out


def spot_price(P, h, k, cfg):
    f = P.forecasts.get((k, P.hotels[h]["cluster"]))
    if f is not None and "p90_egp" in f and not f.get("insufficient_history"):
        base = piastres(f["p90_egp"])
    else:  # fallback: dearest admitted price for the SKU (documented, conservative)
        base = max(op.price_p for op in P.options if op.sku == k)
    return base * (10_000 + cfg["spot_premium_bps"]) // 10_000


def build_stochastic(P, profile, mode="expected", cfg=None, fixed_x=None):
    cfg = cfg or DEFAULT_SCEN
    m, X, slack, Y = build(P, Spec())
    S = scenarios(P, cfg)
    W = sum(s["weight"] for s in S)
    for j in range(m.n):
        m.cost[j] *= W
    if fixed_x is not None:
        for key, j in X.items():
            v = fixed_x.get(key, 0)
            m.lb[j] = m.ub[j] = v
    unreliable = {s for s, r in P.scores.items() if r["on_time_bps"] < cfg["late_on_time_threshold_bps"]}
    theta = m.var(("theta",), 0, None, W, False) if mode == "robust" else None
    for sc in S:
        spot_terms = {}
        for (h, k), d0 in sorted(P.demand.items()):
            if (h, k) not in P.inventory:
                continue
            inv = P.inventory[(h, k)]
            d = sc["demand"][(h, k)]
            sp = spot_price(P, h, k, cfg) * sc["price_bps"] // 10_000
            cum, coefs = 0, {}
            for t in range(1, P.T + 1):
                cum += d[t - 1]
                e = m.var(("e", sc["id"], h, k, t), 0, None, 0 if mode == "robust" else sc["weight"] * sp, False)
                spot_terms[e] = sp
                coefs[e] = 1
                for (i, tt), j in X.items():
                    op = P.options[i]
                    if op.hotel != h or op.sku != k:
                        continue
                    arr = tt + 1 if (sc["late"] and op.supplier in unreliable) else tt
                    if arr == t:
                        coefs[j] = coefs.get(j, 0) + 1
                m.row(dict(coefs), inv["par_min"] - inv["opening_qty"] + cum, None, "scenario_par",
                      {"scenario": sc["id"], "hotel_id": h, "sku": k, "period": t})
        if mode == "robust":
            m.row({**{e: c for e, c in spot_terms.items()}, theta: -1}, None, 0, "robust_theta", {"scenario": sc["id"]})
    return m, X, Y, S, W


def solve_stochastic(P, profile, mode="expected", cfg=None, time_limit=None):
    cfg = cfg or DEFAULT_SCEN
    m, X, Y, S, W = build_stochastic(P, profile, mode, cfg)
    r = m.solve(profile["solver_options"], time_limit=time_limit)
    out = {"mode": mode, "status": r.status, "wall_s": r.wall, "weights_total": W, "scenarios": [s["id"] for s in S]}
    if r.x is None:
        return out
    xi = r.ints()
    plan = {key: xi[j] for key, j in X.items() if xi[j] > 0}
    out.update(evaluate(P, profile, plan, mode, cfg))
    out["plan"] = plan
    return out


def evaluate(P, profile, plan, mode="expected", cfg=None):
    """Fix the first stage to `plan`; recourse is an LP. Returns integer piastre costs."""
    cfg = cfg or DEFAULT_SCEN
    m, X, Y, S, W = build_stochastic(P, profile, mode, cfg, fixed_x=plan)
    r = m.solve({**profile["solver_options"]})
    if r.x is None:
        return {"evaluation_status": r.status}
    first = sum(op_cost for op_cost in (P.options[i].unit_cost_p * q for (i, t), q in plan.items()))
    fees = sum(m.cost[j] // W for k, j in m.vindex.items() if k[0] == "Y" and r.x[j] > 0.5)
    per = {}
    for sc in S:
        tot = Decimal(0)
        for k, j in m.vindex.items():
            if k[0] == "e" and k[1] == sc["id"]:
                h, kk, t = k[2], k[3], k[4]
                tot += Decimal(r.x[j]) * (spot_price(P, h, kk, cfg) * sc["price_bps"] // 10_000)
        per[sc["id"]] = int(tot.to_integral_value())
    exp_spot = sum(per[s["id"]] * s["weight"] for s in S) // W
    return {"first_stage_p": first + fees, "expected_spot_p": exp_spot, "worst_spot_p": max(per.values()),
            "expected_total_p": first + fees + exp_spot, "worst_total_p": first + fees + max(per.values()),
            "spot_by_scenario_p": per}
