"""ERP/POS connector tests — ingest quarantine + fail-closed export."""
from __future__ import annotations
import pytest
from erp_pos_connector import ingest_erp_payload, export_approved_po
from option_a_adapter import to_ccp_qty


def test_ingest_opera_style_and_quarantine_float():
    payload = {
        "source": "opera",
        "items": [
            {"item_code": "FNB-TOM-KG", "sku": "FNB-TOM-KG", "qty": "18.5", "uom": "kg", "stock_on_hand": "2", "par_level": "5"},
            {"item_code": "BAD", "qty": 1.25},  # float → quarantine
        ],
    }
    r = ingest_erp_payload(payload, hotel_id="HTL-0000")
    assert len(r.demand_records) == 1
    assert r.demand_records[0]["qty"] == 18500
    assert len(r.quarantined) == 1
    assert r.quarantined[0]["code"] == "QUARANTINED_LINE"
    assert len(r.inventory_records) == 1


def test_ingest_foodics_and_odoo():
    foodics = {"source": "foodics", "products": [{"sku": "HK-TOWEL-UNIT", "quantity": 40}]}
    r = ingest_erp_payload(foodics, hotel_id="HTL-1")
    assert r.demand_records[0]["qty"] == 40
    odoo = {"source": "odoo", "order_lines": [{"default_code": "FNB-RICE-KG", "sku": "FNB-RICE-KG", "qty": "10"}]}
    r2 = ingest_erp_payload(odoo, hotel_id="HTL-1")
    assert r2.demand_records[0]["qty"] == 10000  # milli default scale


def test_export_fail_closed_no_cert_or_approver():
    alloc = [{"hotel_id": "HTL-0000", "sku": "FNB-TOM-KG", "qty": 1000, "period": 1, "supplier_key": "SUP-abc", "route": "TERMS"}]
    with pytest.raises(RuntimeError, match="PASS_CERTIFICATE"):
        export_approved_po(allocation=alloc, certificate=None, approved_by="gm@hotel", hotel_id="HTL-0000")
    with pytest.raises(RuntimeError, match="NAMED_APPROVER"):
        export_approved_po(allocation=alloc, certificate={"verdict": "PASS"}, approved_by="", hotel_id="HTL-0000")


def test_export_strips_cost_fields():
    alloc = [{
        "hotel_id": "HTL-0000", "sku": "FNB-TOM-KG", "qty": 18500, "period": 1,
        "supplier_key": "SUP-dabbf027892714d9", "route": "TERMS",
        "hotel_unit_price_p": 2000, "supplier_unit_receipt_p": 1800, "unit_price_egp": "20",
    }]
    po = export_approved_po(
        allocation=alloc,
        certificate={"verdict": "PASS"},
        approved_by="gm@redsea.example",
        hotel_id="HTL-0000",
        target="odoo",
    )
    assert po["approved_by"] == "gm@redsea.example"
    line = po["lines"][0]
    assert "supplier_unit_receipt_p" not in line
    assert "hotel_unit_price_p" not in line
    assert "unit_price_egp" not in line
    assert line["supplier_key"].startswith("SUP-")
    assert line["qty"] == "18.500"
