import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

import pytest  # noqa: E402


@pytest.fixture(scope="session")
def prof():
    return json.load(open(os.path.join(ROOT, "profiles", "hv_plan_v2.json")))


@pytest.fixture
def funder_fnd1():
    """Opt-in: tests that release FUNDED/NET_45/NET_60 lines with funder FND-1 request this fixture. Not autouse: an autouse fixture that imports hvccp.finance changed solver results in test_core (cause UNVERIFIED)."""
    from hvccp import finance
    saved = set(finance.ALLOWED_THIRD_PARTY_FUNDERS)
    finance.allowlist_change("add", "FND-1", "test-fixture")
    yield
    finance.ALLOWED_THIRD_PARTY_FUNDERS.clear(); finance.ALLOWED_THIRD_PARTY_FUNDERS.update(saved)


def pytest_configure(config):
    config.addinivalue_line("markers", "slow: opt-in slow tests, run with HV_RUN_SLOW=1")


def pytest_collection_modifyitems(config, items):
    import os
    if os.environ.get("HV_RUN_SLOW") == "1":
        return
    keep = [i for i in items if "slow" not in i.keywords]
    config.hook.pytest_deselected(items=[i for i in items if "slow" in i.keywords])
    items[:] = keep
