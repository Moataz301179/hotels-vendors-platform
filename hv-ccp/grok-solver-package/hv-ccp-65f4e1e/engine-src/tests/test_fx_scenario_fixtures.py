"""Fixture/design consistency only. This is not an engine FX implementation."""
import json
from datetime import date
from decimal import Decimal
from pathlib import Path
import pytest

DATA=json.loads((Path(__file__).resolve().parents[1]/'fixtures/fx-scenarios.json').read_text())

@pytest.mark.parametrize('case',DATA['cases'],ids=lambda c:c['id'])
def test_documented_scenario_expectations(case):
    assert DATA['sample'] is True
    assert Decimal(case['amount']) > 0
    same=len({case[k] for k in ('input_currency','supplier_currency','settlement_currency')})==1
    if same:
        assert case['expected']=={'status':'NO_CONVERSION_REQUIRED','amount':case['amount'],'currency':case['input_currency']}
        return
    rate=case['rate']
    if rate is None:
        reason='FX_RATE_MISSING'
    elif not rate.get('source'):
        reason='FX_RATE_SOURCE_MISSING'
    else:
        age=(date.fromisoformat(DATA['valuation_date'])-date.fromisoformat(rate['date'])).days
        reason='FX_RATE_FUTURE_DATED' if age<0 else 'FX_RATE_STALE' if age>DATA['max_rate_age_days'] else 'FX_RATE_MISSING'
    assert case['expected']=={'status':'REFUSED','reason':reason}
    assert rate is None or rate.get('value') is None  # no invented conversion rate
