"""Exact quantity lattice for v3. Unsupported economics fail before solving.

Allocation/certificate quantities remain explicit atomic units; display values
are separately labelled in base UOM. No existing v2 evidence is reinterpreted.
"""
import copy
from decimal import Decimal, InvalidOperation, localcontext
from .canonical import sha256_hex, dec_str
from .contracts import load_profile

class QuantityRefusal(ValueError):
    pass

def number(value):
    if isinstance(value, bool) or not isinstance(value, (str, int)):
        raise QuantityRefusal('V3_EXACT_DECIMAL_REQUIRED')
    try:
        d = Decimal(value)
    except InvalidOperation:
        raise QuantityRefusal('V3_INVALID_DECIMAL')
    if not d.is_finite() or d < 0 or d > 2**53 - 1:
        raise QuantityRefusal('V3_QUANTITY_RANGE')
    return d

def integral(d, code):
    if d != d.to_integral_value() or d > 2**53 - 1:
        raise QuantityRefusal(code)
    return int(d)

def normalize(records):
    with localcontext() as ctx:
        ctx.prec = 80
        return _normalize(records)

def _normalize(records):
    if any(not isinstance(r, dict) for r in records):
        raise QuantityRefusal('V3_RECORD_OBJECT_REQUIRED')
    skus = {}
    for r in records:
        if r.get('record_type') == 'sku':
            p = r.get('quantity_precision')
            if type(p) is not int or not 0 <= p <= 6 or not isinstance(r.get('base_unit'), str) or not r['base_unit'].strip():
                raise QuantityRefusal('V3_UOM_PRECISION_REQUIRED')
            if r['sku'] in skus:
                raise QuantityRefusal('V3_DUPLICATE_SKU')
            skus[r['sku']] = r
    if not skus:
        raise QuantityRefusal('V3_SKU_REQUIRED')
    if len({r['quantity_precision'] for r in skus.values()}) != 1:
        raise QuantityRefusal('V3_MIXED_PRECISION_UNSUPPORTED')
    scale = 10 ** max(r['quantity_precision'] for r in skus.values())
    offers = {r['offer_id']: r for r in records if r.get('record_type') == 'offer'}
    if len(offers) != sum(r.get('record_type') == 'offer' for r in records):
        raise QuantityRefusal('V3_DUPLICATE_OFFER')
    suppliers = {r['supplier_ref']: r for r in records if r.get('record_type') == 'supplier'}
    for offer in offers.values():
        sku = skus.get(offer.get('sku'))
        supplier = suppliers.get(offer.get('supplier_ref'))
        if sku is None or supplier is None or supplier.get('capacity_unit') != sku['base_unit']:
            raise QuantityRefusal('V3_SUPPLIER_CAPACITY_UOM_MISMATCH')
    quantity_fields = {'demand': ('qty', 'qty_p90'), 'inventory': ('opening_qty', 'par_min', 'storage_max'),
                       'offer': ('min_qty', 'max_qty_per_period'), 'offer_tier': ('min_qty_total',),
                       'supplier': ('capacity_per_period',)}
    out = copy.deepcopy(records)
    for r in out:
        kind = r.get('record_type')
        if kind == 'hotel' and (r.get('facility_status') != 'NONE' or r.get('cost_of_capital_bps') != 0):
            raise QuantityRefusal('V3_FINANCE_ADJUSTMENT_UNSUPPORTED')
        if kind == 'supplier_score' and r.get('penalty_bps') != 0:
            raise QuantityRefusal('V3_RELIABILITY_ADJUSTMENT_UNSUPPORTED')
        if kind == 'offer' and r.get('requires_early_payment'):
            raise QuantityRefusal('V3_FUNDING_UNSUPPORTED')
        sku_id = r.get('sku') if kind != 'offer_tier' else offers.get(r.get('offer_id'), {}).get('sku')
        for field in quantity_fields.get(kind, ()):
            if field not in r:
                continue  # Existing required-field gates will refuse omissions.
            value = number(r[field])
            if kind != 'supplier':
                if sku_id not in skus:
                    raise QuantityRefusal('V3_UNKNOWN_SKU')
                integral(value * 10**skus[sku_id]['quantity_precision'], 'V3_QUANTITY_PRECISION_EXCEEDED')
            r[field] = integral(value * scale, 'V3_ATOMIC_QUANTITY_UNREPRESENTABLE')
        if kind in ('offer', 'offer_tier', 'price_forecast'):
            for field in ('unit_price_egp', 'cash_price_egp', 'p50_egp', 'p90_egp', 'p10_egp'):
                if field in r:
                    price = number(r[field]) / scale
                    integral(price * 100, 'V3_ATOMIC_PRICE_SUB_PIASTRE')
                    r[field] = dec_str(price)
        r.pop('quantity_precision', None)
        r.pop('capacity_unit', None)
    scored = {r['supplier_ref'] for r in out if r.get('record_type') == 'supplier_score'}
    if any(o['supplier_ref'] not in scored for o in offers.values()):
        raise QuantityRefusal('V3_EXPLICIT_SUPPLIER_SCORE_REQUIRED')
    return out, skus, scale

def run_v3(records, profile, **kwargs):
    from .engine import run_decision
    normalized, skus, scale = normalize(records)
    result = run_decision(normalized, load_profile('hv_plan_v2'), **kwargs)
    if result['quarantine']:
        raise QuantityRefusal('V3_INPUT_QUARANTINED')
    artifact = result['artifact']
    artifact['profileVersion'] = profile['profileVersion']
    artifact['quantity_contract'] = {'version': 'hv_plan_v3', 'atomic_scale': scale,
        'source_records_hash': sha256_hex(records), 'certificate_basis': 'atomic quantities'}
    for line in artifact.get('allocation', []):
        sku = skus[line['sku']]
        line['quantity_uom'] = sku['base_unit']
        line['quantity_precision'] = sku['quantity_precision']
        line['quantity_base_units'] = dec_str(Decimal(line['qty']) / scale)
        line['unit_price_base_egp'] = dec_str(Decimal(line['hotel_unit_price_p']) * scale / 100)
    result['artifactHash'] = sha256_hex(artifact)
    return result
