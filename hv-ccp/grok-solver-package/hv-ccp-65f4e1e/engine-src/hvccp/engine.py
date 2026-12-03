"""Decision orchestration: raw records -> gates -> bundle -> blockers -> solver
(exact single-hotel MILP, or network decomposition) -> independent certificate
-> plain-language explanation -> hashed artifact.

The solver decides. Agents (executor/validator) only prepare and check inputs.
"""
from collections import defaultdict
from decimal import Decimal

from . import CCP_VERSION
from .canonical import dec_str, sha256_hex
from .contracts import load_profile
from .finance import egp
from .gates import anon_supplier_key
from .models import plan as planmod
from .pipeline import build_bundle
from .problem import build_problem, pay_period
from .solverkit import check_pin, solver_meta
from .validator.certify import certify
from .validator.explain import explain_funder, explain_hotel

RELEASABLE = ("OPTIMAL", "OPTIMAL_WITHIN_GAP", "FEASIBLE_CERTIFIED")


def model_versions(admitted):
    mv = set()
    for r in admitted:
        if "model_version" in r:
            mv.add(r["model_version"])
    return sorted(mv)


def network_subproblem_gap(profile):
    gap = str(profile.get("network", {}).get("subproblem_gap", "0"))
    return gap


def _is_exact_subproblem_gap(gap):
    return str(gap) == "0"


def run_decision(raw_records, profile, tenant_salt="tenant-dev-salt", mode="auto", network_iterations=8,
                 workers=4, time_limit=None, ai_validator="default", extra_scope=None):
    profile_id = profile.get('profile_id') or profile.get('profileId')
    if "pinned_solver" not in profile:
        if profile_id:
            try:
                profile = load_profile(profile_id)
            except Exception:
                pass
        if "pinned_solver" not in profile:
            model = profile.get('model')
            if model == 'plan_v3':
                profile = load_profile('hv_plan_v3')
            elif model == 'plan_v2' or profile.get('profileVersion', '').startswith('2'):
                profile = load_profile('hv_plan_v2')
    check_pin(profile["pinned_solver"]["version"])
    if profile.get('model') == 'plan_v3':
        from .quantities_v3 import run_v3
        return run_v3(raw_records, profile, tenant_salt=tenant_salt, mode=mode,
                      network_iterations=network_iterations, workers=workers,
                      time_limit=time_limit, ai_validator=ai_validator, extra_scope=extra_scope)
    if ai_validator == "default":
        from .validator.ai_validator import RulesValidator
        ai_validator = RulesValidator()
    bundle0, quarantined, _ = build_bundle(raw_records, profile, ai_validator=ai_validator)
    mvs = model_versions(bundle0["admitted"])
    extra = {"modelVersions": mvs, "aiValidator": ai_validator.name if ai_validator else None, **(extra_scope or {})}
    bundle, quarantined, sbh = build_bundle(raw_records, profile, extra=extra, ai_validator=ai_validator)
    adm = bundle["admitted"]
    P = build_problem(adm, profile)
    meta = solver_meta(profile["solver_options"])
    base = {"schema": "ccp.artifact/2", "ccp_version": CCP_VERSION, "signalBundleHash": sbh,
            "profileVersion": profile["profileVersion"], "solverSemVer": profile["solverSemVer"],
            "modelVersions": mvs, "solver": meta}
    result = _decide(P, profile, adm, tenant_salt, mode, network_iterations, workers, time_limit)
    artifact = {**base, **result}
    artifact["explanation"] = {"hotel": explain_hotel(artifact), "funder": explain_funder(artifact)}
    return {"bundle": bundle, "quarantine": quarantined, "signalBundleHash": sbh, "problem": P,
            "artifact": artifact, "artifactHash": sha256_hex(artifact)}


def _decide(P, profile, adm, salt, mode, iters, workers, time_limit):
    if P.blockers:
        return {"status": "BLOCKED", "allocation": [], "objective_egp": None,
                "diagnostics": {"blockers": P.blockers, "notes": P.notes}}
    nh = len({h for (h, k) in P.demand})
    if mode == "auto":
        mode = "exact" if nh <= profile["policy"].get("exact_max_hotels", 1) else "network"
    if mode == "exact":
        sub_gap = network_subproblem_gap(profile)
        exact_sub = _is_exact_subproblem_gap(sub_gap)
        out = planmod.solve_decision(P, profile, time_limit=time_limit)
        r = out["stage1"]
        if r.status != "OPTIMAL":
            diag = {"highs_model_status": r.raw, "notes": P.notes}
            if r.status == "MODEL_EMPTY":
                # Phase-B D5: no usable offer column (e.g. every quote has zero capacity). Diagnose instead
                # of returning a bare solver status: if demand needs relaxing, it is INFEASIBLE.
                el = planmod.elastic_diagnostics(P, profile)
                if any(st_["required_relaxation"] for st_ in el.get("stages", [])):
                    diag["elastic_relaxation"] = el
                    diag["diagnosis"] = "NO_USABLE_OFFER_CAPACITY"
                    diag["blockers"] = [{"code": "BLK_INFEASIBLE_REQUIRES_RELAXATION", "requires": "named human approval"}]
                    return {"status": "INFEASIBLE", "allocation": [], "objective_egp": None, "diagnostics": diag}
            if r.status in ("INFEASIBLE", "INFEASIBLE_OR_UNBOUNDED"):
                diag["elastic_relaxation"] = planmod.elastic_diagnostics(P, profile)
                diag["blockers"] = [{"code": "BLK_INFEASIBLE_REQUIRES_RELAXATION", "requires": "named human approval"}]
            return {"status": "INFEASIBLE" if r.status.startswith("INFEASIBLE") else r.status,
                    "allocation": [], "objective_egp": None, "diagnostics": diag}
        if out["violations"]:
            return {"status": "POSTCHECK_FAILED", "allocation": [], "objective_egp": None,
                    "diagnostics": {"violations": out["violations"][:20]}}
        if out.get("shortage"):  # fail closed: a plan with unfilled units is reported, never certified or released
            return {"status": "SHORTAGE", "allocation": [], "objective_egp": None,
                    "diagnostics": {"shortage": [{"hotel_id": k[0], "sku": k[1], "period": k[2], "units": u} for k, u in out["shortage"]],
                                    "shortage_penalty_p": out["shortage_penalty_p"], "notes": P.notes,
                                    "blockers": [{"code": "BLK_SHORTAGE_REQUIRES_RELAXATION", "requires": "named human approval"}]}}
        alloc, drops = planmod.extract(P, out["model"], out["X"], out["Y"], out["xi"])
        obj = out["objective_p"]
        bound = int(-(-r.bound // 1)) if r.bound is not None else None
        bound = min(bound, obj) if bound is not None else None
        gap_tol = Decimal(profile["solver_options"].get("mip_rel_gap", "0"))
        status = "OPTIMAL" if gap_tol == 0 else "OPTIMAL_WITHIN_GAP"
        diag = {"tie_break": out["tie_break"], "nodes": r.nodes, "notes": P.notes, "method": "monolithic_exact",
                "subproblem_gap": sub_gap, "exact_subproblems": exact_sub}
    else:
        from .models.network import solve_network
        sub_gap = network_subproblem_gap(profile)
        exact_sub = _is_exact_subproblem_gap(sub_gap)
        res = solve_network(P, profile, iterations=iters, workers=workers, sub_gap=sub_gap)
        if res["status"] != "FEASIBLE":
            diag = {"network": _hashable({k: v for k, v in res.items()
                                          if k not in ("solution", "wall_s", "cpu_s")}), "notes": P.notes,
                    "subproblem_gap": sub_gap, "exact_subproblems": exact_sub}
            return {"status": "NO_PRIMAL", "allocation": [], "objective_egp": None, "diagnostics": diag}
        alloc = []
        for (h, i, t), q in sorted(res["solution"].items()):
            op = P.options[i]
            alloc.append({"hotel_id": h, "offer_id": op.offer, "supplier_ref": op.supplier, "sku": op.sku,
                          "category": op.category, "period": t, "tier_min_qty": op.tier, "route": op.route, "qty": q,
                          "hotel_unit_price_p": op.price_p, "supplier_unit_receipt_p": op.supplier_cash_p,
                          "pay_delay_days": op.pay_delay_days, "pay_period": pay_period(t, op.pay_delay_days, P.period_days),
                          "conditional_on_eta_clearance": op.route == "FUNDED"})
        alloc.sort(key=lambda a: (a["hotel_id"], a["sku"], a["period"], a["offer_id"], a["tier_min_qty"], a["route"]))
        drops = [{"supplier_ref": s, "zone": z, "period": t} for (s, z, t) in res["drops"]]
        obj, bound = res["objective_p"], min(res["lower_bound_p"], res["objective_p"])
        tol = Decimal(profile["policy"]["network_decision_gap_tolerance"])
        status = "FEASIBLE_CERTIFIED" if Decimal(obj - bound) / Decimal(max(obj, 1)) <= tol else "GAP_EXCEEDS_TOLERANCE"
        diag = {"method": "lagrangian_decomposition", "iterations": res["iterations"], "rounds": res["rounds"],
                "lagrangian_history": res["history"], "notes": P.notes, "subproblem_gap": sub_gap,
                "exact_subproblems": exact_sub}
    cert = certify(adm, profile["policy"], alloc, drops, obj, bound)
    if not exact_sub:
        diag["exploratory"] = True
        diag["certificate_suppressed"] = cert
        return {"status": "EXPLORATORY_NON_CERTIFIED", "allocation": [], "objective_egp": None,
                "objective_p": obj, "certificate": None, "exploratory": True, "diagnostics": diag}
    if cert["verdict"] != "PASS":
        return {"status": "POSTCHECK_FAILED", "allocation": [], "objective_egp": None,
                "certificate": cert, "diagnostics": diag}
    out_alloc = []
    for a in alloc:
        line = {**a, "supplier_key": anon_supplier_key(salt, a["supplier_ref"]),
                "line_total_p": a["hotel_unit_price_p"] * a["qty"],
                "supplier_receipt_total_p": a["supplier_unit_receipt_p"] * a["qty"]}
        line["unit_price_egp"] = egp(a["hotel_unit_price_p"])
        line["line_total_egp"] = egp(line["line_total_p"])
        out_alloc.append(line)
    spend = sum(a["line_total_p"] for a in out_alloc)
    return {"status": status, "allocation": out_alloc, "drops": drops, "objective_p": obj,
            "objective_egp": egp(obj), "nominal_spend_egp": egp(spend), "certificate": cert,
            "savings": savings(P, out_alloc), "diagnostics": diag}


def savings(P, alloc):
    """Pre-spend savings vs the frozen should-cost forecast (p50). Claimed, not realised."""
    tot, n, missing = 0, 0, 0
    for a in alloc:
        cl = P.hotels[a["hotel_id"]]["cluster"]
        f = P.forecasts.get((a["sku"], cl))
        if f is None or f.get("insufficient_history") or "p50_egp" not in f:
            missing += 1
            continue
        base = int(Decimal(f["p50_egp"]) * 100)
        tot += (base - a["hotel_unit_price_p"]) * a["qty"]
        n += 1
    if n == 0:
        return {"status": "insufficient history", "lines_without_baseline": missing, "vs_should_cost_p": None}
    return {"status": "claimed_not_realised", "vs_should_cost_p": tot, "vs_should_cost_egp": egp(tot),
            "lines_with_baseline": n, "lines_without_baseline": missing}


def _hashable(v):
    """Artifacts are hashed: drop nothing silently, but render any float as a fixed string
    (timings are excluded by the caller because they would break determinism)."""
    if isinstance(v, float):
        return format(v, ".6f")
    if isinstance(v, dict):
        return {str(k): _hashable(x) for k, x in v.items()}
    if isinstance(v, (list, tuple)):
        return [_hashable(x) for x in v]
    return v
