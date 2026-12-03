"""Synthetic samples only. No adapters, live prices or network calls."""
import copy
import pytest
from bench.gen import generate
from hvccp.contracts import load_profile
from hvccp.engine import run_decision
from hvccp.quantities_v3 import QuantityRefusal, normalize

def sample(fractional=False):
    rows = generate(n_hotels=2, n_skus=1, T=1, offers_per_sku=1, n_suppliers=1,
                    tiers=False, seed=8, moq=False, finance=False, suspend_rate=0)
    for r in rows:
        kind = r['record_type']
        if kind == 'sku' and fractional:
            r['quantity_precision'] = 1
        if kind == 'hotel':
            r['cost_of_capital_bps'] = 0
        if kind == 'supplier':
            r['delivery_fee_egp'] = '15'
            if fractional:
                r['capacity_unit'] = 'kg'
        if kind == 'supplier_score':
            r['penalty_bps'] = 0
        if kind == 'offer':
            r.update(lead_time_periods=0, unit_price_egp='10', min_qty='0.1' if fractional else 1)
            r.pop('cash_price_egp', None)
        if kind == 'demand':
            r['qty'] = '1.5' if fractional else 2
            r['qty_p90'] = r['qty']
        if kind == 'inventory':
            r.update(opening_qty=0, par_min=0, storage_max=100)
    return rows

def test_delivery_once_for_two_hotel_orders_same_window():
    out = run_decision(sample(), load_profile('hv_plan_v2'), mode='exact')['artifact']
    assert out['certificate']['verdict'] == 'PASS'
    assert len({a['hotel_id'] for a in out['allocation']}) == 2
    assert len(out['drops']) == 1
    assert out['objective_p'] == 2 * 2 * 1000 + 1500

def test_lead_time_misses_required_period():
    rows = sample()
    for row in rows:
        if row['record_type'] == 'offer':
            row['lead_time_periods'] = 1
    artifact = run_decision(rows, load_profile('hv_plan_v2'), mode='exact')['artifact']
    assert not artifact['allocation']
    assert artifact['status'] not in ('OPTIMAL', 'FEASIBLE_CERTIFIED')
    assert any(n['code'] == 'N_OFFER_NO_FEASIBLE_PERIOD' for n in artifact['diagnostics']['notes'])

def test_v3_fractional_quantity_and_exact_price():
    out = run_decision(sample(True), load_profile('hv_plan_v3'), mode='exact')['artifact']
    assert out['certificate']['verdict'] == 'PASS'
    assert out['objective_p'] == 2 * 1500 + 1500
    assert len(out['drops']) == 1
    assert all(a['quantity_base_units'] == '1.5' and a['quantity_uom'] == 'kg' for a in out['allocation'])

@pytest.mark.parametrize('field,value,reason', [('qty','1.55','V3_QUANTITY_PRECISION_EXCEEDED'),('qty',1.5,'V3_EXACT_DECIMAL_REQUIRED')])
def test_inexact_quantity_refused(field,value,reason):
    rows=sample(True)
    next(r for r in rows if r['record_type']=='demand')[field]=value
    with pytest.raises(QuantityRefusal,match=reason): normalize(rows)

def test_sub_piastres_refused():
    rows=sample(True)
    next(r for r in rows if r['record_type']=='offer')['unit_price_egp']='10.01'
    with pytest.raises(QuantityRefusal,match='V3_ATOMIC_PRICE_SUB_PIASTRE'): normalize(rows)

def test_profile_loading_does_not_mutate_v2():
    before=copy.deepcopy(load_profile('hv_plan_v2'))
    load_profile('hv_plan_v3')['policy']['cold_start_penalty_bps']=999
    assert load_profile('hv_plan_v2')==before

def test_hotel_view_uses_base_quantities_not_atomic_ticks():
    from hvccp.views import hotel_view
    out=run_decision(sample(True),load_profile('hv_plan_v3'),mode='exact')
    view=hotel_view(out,'sample-salt')
    assert all(line['qty']=='1.5' and line['unit_price_egp']=='10' for line in view['allocation'])

@pytest.mark.parametrize('kind,field,value,reason',[
    ('sku','quantity_precision',None,'V3_UOM_PRECISION_REQUIRED'),
    ('supplier','capacity_unit','l','V3_SUPPLIER_CAPACITY_UOM_MISMATCH'),
    ('hotel','cost_of_capital_bps',100,'V3_FINANCE_ADJUSTMENT_UNSUPPORTED'),
    ('supplier_score','penalty_bps',100,'V3_RELIABILITY_ADJUSTMENT_UNSUPPORTED'),
])
def test_unsupported_economics_refused(kind,field,value,reason):
    rows=sample(True)
    next(r for r in rows if r['record_type']==kind)[field]=value
    with pytest.raises(QuantityRefusal,match=reason): normalize(rows)

def test_missing_delivery_fee_cannot_become_zero():
    rows=sample(True)
    del next(r for r in rows if r['record_type']=='supplier')['delivery_fee_egp']
    with pytest.raises(QuantityRefusal,match='V3_INPUT_QUARANTINED'):
        run_decision(rows,load_profile('hv_plan_v3'),mode='exact')

def test_v3_rejects_mismatched_solver_pin():
    profile = copy.deepcopy(load_profile('hv_plan_v3'))
    profile['pinned_solver']['version'] = '9.9.9'
    with pytest.raises(Exception, match='pinned|9\\.9\\.9'):
        run_decision(sample(True), profile, mode='exact')
