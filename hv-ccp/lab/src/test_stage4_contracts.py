import json, pathlib, re, shutil, subprocess

ROOT = pathlib.Path(__file__).resolve().parents[2]
C = ROOT / "contracts"
P = ROOT / "prisma" / "hv_ccp_additions.prisma"


def _spec():
    return json.loads((C / "hovin_sync_spec.json").read_text())


def test_prisma_models_and_funder_restricted():
    t = P.read_text()
    for m in ("model SolverRun", "model QuarantinedLine", "enum HvCcpQuarantineReason", "enum HvCcpSolverRunMode", "enum HvCcpCertificateVerdict"):
        assert m in t
    assert re.search(r"enum HvCcpFunderTag \{\s*INVOLIV\s*\}", t)
    assert re.search(r"enum HvCcpPaymentTerms \{\s*NET_45\s*NET_60\s*\}", t)
    for f in ("etaTaxUuid", "etaVerifiedAt", "funderTag", "approvedBy", "summarySha256"):
        assert f in t
    assert "Float" not in t and "Decimal" not in t


def test_prisma_balanced_braces_and_no_existing_model_redefined():
    t = P.read_text()
    assert t.count("{") == t.count("}")
    for existing in ("model Order ", "model Hotel ", "model Supplier ", "model User "):
        assert existing not in t


def test_sql_constraints_present():
    s = (C / "hv_ccp_constraints.sql").read_text()
    assert "hv_ccp_funded_requires_verified_eta" in s and "INVOLIV" in s
    assert "hv_ccp_approval_all_or_none" in s and "summaryShownAt" in s


def test_spec_triggers_and_funded_gate():
    s = _spec()
    q = s["quote_refresh_triggers"]
    assert (q["fnb_perishable"]["max_age_hours_min"], q["fnb_perishable"]["max_age_hours_max"]) == (24, 48)
    assert q["fnb_perishable"]["default_max_age_hours"] == 24
    assert q["dry_goods_housekeeping"]["max_age_days"] == 14
    assert "etaVerified == true" in s["funded_acceptance"]["rule"] and "INVOLIV" in s["funded_acceptance"]["rule"]
    assert s["payment_terms_allowed"] == ["NET_45", "NET_60"]
    assert s["export_approved_po_gate"]["on_any_failure"].startswith("fail closed")


def test_spec_milli_unit_rules_no_rounding():
    g = _spec()["offline_grn_unit_rules"]
    assert g["integer_only"] is True and "/ 1000" in g["milli_to_display"]
    assert "round" in g["display_to_milli"] and "no rounding" in g["display_to_milli"]
    assert "UNIT_MISMATCH" in g["on_reject"]
    assert "UNIT_MISMATCH" in _spec()["quarantine_reasons"]


def test_bridge_ts_has_required_guards():
    t = (C / "nextjs_ccp_bridge.ts").read_text()
    for tok in ("orgId", "hotelId", "approvedBy", "summaryShownAt", "authorizeExport", "export_approved_po", "AuthorizedExport", "RUN_MISMATCH", "SUMMARY_HASH_MISMATCH"):
        assert tok in t, tok
    assert "fetch(" not in t


def test_bridge_ts_behaviour_with_node():
    node = shutil.which("node")
    if not node:
        import pytest; pytest.skip("node not available")
    js = r'''
import("%s").then(m=>{
 const c={sub:"u1",orgId:"o",hotelId:"h",exp:9999999999};
 const lines=["a","b","c"], sum={lines,certificate_verdict:"PASS",status:null};
 const h=m.summaryHash(lines);
 const ap={approvedBy:"u1",approvedAt:"2026-01-02T00:00:00Z",summaryShownAt:"2026-01-01T00:00:00Z",summarySha256:h,solverRunId:"r1"};
 const out={};
 out.scope_bad=m.requireScope(c,{orgId:"o",hotelId:"x"}).error;
 out.scope_num=m.requireScope({...c,sub:5},{orgId:"o",hotelId:"h"}).error;
 out.ok=m.authorizeExport(c,sum,ap,"r1",true).ok;
 out.run=m.authorizeExport(c,sum,ap,"r2",true).error;
 out.hash=m.authorizeExport(c,sum,{...ap,summarySha256:"x"},"r1",true).error;
 out.nan=m.authorizeExport(c,sum,{...ap,summaryShownAt:"nope"},"r1",true).error;
 out.order=m.authorizeExport(c,sum,{...ap,summaryShownAt:"2026-02-01T00:00:00Z"},"r1",true).error;
 out.sys=m.authorizeExport({...c,sub:"system"},sum,{...ap,approvedBy:"system"},"r1",true).error;
 out.unverified=m.authorizeExport(c,sum,ap,"r1",false).error;
 out.cert=m.authorizeExport(c,{...sum,certificate_verdict:"FAIL"},ap,"r1",true).error;
 console.log(JSON.stringify(out));
})''' % str(C / "nextjs_ccp_bridge.ts").replace("\\", "/")
    tmp = ROOT / "_t_bridge.mjs"
    tmp.write_text(js)
    try:
        r = subprocess.run([node, "--experimental-strip-types", "--no-warnings", str(tmp)], capture_output=True, text=True, timeout=60)
    finally:
        tmp.unlink()
    out = json.loads(r.stdout.strip().splitlines()[-1])
    assert out == {"scope_bad": "HOTEL_MISMATCH", "scope_num": "MISSING_CLAIMS", "ok": True, "run": "RUN_MISMATCH",
                   "hash": "SUMMARY_HASH_MISMATCH", "nan": "BAD_TIMESTAMP", "order": "SUMMARY_NOT_SHOWN",
                   "sys": "NO_HUMAN_APPROVER", "unverified": "NO_HUMAN_APPROVER", "cert": "CERT_NOT_PASS"}, out


def test_executive_summary_is_three_lines():
    import executive_summary as es
    out = es.build_executive_summary(metric={"baseline_spend_p": 1000, "solver_spend_p": 900, "delta_quality_pct": 1.0}, routes={"TERMS": 1})
    assert len(out["lines"]) == 3
