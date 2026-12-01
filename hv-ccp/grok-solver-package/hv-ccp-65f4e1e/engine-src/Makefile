PY ?= .venv/bin/python
NODE ?= node

.PHONY: verify test ts stress regress openapi bench baseline serve

verify:
	./scripts/verify.sh

test:
	$(PY) -m pytest -q -W ignore tests/

ts:
	$(PY) bench/ts_vectors.py /tmp/hvccp_vectors.json
	$(NODE) ts/test_hvccp.ts /tmp/hvccp_vectors.json

stress:
	$(PY) bench/stress.py 2000

regress:
	$(PY) bench/regress.py

openapi:
	$(PY) -m hvccp.cli openapi --out /tmp/openapi.check.json
	cmp -s /tmp/openapi.check.json openapi.json || (echo "openapi.json is stale: run 'make openapi-update'" && exit 1)

openapi-update:
	$(PY) -m hvccp.cli openapi --out openapi.json

baseline:
	$(PY) bench/regress.py --update

bench:
	$(PY) bench/scale.py d:10 d:100 d:500 m:10:300 m:100:600 m:500:600

serve:
	HVCCP_SERVE=1 $(PY) -m hvccp.cli serve
