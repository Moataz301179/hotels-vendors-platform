"""3-line executive approval summary for Hotel GM / approvers.

1. Basket cost vs baseline (EGP / %)
2. TERMS / FUNDED / CASH split
3. Blocked / exception SKUs only

Backed by full certificate + audit; never replaces the certificate.
Not a billing figure.
"""
from __future__ import annotations

from typing import Any


def build_executive_summary(
    *,
    metric: dict[str, Any],
    routes: dict[str, int],
    drops: list | None = None,
    blocked_skus: list[str] | None = None,
    certificate_verdict: str | None = None,
    status: str | None = None,
) -> dict:
    baseline_egp = (metric.get("baseline_spend_p") or 0) / 100.0
    solver_egp = (metric.get("solver_spend_p") or 0) / 100.0
    pct = metric.get("delta_quality_pct")
    pct_s = f"{pct:.2f}%" if pct is not None else "n/a"

    line1 = (
        f"Basket vs same-period baseline: solver {solver_egp:,.2f} EGP "
        f"on allocated volume; quality delta {pct_s} "
        f"(baseline ref {baseline_egp:,.2f} EGP). Not a billable saving."
    )
    total_routes = sum(routes.values()) or 1
    parts = [f"{k} {v} ({100.0 * v / total_routes:.0f}%)" for k, v in sorted(routes.items())]
    line2 = "Route mix: " + (", ".join(parts) if parts else "none")

    blocked = blocked_skus or []
    drop_n = len(drops or [])
    if blocked or drop_n:
        line3 = f"Exceptions: blocked_skus={blocked[:12]}{'…' if len(blocked) > 12 else []}; capacity/offer drops={drop_n}"
    else:
        line3 = "Exceptions: none flagged in this shadow run"

    return {
        "lines": [line1, line2, line3],
        "certificate_verdict": certificate_verdict,
        "status": status,
        "coverage_pct": metric.get("coverage_pct"),
        "pass_g0": metric.get("pass_g0"),
        "stop_g0": metric.get("stop_g0"),
        "disclaimer": (
            "Shadow / lab summary only. Requires onboarding approver before any commitment. "
            "Full certificate and audit log are authoritative."
        ),
    }
