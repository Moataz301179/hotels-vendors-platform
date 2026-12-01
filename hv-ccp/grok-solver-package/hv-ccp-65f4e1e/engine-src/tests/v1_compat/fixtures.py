import copy
import json
import os

PROFILE = json.load(open(os.path.join(os.path.dirname(__file__), "..", "..", "profiles", "hv_procurement_v1.json")))
TS = "2026-11-20T09:00:00Z"


def base_records(cap="20000.00"):
    return [
        {"record_type": "demand", "line_id": "L1", "property_id": "P1", "category": "linen", "qty_required": 100, "observed_at": TS},
        {"record_type": "demand", "line_id": "L2", "property_id": "P1", "category": "linen", "qty_required": 50, "observed_at": TS},
        {"record_type": "quote", "quote_id": "Q1", "rfq_id": "R1", "line_id": "L1", "supplier_ref": "S1", "unit_price_egp": "120.00", "qty_available": 60, "payment_terms": "N45", "observed_at": TS},
        {"record_type": "quote", "quote_id": "Q2", "rfq_id": "R1", "line_id": "L1", "supplier_ref": "S2", "unit_price_egp": "125.50", "qty_available": 100, "payment_terms": "N60", "observed_at": TS},
        {"record_type": "quote", "quote_id": "Q3", "rfq_id": "R1", "line_id": "L2", "supplier_ref": "S1", "unit_price_egp": "80", "qty_available": 50, "payment_terms": "N60", "observed_at": TS},
        {"record_type": "quote", "quote_id": "Q4", "rfq_id": "R1", "line_id": "L2", "supplier_ref": "S3", "unit_price_egp": "82.25", "qty_available": 50, "payment_terms": "N45", "observed_at": TS},
        {"record_type": "supplier_capacity", "supplier_ref": "S1", "max_units": 90, "observed_at": TS},
        {"record_type": "budget", "property_id": "P1", "category": "linen", "cap_egp": cap, "observed_at": TS},
    ]


def dirty_records():
    """Base records + 10 bad/duplicate records -> 8 admitted? (see test for exact expectations)."""
    r = base_records()
    q = lambda **kw: {**copy.deepcopy(r[2]), **kw}
    return r + [
        q(quote_id="QN", unit_price_egp=None),                    # G1_NULL_REQUIRED
        {k: v for k, v in q(quote_id="QM").items() if k != "qty_available"},  # G1_MISSING_REQUIRED
        q(quote_id="QF", unit_price_egp=99.5),                    # G2_FLOAT_NOT_ALLOWED
        q(quote_id="QB", qty_available=True),                     # G2_BOOL_NOT_NUMBER
        q(quote_id="QX", unit_price_egp="1.005"),                 # G2_TOO_MANY_DECIMALS
        q(quote_id="QT", payment_terms="N90"),                    # G2_BAD_ENUM
        q(quote_id="QS", observed_at="2026-10-01T00:00:00Z"),     # G3_STALE_WATERMARK
        q(quote_id="QC", unit_price_egp="100.00"),                # conflict pair ...
        q(quote_id="QC", unit_price_egp="101.00"),                # ... both G3_CONFLICTING_DUPLICATE
        copy.deepcopy(r[3]),                                      # G3_EXACT_DUPLICATE of Q2
        {"record_type": "invoice", "id": "x"},                    # G1_UNKNOWN_RECORD_TYPE
        "not-an-object",                                          # G1_NOT_OBJECT
    ]
