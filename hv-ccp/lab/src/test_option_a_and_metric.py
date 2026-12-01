"""Isolated unit checks for Option A scale helper and G0 metric flags."""
from decimal import Decimal
from g0_metric import (
    to_scaled_qty,
    from_scaled_qty,
    compute_delta_quality,
    DEFAULT_SCALE,
    MetricResult,
)


def test_option_a_integer_roundtrip():
    for q in (1, 10, 50, 123):
        s = to_scaled_qty(q, DEFAULT_SCALE)
        assert s == q * DEFAULT_SCALE
        assert from_scaled_qty(s, DEFAULT_SCALE) == Decimal(q)


def test_option_a_fractional_milli():
    s = to_scaled_qty(Decimal("1.5"), DEFAULT_SCALE)
    assert s == 1500
    assert from_scaled_qty(s, DEFAULT_SCALE) == Decimal("1.500")


def test_option_a_no_ceil_loss():
    # 1.234 natural units → 1234 milli; reverse exact at milli precision
    s = to_scaled_qty(Decimal("1.234"), DEFAULT_SCALE)
    assert s == 1234
    assert from_scaled_qty(s, DEFAULT_SCALE) == Decimal("1.234")


def test_g0_pass_stop_thresholds():
    m = MetricResult(
        delta_quality_p=300,
        delta_quality_pct=3.5,
        baseline_spend_p=10000,
        solver_spend_p=7000,
        demand_qty_total=100,
        allocated_qty_total=95,
        coverage_pct=95.0,
        perishable_period_fill_pct=95.0,
        dry_period_fill_pct=95.0,
    )
    assert m.pass_g0 is True
    assert m.stop_g0 is False

    m2 = MetricResult(
        delta_quality_p=50,
        delta_quality_pct=1.0,
        baseline_spend_p=10000,
        solver_spend_p=9000,
        demand_qty_total=100,
        allocated_qty_total=50,
        coverage_pct=50.0,
        perishable_period_fill_pct=50.0,
        dry_period_fill_pct=50.0,
    )
    assert m2.pass_g0 is False
    assert m2.stop_g0 is True


def test_metric_matched_volume():
    demand = [
        {"record_type": "demand", "hotel_id": "H1", "sku": "S1", "period": 1, "qty": 10},
    ]
    allocation = [
        {
            "hotel_id": "H1",
            "sku": "S1",
            "period": 1,
            "qty": 10,
            "hotel_unit_price_p": 80,
        }
    ]
    index = {("S1", 1): 100}
    m = compute_delta_quality(
        demand_records=demand, allocation=allocation, actual_price_index=index
    )
    assert m.delta_quality_p == (100 - 80) * 10
    assert m.coverage_pct == 100.0
    assert abs(m.delta_quality_pct - 20.0) < 1e-9
