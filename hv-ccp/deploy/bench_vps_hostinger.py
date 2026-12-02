"""VPS benchmark: solve latency, peak RSS and SHA-256 determinism on the host it runs on.
Each repeat is a separate process (stress_large_basket.py), so determinism is across fresh interpreters.
STATUS: written and smoke-tested on the staging Mac only. NOT run on Hostinger (no VPS access in this task): OPEN.
Usage: python bench_vps_hostinger.py [--hotels 5 --skus 520 --periods 7 --seed 1 --repeats 3 --time-limit 120]"""
import argparse, json, os, platform, resource, statistics, subprocess, sys
from pathlib import Path

SRC = Path(__file__).resolve().parents[1] / "lab" / "src"


def rss_mb():
    ru = resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss   # bytes on macOS, KiB on Linux
    return round(ru / (1024 * 1024 if sys.platform == "darwin" else 1024), 1)


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--hotels", type=int, default=5); ap.add_argument("--skus", type=int, default=520)
    ap.add_argument("--periods", type=int, default=7); ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--repeats", type=int, default=3); ap.add_argument("--time-limit", type=int, default=120)
    a = ap.parse_args(argv)
    if a.repeats < 1:
        raise SystemExit("--repeats must be >= 1")
    runs = []
    for _ in range(a.repeats):
        p = subprocess.run([sys.executable, str(SRC / "stress_large_basket.py"), str(a.hotels), str(a.skus), str(a.periods), str(a.seed), str(a.time_limit)],
                           capture_output=True, text=True, cwd=str(SRC), timeout=a.time_limit * 3 + 120)
        if p.returncode != 0:
            raise SystemExit("run failed: " + p.stderr[-400:])
        runs.append(json.loads(p.stdout.strip().splitlines()[-1]))
    secs = [r["solve_seconds"] for r in runs]; hashes = sorted({r["artifactHash"] for r in runs})
    out = {"host": platform.platform(), "python": platform.python_version(), "cpu_count": os.cpu_count(),
           "case": {"hotels": a.hotels, "skus": a.skus, "periods": a.periods, "seed": a.seed},
           "repeats": a.repeats, "solve_seconds": secs, "solve_seconds_median": statistics.median(secs), "solve_seconds_max": max(secs),
           "peak_rss_mb_children_max": rss_mb(), "status": sorted({r["status"] for r in runs}),
           "deterministic": len(hashes) == 1 and len({(r["status"], r["perishable_carry_violations"], r["storage_cap_violations"]) for r in runs}) == 1, "artifact_hashes": hashes,
           "violations": max(r["perishable_carry_violations"] + r["storage_cap_violations"] for r in runs)}
    print(json.dumps(out, sort_keys=True, indent=1))
    return 0 if out["deterministic"] and out["violations"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
