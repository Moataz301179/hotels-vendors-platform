"""Stage 1 tests: determinism lock and large-basket invariants on SYNTHETIC data.
90% coverage / 3% lift are Grok's unsourced targets (OPEN) and are NOT asserted here."""
import json, subprocess, sys
from pathlib import Path
import stress_large_basket as S

HERE = Path(__file__).resolve().parent


def test_lock_values_in_profile():
    so = S.locked_profile()["solver_options"]
    assert so["threads"] == 1 and so["random_seed"] == 0 and so["mip_rel_gap"] == "0.01"


def test_repeat_runs_identical_hash_and_cross_process():
    r1 = S.run_case(2, 24, 3, 5, 0)
    r2 = S.run_case(2, 24, 3, 5, 0)
    assert r1["artifactHash"] and r1["artifactHash"] == r2["artifactHash"]
    out = subprocess.run([sys.executable, str(HERE / "stress_large_basket.py"), "2", "24", "3", "5", "0"],
                         capture_output=True, text=True, check=True, cwd=str(HERE)).stdout.strip().splitlines()[-1]
    assert json.loads(out)["artifactHash"] == r1["artifactHash"]


def test_stress_invariants_small_synthetic():
    r = S.run_case(3, 48, 4, 9, 0)
    assert r["status"] in ("FEASIBLE_CERTIFIED", "OPTIMAL", "OPTIMAL_WITHIN_GAP"), r["status"]
    assert r["perishable_carry_violations"] == 0
    assert r["storage_cap_violations"] == 0
    assert r["float_in_artifact"] is False
    assert r["net_coverage_pct"] > 0   # measured value only; the 90% threshold is OPEN
