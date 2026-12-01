"""Deterministic HiGHS wrapper + the HV quote-award model (first profile).

Determinism controls: pinned highspy version (refuse otherwise), threads=1,
parallel=off, fixed random_seed, mip_rel_gap=0, integer money (piastres),
model built from canonically sorted admitted records, lexicographic
tie-break stage, exact integer post-check of every hard cap.
"""
from decimal import Decimal

import highspy

from ..canonical import dec_str

H = highspy.HighsModelStatus
STATUS_MAP = {
    H.kOptimal: "OPTIMAL",
    H.kInfeasible: "INFEASIBLE",
    H.kUnboundedOrInfeasible: "INFEASIBLE_OR_UNBOUNDED",
    H.kUnbounded: "UNBOUNDED",
    H.kModelEmpty: "MODEL_EMPTY",
    H.kTimeLimit: "LIMIT_REACHED", H.kIterationLimit: "LIMIT_REACHED",
    H.kSolutionLimit: "LIMIT_REACHED", H.kInterrupt: "LIMIT_REACHED",
    H.kMemoryLimit: "LIMIT_REACHED", H.kHighsInterrupt: "LIMIT_REACHED",
    H.kObjectiveBound: "LIMIT_REACHED", H.kObjectiveTarget: "LIMIT_REACHED",
    H.kNotset: "SOLVER_ERROR", H.kLoadError: "SOLVER_ERROR", H.kModelError: "SOLVER_ERROR",
    H.kPresolveError: "SOLVER_ERROR", H.kSolveError: "SOLVER_ERROR",
    H.kPostsolveError: "SOLVER_ERROR", H.kUnknown: "UNKNOWN",
}
assert set(STATUS_MAP) == set(H.__members__.values()), "unmapped HighsModelStatus member"


FLOAT_OPTIONS = {"mip_rel_gap", "time_limit", "primal_feasibility_tolerance",
                 "dual_feasibility_tolerance", "mip_feasibility_tolerance"}


class SolverPinError(RuntimeError):
    pass


def highs_version():
    h = highspy.Highs()
    return f"{h.versionMajor()}.{h.versionMinor()}.{h.versionPatch()}"


def _new_highs(opts):
    h = highspy.Highs()
    h.setOptionValue("output_flag", False)
    for k in sorted(opts):
        v = float(opts[k]) if k in FLOAT_OPTIONS else opts[k]  # floats travel as decimal strings
        st = h.setOptionValue(k, v)
        if st != highspy.HighsStatus.kOk:
            raise SolverPinError(f"option {k}={opts[k]!r} rejected: {st}")
    return h


def _money(s, scale):
    q = Decimal(s) * (10 ** scale)
    assert q == q.to_integral_value(), s
    return int(q)


def _solve_mip(opts, nvars, lb, ub, cost, rows, integer=True):
    """rows: list of (coef_dict{var:int}, lo, hi). Returns (status, values)."""
    h = _new_highs(opts)
    inf = highspy.kHighsInf
    for j in range(nvars):
        h.addVar(lb[j], ub[j] if ub[j] is not None else inf)
        h.changeColCost(j, cost[j])
        if integer[j] if isinstance(integer, list) else integer:
            h.changeColIntegrality(j, highspy.HighsVarType.kInteger)
    for coefs, lo, hi in rows:
        idx = sorted(coefs)
        h.addRow(-inf if lo is None else lo, inf if hi is None else hi, len(idx), idx, [coefs[i] for i in idx])
    h.run()
    ms = h.getModelStatus()
    vals = list(h.getSolution().col_value) if ms == H.kOptimal else None
    return STATUS_MAP[ms], ms, vals


def solve_quote_award(admitted, profile):
    pin = profile["pinned_solver"]
    ver = highs_version()
    if ver != pin["version"]:
        raise SolverPinError(f"highs {ver} != pinned {pin['version']}")
    opts = profile["solver_options"]
    scale = profile["money_scale"]
    by = lambda t: sorted((r for r in admitted if r["record_type"] == t), key=lambda r: tuple(r[k] for k in profile["record_types"][t]["key"]))
    demands, quotes, budgets, caps = by("demand"), by("quote"), by("budget"), by("supplier_capacity")
    dmap = {d["line_id"]: d for d in demands}
    bmap = {(b["property_id"], b["category"]): b for b in budgets}
    cmap = {c["supplier_ref"]: c for c in caps}
    solver_meta = {"name": "highs", "version": ver, "options": opts}

    blockers, notes = [], []
    usable = [q for q in quotes if q["line_id"] in dmap]
    for q in quotes:
        if q["line_id"] not in dmap:
            notes.append({"code": "N_QUOTE_WITHOUT_DEMAND", "quote_id": q["quote_id"]})
    for d in demands:
        if not any(q["line_id"] == d["line_id"] for q in usable):
            blockers.append({"code": "BLK_NO_QUOTES", "line_id": d["line_id"]})
        if (d["property_id"], d["category"]) not in bmap:  # missing cap is never 'unlimited'
            blockers.append({"code": "BLK_MISSING_BUDGET", "property_id": d["property_id"], "category": d["category"]})
    if not demands:
        blockers.append({"code": "BLK_NO_DEMAND"})
    if blockers:
        return {"status": "BLOCKED", "solver": solver_meta, "allocation": [], "objective_egp": None,
                "diagnostics": {"blockers": blockers, "notes": notes}}

    n = len(usable)
    price = [_money(q["unit_price_egp"], scale) for q in usable]
    rows, row_names = [], []
    for d in demands:
        rows.append(({j: 1 for j, q in enumerate(usable) if q["line_id"] == d["line_id"]}, d["qty_required"], d["qty_required"]))
        row_names.append({"kind": "demand", "line_id": d["line_id"]})
    for key, b in sorted(bmap.items()):
        coefs = {j: price[j] for j, q in enumerate(usable) if (dmap[q["line_id"]]["property_id"], dmap[q["line_id"]]["category"]) == key}
        if coefs:
            rows.append((coefs, None, _money(b["cap_egp"], scale)))
            row_names.append({"kind": "budget", "property_id": key[0], "category": key[1]})
    for s, c in sorted(cmap.items()):
        coefs = {j: 1 for j, q in enumerate(usable) if q["supplier_ref"] == s}
        if coefs:
            rows.append((coefs, None, c["max_units"]))
            row_names.append({"kind": "supplier_capacity", "supplier_ref": s})
    lb, ub = [0] * n, [q["qty_available"] for q in usable]

    status, raw_ms, x = _solve_mip(opts, n, lb, ub, price, rows)
    if status != "OPTIMAL":
        diag = {"highs_model_status": raw_ms.name, "notes": notes}
        if status in ("INFEASIBLE", "INFEASIBLE_OR_UNBOUNDED"):
            diag["elastic_relaxation"] = _elastic(opts, n, lb, ub, rows, row_names, profile["elastic_weights"])
        return {"status": status, "solver": solver_meta, "allocation": [], "objective_egp": None, "diagnostics": diag}

    xi = [int(round(v)) for v in x]
    opt_cost = sum(p * v for p, v in zip(price, xi))
    # stage 2: deterministic tie-break among cost-optimal awards (lower canonical rank first)
    rank = list(range(1, n + 1))
    status2, _, x2 = _solve_mip(opts, n, lb, ub, rank, rows + [(dict(enumerate(price)), None, opt_cost)])
    if status2 == "OPTIMAL":
        xi = [int(round(v)) for v in x2]
    cost = sum(p * v for p, v in zip(price, xi))
    # exact integer post-check; any violation fails closed
    for (coefs, lo, hi), name in zip(rows, row_names):
        act = sum(c * xi[j] for j, c in coefs.items())
        if (lo is not None and act < lo) or (hi is not None and act > hi):
            return {"status": "POSTCHECK_FAILED", "solver": solver_meta, "allocation": [], "objective_egp": None,
                    "diagnostics": {"violated": name, "activity": act}}
    if cost != opt_cost:
        return {"status": "POSTCHECK_FAILED", "solver": solver_meta, "allocation": [], "objective_egp": None,
                "diagnostics": {"stage2_cost": cost, "stage1_cost": opt_cost}}
    unit = Decimal(1).scaleb(-scale)
    alloc = [{"quote_id": q["quote_id"], "line_id": q["line_id"], "supplier_ref": q["supplier_ref"],
              "qty": v, "unit_price_egp": q["unit_price_egp"], "payment_terms": q["payment_terms"],
              "line_total_egp": dec_str(Decimal(price[j] * v) * unit)}
             for j, (q, v) in enumerate(zip(usable, xi)) if v > 0]
    return {"status": "OPTIMAL", "solver": solver_meta, "allocation": alloc,
            "objective_egp": dec_str(Decimal(cost) * unit),
            "diagnostics": {"tie_break": "stage2_rank" if status2 == "OPTIMAL" else "stage1_only", "notes": notes}}


def _elastic(opts, n, lb, ub, rows, row_names, weights):
    """Minimal-total-slack relaxation: which hard constraints block feasibility, and by how much.
    Diagnostic only - never used as an allocation."""
    erows = []
    nv = n
    cost = [0] * n
    for (coefs, lo, hi), name in zip(rows, row_names):
        c = dict(coefs)
        w = weights[name["kind"]]  # profile policy: which constraint humans would relax first
        if hi is not None:  # activity - s <= hi
            c[nv] = -1; cost.append(w); nv += 1
        if lo is not None:  # activity + s >= lo
            c[nv] = 1; cost.append(w); nv += 1
        erows.append((c, lo, hi))
    lb2, ub2 = lb + [0] * (nv - n), ub + [None] * (nv - n)
    integ = [True] * n + [False] * (nv - n)
    status, _, v = _solve_mip(opts, nv, lb2, ub2, cost, erows, integer=integ)
    if status != "OPTIMAL":
        return {"status": status}
    out, k = [], n
    for (coefs, lo, hi), name in zip(rows, row_names):
        for side in (("upper",) if hi is not None else ()) + (("lower",) if lo is not None else ()):
            s = v[k]; k += 1
            if s > 1e-6:
                out.append({**name, "side": side, "required_relaxation": int(round(s))})
    return {"status": "OPTIMAL", "violations": out,
            "units": "budget rows in piastres (1/100 EGP); demand/capacity rows in units"}
