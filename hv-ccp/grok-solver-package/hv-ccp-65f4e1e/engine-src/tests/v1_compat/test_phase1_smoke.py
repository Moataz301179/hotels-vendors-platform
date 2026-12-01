"""Phase 1 Validator smoke fixtures: one OPTIMAL + one INFEASIBLE per solver, pinned & single-threaded."""
import highspy
from ortools.sat.python import cp_model


def _highs(infeasible):
    h = highspy.Highs()
    for k, v in (("output_flag", False), ("threads", 1), ("random_seed", 0), ("parallel", "off")):
        h.setOptionValue(k, v)
    inf = highspy.kHighsInf
    # min x + y  s.t. x + y >= 2 ; x <= 1 (and for infeasible: x + y <= 1)
    h.addVar(0, 1); h.addVar(0, inf)
    h.changeColCost(0, 1); h.changeColCost(1, 1)
    h.addRow(2, inf, 2, [0, 1], [1, 1])
    if infeasible:
        h.addRow(-inf, 1, 2, [0, 1], [1, 1])
    h.run()
    return h


def test_highs_optimal():
    h = _highs(False)
    assert h.getModelStatus() == highspy.HighsModelStatus.kOptimal
    assert int(h.getModelStatus()) == 7
    assert abs(h.getInfo().objective_function_value - 2.0) < 1e-9


def test_highs_infeasible():
    h = _highs(True)
    assert h.getModelStatus() == highspy.HighsModelStatus.kInfeasible
    assert int(h.getModelStatus()) == 8


def _cpsat(infeasible):
    m = cp_model.CpModel()
    x = m.NewIntVar(0, 10, "x"); y = m.NewIntVar(0, 10, "y")
    m.Add(x + y == 7)
    m.Add(x >= 8 if infeasible else x >= 2)
    m.Add(y >= 3)
    m.Maximize(3 * x + y)
    s = cp_model.CpSolver()
    s.parameters.num_workers = 1
    s.parameters.random_seed = 42
    s.parameters.max_time_in_seconds = 10
    st = s.Solve(m)
    return st, s


def test_cpsat_optimal():
    st, s = _cpsat(False)
    assert st == cp_model.OPTIMAL and int(st) == 4
    assert s.ObjectiveValue() == 15  # x=4, y=3


def test_cpsat_infeasible():
    st, _ = _cpsat(True)
    assert st == cp_model.INFEASIBLE and int(st) == 3


def test_glop_via_pywraplp_status_codes():
    from ortools.linear_solver import pywraplp
    s = pywraplp.Solver.CreateSolver("GLOP")
    x = s.NumVar(0, 1, "x")
    s.Add(x >= 2)
    s.Minimize(x)
    assert s.Solve() == pywraplp.Solver.INFEASIBLE == 2
