"""Deterministic HiGHS model builder (shared by every CCP model).

Determinism controls: pinned highspy version (refuse otherwise), threads=1,
parallel=off, fixed random_seed, integer coefficients (money in piastres),
variables/rows added in canonical order, sparse matrix passed column-wise.
Only kOptimal yields a decision; time-limited incumbents are machine-speed
dependent and are surfaced as LIMIT_REACHED (benchmark mode only).
"""
import time

import highspy
import numpy as np

H = highspy.HighsModelStatus
STATUS_MAP = {
    H.kOptimal: "OPTIMAL", H.kInfeasible: "INFEASIBLE", H.kUnboundedOrInfeasible: "INFEASIBLE_OR_UNBOUNDED",
    H.kUnbounded: "UNBOUNDED", H.kModelEmpty: "MODEL_EMPTY",
    H.kTimeLimit: "LIMIT_REACHED", H.kIterationLimit: "LIMIT_REACHED", H.kSolutionLimit: "LIMIT_REACHED",
    H.kInterrupt: "LIMIT_REACHED", H.kMemoryLimit: "LIMIT_REACHED", H.kHighsInterrupt: "LIMIT_REACHED",
    H.kObjectiveBound: "LIMIT_REACHED", H.kObjectiveTarget: "LIMIT_REACHED",
    H.kNotset: "SOLVER_ERROR", H.kLoadError: "SOLVER_ERROR", H.kModelError: "SOLVER_ERROR",
    H.kPresolveError: "SOLVER_ERROR", H.kSolveError: "SOLVER_ERROR", H.kPostsolveError: "SOLVER_ERROR",
    H.kUnknown: "UNKNOWN",
}
assert set(STATUS_MAP) == set(H.__members__.values()), "unmapped HighsModelStatus member"

PINNED_HIGHS = "1.16.0"
DEFAULT_OPTIONS = {"threads": 1, "random_seed": 0, "parallel": "off", "presolve": "on", "mip_rel_gap": "0"}
FLOAT_OPTIONS = {"mip_rel_gap", "mip_abs_gap", "time_limit", "primal_feasibility_tolerance",
                 "dual_feasibility_tolerance", "mip_feasibility_tolerance"}
INF = highspy.kHighsInf


def _silence_banner():
    """HiGHS prints a licence banner to stdout on first instance (PoC D3-F4).
    Construct the first instance with fd 1 pointed at /dev/null."""
    import os
    import sys
    sys.stdout.flush()
    saved = os.dup(1)
    try:
        nul = os.open(os.devnull, os.O_WRONLY)
        os.dup2(nul, 1)
        os.close(nul)
        highspy.Highs()
    finally:
        os.dup2(saved, 1)
        os.close(saved)


_silence_banner()


class SolverPinError(RuntimeError):
    pass


def highs_version():
    h = highspy.Highs()
    return f"{h.versionMajor()}.{h.versionMinor()}.{h.versionPatch()}"


def check_pin(expected=PINNED_HIGHS):
    v = highs_version()
    if v != expected:
        raise SolverPinError(f"highs {v} != pinned {expected}")
    return v


def solver_meta(options):
    return {"name": "highs", "version": highs_version(), "options": dict(sorted(options.items()))}


class Model:
    """Sparse MILP: min c'x, row_lo <= Ax <= row_hi, lb <= x <= ub."""

    def __init__(self, name):
        self.name = name
        self.lb, self.ub, self.cost, self.integer, self.vnames = [], [], [], [], []
        self.rows = []  # (coefs dict, lo, hi, family, meta)
        self.vindex = {}

    def var(self, key, lb=0, ub=None, cost=0, integer=True):
        if key in self.vindex:
            raise KeyError(f"duplicate var {key}")
        j = len(self.lb)
        self.vindex[key] = j
        self.lb.append(lb)
        self.ub.append(INF if ub is None else ub)
        self.cost.append(cost)
        self.integer.append(integer)
        self.vnames.append(key)
        return j

    def row(self, coefs, lo=None, hi=None, family="row", meta=None):
        coefs = {j: c for j, c in coefs.items() if c != 0}
        self.rows.append((coefs, lo, hi, family, meta or {}))
        return len(self.rows) - 1

    @property
    def n(self):
        return len(self.lb)

    def solve(self, options, time_limit=None, mip_start=None, objective_cutoff=None):
        opts = {**DEFAULT_OPTIONS, **options}
        if time_limit is not None:
            opts["time_limit"] = str(time_limit)
        h = highspy.Highs()
        h.setOptionValue("output_flag", False)
        for k in sorted(opts):
            v = float(opts[k]) if k in FLOAT_OPTIONS else opts[k]
            if h.setOptionValue(k, v) != highspy.HighsStatus.kOk:
                raise SolverPinError(f"option {k}={opts[k]!r} rejected")
        n, m = self.n, len(self.rows)
        # column-wise CSC built deterministically (rows in insertion order)
        cols = [[] for _ in range(n)]
        for i, (coefs, *_r) in enumerate(self.rows):
            for j in sorted(coefs):
                cols[j].append((i, coefs[j]))
        start = np.zeros(n + 1, dtype=np.int32)
        idx, val = [], []
        for j in range(n):
            for i, c in cols[j]:
                idx.append(i)
                val.append(float(c))
            start[j + 1] = len(idx)
        lp = highspy.HighsLp()
        lp.num_col_, lp.num_row_ = n, m
        lp.col_cost_ = np.array(self.cost, dtype=np.float64)
        lp.col_lower_ = np.array(self.lb, dtype=np.float64)
        lp.col_upper_ = np.array(self.ub, dtype=np.float64)
        lp.row_lower_ = np.array([-INF if r[1] is None else r[1] for r in self.rows], dtype=np.float64)
        lp.row_upper_ = np.array([INF if r[2] is None else r[2] for r in self.rows], dtype=np.float64)
        lp.a_matrix_.format_ = highspy.MatrixFormat.kColwise
        lp.a_matrix_.start_ = start
        lp.a_matrix_.index_ = np.array(idx, dtype=np.int32)
        lp.a_matrix_.value_ = np.array(val, dtype=np.float64)
        if any(self.integer):
            lp.integrality_ = [highspy.HighsVarType.kInteger if t else highspy.HighsVarType.kContinuous for t in self.integer]
        if h.passModel(lp) != highspy.HighsStatus.kOk:
            raise SolverPinError("passModel failed")
        if mip_start is not None:
            sol = highspy.HighsSolution()
            sol.col_value = [float(v) for v in mip_start]
            sol.value_valid = True
            h.setSolution(sol)
        t0 = time.perf_counter()
        h.run()
        wall = time.perf_counter() - t0
        ms = h.getModelStatus()
        info = h.getInfo()
        status = STATUS_MAP[ms]
        has_sol = info.primal_solution_status == 2  # kSolutionStatusFeasible
        x = list(h.getSolution().col_value) if has_sol else None
        obj = info.objective_function_value if has_sol else None
        mip = any(self.integer)
        bound = info.mip_dual_bound if mip else (obj if status == "OPTIMAL" else None)
        return SolveResult(status, ms.name, x, obj, bound, wall, info.mip_node_count if mip else 0)


class SolveResult:
    def __init__(self, status, raw, x, obj, bound, wall, nodes):
        self.status, self.raw, self.x, self.obj, self.bound, self.wall, self.nodes = status, raw, x, obj, bound, wall, nodes

    def ints(self):
        return [int(round(v)) for v in self.x]


def exact_check(model, xi):
    """Exact integer re-check of every row/bound; returns list of violations."""
    bad = []
    for j, v in enumerate(xi):
        if v < model.lb[j] or (model.ub[j] != INF and v > model.ub[j]):
            bad.append({"var": model.vnames[j], "value": v})
    for i, (coefs, lo, hi, fam, meta) in enumerate(model.rows):
        act = sum(c * xi[j] for j, c in coefs.items())
        if (lo is not None and act < lo) or (hi is not None and act > hi):
            bad.append({"row": i, "family": fam, "meta": meta, "activity": act, "lo": lo, "hi": hi})
    return bad
