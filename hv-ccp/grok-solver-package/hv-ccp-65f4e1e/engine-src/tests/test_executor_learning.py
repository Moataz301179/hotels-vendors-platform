import os

import pytest

from bench.gen import SKU_CATALOG
from bench.history import MONTHS, consumption, deliveries, price_history
from hvccp.executor.cleaning import clean, parse_unit, tokens
from hvccp.executor.connectors import B1PurchaseOrders, HvQuotes, MaterialsControlExport, OhipOccupancy, S4PurchaseOrders
from hvccp.executor.llm import LLMAdapter, LLMNotConfigured
from hvccp.learning import models as L

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = os.path.join(ROOT, "fixtures", "connectors")
CAT = [{"sku": s, "category": c, "base_unit": u, "name_en": en, "name_ar": ar} for s, c, u, en, ar, _ in SKU_CATALOG]


def rows():
    out = []
    for cls, n in [(MaterialsControlExport, "materials_control.json"), (S4PurchaseOrders, "s4hana.json"), (B1PurchaseOrders, "b1.json")]:
        out += cls(open(os.path.join(F, n)).read(), "HTL-0000").fetch()
    return out


def test_cleaning_outcomes_and_parity():
    c, q, s = clean(rows(), CAT, suggest_price=lambda k: "240.00")
    assert s == {"input": 10, "clean": 6, "quarantined": 4}
    codes = sorted(x["reason_code"] for x in q)
    assert codes == ["G1_SUGGESTED_VALUE_NOT_FACT", "G1_UNMAPPED_SKU", "G2_UNIT_MISMATCH", "G3_CROSS_SOURCE_DUPLICATE"]
    by = {r["source_record_id"]: r for r in c}
    assert by["MC:DN-7781:1"]["sku"] == "FNB-TOM-KG"                      # Arabic name matched
    assert by["MC:DN-7781:2"]["qty_base"] == "300" and by["MC:DN-7781:2"]["unit_price_base_egp"] == "5"   # CS 30
    assert by["B1:88:1"]["qty_base"] == "60" and by["B1:88:1"]["unit_price_base_egp"] == "43"              # DZ
    sug = next(x for x in q if x["reason_code"] == "G1_SUGGESTED_VALUE_NOT_FACT")
    assert sug["suggestion"]["status"] == "SUGGESTED_NOT_FACT"


def test_units_and_arabic():
    assert parse_unit("كيلو") == ("kg", 1)
    assert parse_unit("CS 12")[1] == 12
    assert parse_unit("500 g") == ("kg", parse_unit("500 g")[1]) and str(parse_unit("500 g")[1]) == "0.500"
    assert parse_unit("bogus") is None
    assert "tomato" in tokens("طماطم") and "chicken" in tokens("صدور فراخ")


def test_float_at_connector_boundary_is_exact():
    r = B1PurchaseOrders(open(os.path.join(F, "b1.json")).read(), "H").fetch()
    assert all(not isinstance(x["unit_price"], float) for x in r)


def test_hv_quotes_mapping_flags_net45():
    offers, flags = HvQuotes(open(os.path.join(F, "hv_quotes.json")).read(), "H").fetch()
    assert [o["offer_id"] for o in offers] == ["q_1", "q_2"]
    assert offers[1]["terms_code"] == "N45" and any("NET_45" in f for f in flags)


def test_ohip_watermark():
    c = OhipOccupancy(open(os.path.join(F, "ohip.json")).read(), "H")
    assert len(c.fetch()) == 7 and c.watermark == "2026-12-07"
    assert len(c.fetch(since="2026-12-05")) == 2


def test_llm_stub_not_configured(monkeypatch):
    monkeypatch.delenv("HVCCP_LLM_URL", raising=False)
    with pytest.raises(LLMNotConfigured):
        LLMAdapter().suggest("sku", "x", [])


def test_should_cost_cold_start_and_insufficient():
    ph = price_history([("FNB-TOM-KG", 18)], ["RED_SEA_5S"])
    few = [r for r in ph if r["month"] == "2026-10"][:3]
    recs, _ = L.should_cost(few + [{"sku": "FNB-TOM-KG", "cluster": "CAIRO_5S", "month": "2026-10", "unit_price_egp": "18"}])
    assert all(r["insufficient_history"] for r in recs) and all("p50_egp" not in r for r in recs)
    recs, _ = L.should_cost(ph + [{"sku": "FNB-TOM-KG", "cluster": "CAIRO_5S", "month": "2026-10", "unit_price_egp": "18"}])
    cairo = next(r for r in recs if r["cluster"] == "CAIRO_5S")
    assert cairo["insufficient_history"] is False and cairo["n_obs"] > 8   # pooled cold-start fallback


def test_backtest_and_promotion_gate(tmp_path):
    from hvccp.ledger import Ledger
    ph = price_history([("FNB-TOM-KG", 18), ("HK-TOWEL-UNIT", 240)], ["RED_SEA_5S", "CAIRO_5S"])

    def worse(train, min_obs):
        recs, meta = L.should_cost(train, min_obs)
        for r in recs:
            if "p50_egp" in r:
                r["p50_egp"] = str(round(float(r["p50_egp"]) * 1.2, 2))
        return recs, meta
    bt = L.backtest_should_cost(ph, MONTHS[-6:], candidate=worse)
    assert bt["candidate_no_regression"] is False
    led = Ledger(str(tmp_path / "l.jsonl"))
    with pytest.raises(ValueError):
        L.promote(led, "m1", bt, 0, "Moataz Ghani")
    same = L.backtest_should_cost(ph, MONTHS[-6:], candidate=L.should_cost)
    with pytest.raises(ValueError):
        L.promote(led, "m1", same, 0, "agent:bot")
    with pytest.raises(ValueError):
        L.promote(led, "m1", same, 2, "Moataz Ghani")
    assert L.promote(led, "m1", same, 0, "Moataz Ghani")[1]


def test_reliability_orders_suppliers():
    r, _ = L.reliability(deliveries([("A", 0.95, 0.97, 0), ("B", 0.6, 0.7, 400)]))
    a, b = r
    assert a["penalty_bps"] < b["penalty_bps"] and 0 <= b["penalty_bps"] <= 5000


def test_demand_forecast_integer_and_no_invention():
    c = consumption(["H1"], [("FNB-TOM-KG", 0.4)])
    f, _ = L.demand_forecast(c, [{"hotel_id": "H1", "period": 1, "occupied_rooms": 1000}], periods=2)
    assert len(f) == 1 and isinstance(f[0]["qty"], int) and f[0]["qty"] <= f[0]["qty_p90"]


def test_anomalies():
    an = L.detect_anomalies([{"ref": f"P{i}", "sku": "X", "unit_price_egp": v} for i, v in enumerate(["10", "10.5", "9.8", "10.2", "10.1", "25"])],
                            [{"ref": "I1", "po_total_egp": "1000", "invoice_total_egp": "1040"},
                             {"ref": "I2", "po_total_egp": "1000", "invoice_total_egp": "1080"}])
    assert [(a["kind"], a["ref"]) for a in an] == [("PRICE_OUTLIER", "P5"), ("INVOICE_OVERRUN", "I2")]
