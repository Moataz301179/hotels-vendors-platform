"""hvccp CLI: decide | verify-ledger | evidence | verify-pack | hash | insights | gen | openapi | serve."""
import argparse
import json
import os
import sys


def _load(path):
    from .pipeline import load_jsonl, loads_strict
    if path.endswith(".jsonl"):
        return load_jsonl(path)   # per-line quarantine of malformed / duplicate-key lines
    return loads_strict(open(path, encoding="utf-8").read())   # whole-document JSON: duplicate key => error


def main(argv=None):
    ap = argparse.ArgumentParser(prog="hvccp")
    sub = ap.add_subparsers(dest="cmd", required=True)
    d = sub.add_parser("decide")
    d.add_argument("records")
    d.add_argument("--profile", default=os.path.join(os.path.dirname(__file__), "..", "profiles", "hv_plan_v2.json"))
    d.add_argument("--mode", default="auto", choices=["auto", "exact", "network"])
    d.add_argument("--salt", default="tenant-dev-salt")
    d.add_argument("--data-dir", default=None, help="record into ledger under this dir")
    d.add_argument("--out", default=None)
    v = sub.add_parser("verify-ledger")
    v.add_argument("--data-dir", default="var")
    v.add_argument("--trust-anchor", default=None, help="trusted anchor file (else HVCCP_TRUST_ANCHOR); required")
    v.add_argument("--anchor-dir", default=None)
    v.add_argument("--require-freshness", action="store_true")
    v.add_argument("--ledger-id", default=None, help="expected ledger id (else HVCCP_LEDGER_ID, default hvccp-main)")
    il = sub.add_parser("init-ledger", help="EXPLICIT first-time initialisation (refuses over existing history)")
    il.add_argument("--data-dir", required=True)
    il.add_argument("--anchor-dir", required=True)
    il.add_argument("--signing-key", required=True, help="private key PEM (see --generate-key)")
    il.add_argument("--generate-key", action="store_true", help="create the signing key at --signing-key's directory")
    il.add_argument("--trust-out", required=True, help="where to write the trust anchor (outside data and anchor dirs)")
    il.add_argument("--ledger-id", default="hvccp-main")
    e = sub.add_parser("evidence")
    e.add_argument("artifact_hash")
    e.add_argument("--data-dir", default="var")
    e.add_argument("--tenant", default="cli")
    vp = sub.add_parser("verify-pack")
    vp.add_argument("pack")
    vp.add_argument("--public-key", default=None, help="trusted public key (b64); or use --trust-anchor")
    vp.add_argument("--trust-anchor", default=None)
    h = sub.add_parser("hash")
    h.add_argument("json_file")
    g = sub.add_parser("gen")
    g.add_argument("--hotels", type=int, default=1)
    g.add_argument("--skus", type=int, default=6)
    g.add_argument("--periods", type=int, default=4)
    g.add_argument("--seed", type=int, default=1)
    o = sub.add_parser("openapi")
    o.add_argument("--out", default="openapi.json")
    s = sub.add_parser("serve")
    s.add_argument("--host", default="127.0.0.1")
    s.add_argument("--port", type=int, default=8080)
    a = ap.parse_args(argv)

    if a.cmd == "decide":
        from .engine import run_decision
        from .ledger import record_run
        out = run_decision(_load(a.records), json.load(open(a.profile)), tenant_salt=a.salt, mode=a.mode)
        if a.data_dir:
            from .api import State
            st = State(a.data_dir)
            record_run(st.ledger, out)
            st.save("decisions", "cli", out["artifactHash"], {k: out[k] for k in ("bundle", "quarantine", "signalBundleHash", "artifact", "artifactHash")})
        res = {"status": out["artifact"]["status"], "objective_egp": out["artifact"].get("objective_egp"),
               "certificate": (out["artifact"].get("certificate") or {}).get("verdict"),
               "signalBundleHash": out["signalBundleHash"], "artifactHash": out["artifactHash"], "counts": out["bundle"]["counts"],
               "explanation": out["artifact"]["explanation"]["hotel"]}
        if a.out:
            json.dump({k: out[k] for k in ("bundle", "quarantine", "signalBundleHash", "artifact", "artifactHash")},
                      open(a.out, "w"), ensure_ascii=False, sort_keys=True, default=str, indent=1)
        print(json.dumps(res, ensure_ascii=False, indent=1, default=str))
        return 0 if out["artifact"]["status"] in ("OPTIMAL", "OPTIMAL_WITHIN_GAP", "FEASIBLE_CERTIFIED") else 2
    if a.cmd == "verify-ledger":
        from .api import State
        try:
            st = State(a.data_dir, trust_anchor=a.trust_anchor, anchor_dir=a.anchor_dir, ledger_id=a.ledger_id)
            rep = st.ledger.verify(require_freshness=a.require_freshness)
            print(json.dumps(rep))
            return 0
        except Exception as ex:
            print(json.dumps({"verdict": "REJECTED", "error": str(ex)}))
            return 1
    if a.cmd == "init-ledger":
        from .anchor import AnchorError, FileAnchorBackend, generate_keypair, initialize_ledger
        import datetime as _dt
        try:
            key = generate_keypair(os.path.dirname(os.path.abspath(a.signing_key))) if a.generate_key else a.signing_key
            doc = initialize_ledger(FileAnchorBackend(a.anchor_dir), key, a.ledger_id,
                                    os.path.join(a.data_dir, "ledger.jsonl"), a.trust_out,
                                    _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"))
        except AnchorError as ex:
            print(json.dumps({"initialised": False, "error": str(ex)}))
            return 1
        print(json.dumps({"initialised": True, "trust_anchor": a.trust_out, "signing_key": key,
                          "fingerprints": [k["fingerprint_sha256"] for k in doc["trusted_keys"]], "label": doc["label"]}))
        return 0
    if a.cmd == "evidence":
        from .api import State
        from .integration.evidence import build_pack
        st = State(a.data_dir)
        out = st.load("decisions", a.tenant, a.artifact_hash)
        print(json.dumps(build_pack(out, st.profiles["hv_plan_v2"], st.ledger, st.anchor), ensure_ascii=False, default=str))
        return 0
    if a.cmd == "verify-pack":
        from .integration.evidence import verify_pack
        pack = _load(a.pack)
        if a.trust_anchor:
            from .anchor import TrustAnchor
            try:
                key = TrustAnchor.load(a.trust_anchor).key_for(pack["head_checkpoint"])
            except Exception as ex:
                print(json.dumps({"verdict": "REJECTED", "error": str(ex)}))
                return 1
        elif a.public_key:
            key = a.public_key
        else:
            print(json.dumps({"verdict": "REJECTED", "error": "TRUST_ANCHOR_MISSING: give --trust-anchor or --public-key"}))
            return 1
        r = verify_pack(pack, key)
        print(json.dumps(r, indent=1))
        return 0 if r["verdict"] == "VERIFIED" else 1
    if a.cmd == "hash":
        from .canonical import sha256_hex
        print(sha256_hex(_load(a.json_file)))
        return 0
    if a.cmd == "gen":
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
        from bench.gen import generate
        for r in generate(n_hotels=a.hotels, n_skus=a.skus, T=a.periods, seed=a.seed):
            print(json.dumps(r, ensure_ascii=False, sort_keys=True))
        return 0
    if a.cmd == "openapi":
        from .api import create_app
        from .labinit import lab_state
        import tempfile
        app = create_app(lab_state(tempfile.mkdtemp()))   # throwaway lab state, only to render the schema
        json.dump(app.openapi(), open(a.out, "w"), indent=1, sort_keys=True)
        print(a.out)
        return 0
    if a.cmd == "serve":
        import uvicorn
        from .api import create_app
        uvicorn.run(create_app(), host=a.host, port=a.port)
        return 0


if __name__ == "__main__":
    sys.exit(main())
