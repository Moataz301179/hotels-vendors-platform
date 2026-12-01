#!/usr/bin/env bash
# Single verification entry point (== `make verify`). Fails on the first broken gate.
set -euo pipefail
cd "$(dirname "$0")/.."
PY=${PY:-.venv/bin/python}
NODE=${NODE:-node}
echo "== 1/5 pytest";            $PY -m pytest -q -W ignore tests/
echo "== 2/5 TS cross-language";  $PY bench/ts_vectors.py /tmp/hvccp_vectors.json && $NODE ts/test_hvccp.ts /tmp/hvccp_vectors.json
echo "== 3/5 stress (2000)";      $PY bench/stress.py 2000 > /tmp/hvccp_stress.out && tail -12 /tmp/hvccp_stress.out
echo "== 4/5 regression gate";    $PY bench/regress.py
echo "== 5/5 OpenAPI freshness";  $PY -m hvccp.cli openapi --out /tmp/openapi.check.json >/dev/null && cmp -s /tmp/openapi.check.json openapi.json
echo "VERIFY: ALL GATES PASSED"
