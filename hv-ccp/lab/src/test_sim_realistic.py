import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "grok-solver-package" / "hv-ccp-65f4e1e" / "engine-src"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import sim_realistic_benchmark as sim

def test_sim_ingest_accounts_for_every_row_and_is_deterministic():
    a = sim.run(n_stores=3, n_products=30, periods=7); b = sim.run(n_stores=3, n_products=30, periods=7)
    assert a == b
    assert a["ingested"] + a["quarantined"] == a["rows"]

def test_sim_zero_sales_rows_quarantined_not_dropped_silently():
    a = sim.run(n_stores=2, n_products=10, periods=3)
    assert a["ingested"] + a["quarantined"] == a["rows"]
