# Stage 2 allocation quality reproduction

Source: `85f1863697c0016c49de1a582efbccb08a780664`, branch
`codex/solver-stage2`. All inputs are **synthetic sample data**.

The historical release report's 4.22% does not reproduce on this source with
the existing scale harness. The unchanged baseline is already below 1.5%:

| Measurement | Baseline |
| --- | ---: |
| Hotels / SKUs / periods | 100 / 6 / 4 |
| Seed / suspension rate / workers | 8 / 0 / 4 |
| Records / options | 3864 / 3100 |
| Objective (piastres) | 287923485 |
| Lower bound (piastres) | 285169186 |
| Certificate gap | 0.009566 (0.9566%) |
| Status / certificate | FEASIBLE_CERTIFIED / PASS |
| First run elapsed seconds | 75.5 |
| Repeat run elapsed seconds | 113.0 |

Repeat returned identical objective, bound, gap, status, certificate and artifact
hash. No before/after allocation delta: 0.9566% → 0.9566%.

Gap is the existing certificate's `(objective - lower_bound) / abs(objective)`;
the denominator and target were not changed. This is a bound-based gap, not a
comparison to a newly proven exact optimum. The reason the historical run differs
has not been established; no improvement over 4.22% is attributed to this work.

Input digest (SHA-256 of JSON with sorted keys, compact separators, UTF-8,
`ensure_ascii=False`):
`91b89c8d6a2f9c678f65922164d18289e4d6adb4705f08f4c8e4b30fd59348d6`.
Baseline artifact hash:
`3acfd48d1efcefbb54a41a1276282a9860cc6215e4139ef3c7bed31312231092`.

## Reproduction

From `hv-ccp/grok-solver-package/hv-ccp-65f4e1e/engine-src`:

```sh
/tmp/hv-stage2-quality-venv/bin/python -c 'from bench.scale import decomp; import json; print(json.dumps(decomp(100, 4)))'
HV_BRUTE_CAP=6 /tmp/hv-stage2-quality-venv/bin/python -m pytest tests/test_known_answer.py tests/test_phaseb.py -q
```

This calls the existing harness function without editing its CLI or appending to
its tracked result files. Host Python is 3.15.1, pinned HiGHS is 1.16.0 and NumPy
is 2.5.5. The full lockfile installation failed because OR-Tools 9.15.6755 has no
available Python 3.15 distribution. Benchmark dependencies were installed in an
isolated temporary environment; the lockfile was unchanged. No claim is made
that the complete engine suite runs in that environment.

An experimental joint refinement was removed after the baseline met the target;
its run was stopped and supplies no result. No allocator change is retained.
Routes, payment terms, migrations, approvals, adapters and harness are unchanged.

Still unproven: historical 4.22% reproduction, generalisation to other seeds or
production data, cross-platform determinism, other scales, full engine suite.
Tax, fractional quantities, FX scenarios and freshness TTL remain outside this
allocation-quality task.

The initial default brute-force suite was stopped before completion; its source
notes two eight-line cases take about 13 minutes. The bounded regression command
above uses the existing test's environment option and skips those larger cases;
it does not change the 100-hotel benchmark inputs or harness.

Completed bounded regression result: **14 passed, 2 skipped in 84.13 seconds**.
`git diff --check` passed. Only this report and HANDOVER.md are changed.
