"""HV Cost Control Plane HTTP API (FastAPI). Standalone; talks to no HV system.

Auth: X-API-Key -> sha256 lookup in HVCCP_API_KEYS_FILE -> {tenant, tier, role, salt}.
Tier scopes come from config/tiers.json; roles: hotel | ops | funder | auditor.
Request bodies are parsed with plain json (floats stay floats) so the gates can reject
them (fail closed); responses carry money as exact decimal strings.
"""
import hashlib
import json
import os
import re
import threading

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.responses import JSONResponse

from . import CCP_VERSION
from .pipeline import DuplicateKeyError, loads_strict
from .anchor import AnchorStore, FileAnchorBackend, TrustAnchor
from .canonical import sha256_hex
from .engine import RELEASABLE, run_decision
from .integration.autonomy import AutonomyGate, Scoreboard
from .integration.evidence import build_pack, verify_pack
from .integration.ghost import anomaly_findings, shadow_findings, to_json
from .integration.outbox import Outbox
from .learning import models as learn
from .ledger import Ledger, LedgerError, record_run, release_extraction
from .release_gates import ReleaseGateError
from .solverkit import PINNED_HIGHS
from .views import funder_view, hotel_view, ops_view
from .contracts import load_profile
from .quantities_v3 import QuantityRefusal

HERE = os.path.dirname(__file__)
TIERS = json.load(open(os.path.join(HERE, "config", "tiers.json")))["tiers"]
PROFILES = {name: os.path.join(HERE, "..", "profiles", name + ".json") for name in ("hv_plan_v2", "hv_plan_v3")}


class State:
    def __init__(self, data_dir=None, keys_file=None, trust_anchor=None, anchor_dir=None, signing_key=None, ledger_id=None):
        """Ledger identity comes ONLY from an explicitly configured trust anchor (HVCCP_TRUST_ANCHOR).
        Nothing here generates keys or initialises a ledger: first-time setup is the separate,
        explicit `hvccp init-ledger` step. Missing/invalid trust configuration fails closed."""
        self.dir = os.path.abspath(data_dir or os.environ.get("HVCCP_DATA_DIR", "var"))
        os.makedirs(self.dir, exist_ok=True)
        adir = os.path.abspath(anchor_dir or os.environ.get("HVCCP_ANCHOR_DIR") or (self.dir.rstrip("/") + ".anchor"))
        kp = signing_key or os.environ.get("HVCCP_SIGNING_KEY")   # writer role only; optional for read-only use
        trust = TrustAnchor.load(trust_anchor or os.environ.get("HVCCP_TRUST_ANCHOR"), forbidden_dirs=(self.dir, adir),
                                 signing_key_path=kp)
        # The ledger id is CONFIGURED, never taken from the trust file (V3: a wrong id => TRUST_ANCHOR_MISMATCH).
        lid = ledger_id or os.environ.get("HVCCP_LEDGER_ID", "hvccp-main")
        self.anchor = AnchorStore(FileAnchorBackend(adir), lid, trust, signing_key_path=kp, ledger_dir=self.dir)
        self.ledger = Ledger(os.path.join(self.dir, "ledger.jsonl"), anchor_store=self.anchor)
        self.outbox = Outbox(self.ledger, os.path.join(self.dir, "outbox.json"))
        self.gate = AutonomyGate(self.ledger)
        kf = keys_file or os.environ.get("HVCCP_API_KEYS_FILE")
        self.keys = json.load(open(kf)) if kf else {}
        self.lock = threading.Lock()
        self.profiles = {k: load_profile(k) for k in PROFILES}

    def path(self, *p):
        return os.path.join(self.dir, *p)

    def save(self, kind, tenant, key, obj):
        d = self.path(kind, tenant)
        os.makedirs(d, exist_ok=True)
        tmp = os.path.join(d, key + ".tmp")
        with open(tmp, "w") as f:
            json.dump(obj, f, ensure_ascii=False, sort_keys=True, default=str)
        os.replace(tmp, os.path.join(d, key + ".json"))

    def load(self, kind, tenant, key):
        if not re.fullmatch(r"[0-9a-zA-Z_\-]{1,80}", key):
            raise HTTPException(400, "bad id")
        p = self.path(kind, tenant, key + ".json")
        if not os.path.exists(p):
            raise HTTPException(404, "not found")
        return json.load(open(p))


def create_app(state=None):
    app = FastAPI(title="HV Cost Control Plane", version=CCP_VERSION,
                  description="Standalone decision engine for HotelsVendors. Recommend/approve-gated; no external writes.")
    app.state.s = state or State()

    def principal(route_path):
        def dep(request: Request, x_api_key: str = Header(default=None)):
            s = request.app.state.s
            if not x_api_key:
                raise HTTPException(401, "missing X-API-Key")
            p = s.keys.get(hashlib.sha256(x_api_key.encode()).hexdigest())
            if p is None:
                raise HTTPException(401, "unknown key")
            tier = TIERS[str(p["tier"])]
            if route_path not in tier["endpoints"]:
                raise HTTPException(403, f"endpoint not in tier {p['tier']} ({tier['name']})")
            return p
        return dep

    async def body(request):
        try:
            return loads_strict(await request.body() or b"{}")
        except DuplicateKeyError:
            raise HTTPException(400, "duplicate JSON key")
        except (json.JSONDecodeError, UnicodeDecodeError):
            raise HTTPException(400, "invalid JSON")

    def need_role(p, *roles):
        if p["role"] not in roles:
            raise HTTPException(403, f"role {p['role']} not allowed")

    @app.get("/v1/health")
    def health(p=Depends(principal("/v1/health"))):
        s = app.state.s
        fresh = None
        try:
            fresh = s.ledger.verify()["freshness"]
            led = "VERIFIED"
        except Exception as e:
            led = "REJECTED: " + str(e)[:120]
        return {"ccp_version": CCP_VERSION, "pinned_solver": PINNED_HIGHS, "ledger": led, "ledger_freshness": fresh,
                "ledger_head": s.ledger.head(), "tenant": p["tenant"], "tier": p["tier"], "role": p["role"]}

    @app.post("/v1/decisions")
    async def decide(request: Request, p=Depends(principal("/v1/decisions"))):
        need_role(p, "ops", "auditor", "hotel")
        b = await body(request)
        s = app.state.s
        prof = s.profiles.get(b.get("profile_id", "hv_plan_v2"))
        if prof is None or not isinstance(b.get("records"), list):
            raise HTTPException(422, "need profile_id in " + ",".join(s.profiles) + " and records[]")
        mode = b.get("mode", "auto")
        if mode == "network" and "network" not in TIERS[str(p["tier"])]["features"]:
            raise HTTPException(403, "network mode requires tier 3+")
        nh = len({r.get("hotel_id") for r in b["records"] if isinstance(r, dict) and r.get("record_type") == "hotel"})
        if nh > TIERS[str(p["tier"])]["max_hotels"]:
            raise HTTPException(403, "hotel count above tier limit")
        if nh > 1 and "network" not in TIERS[str(p["tier"])]["features"]:
            raise HTTPException(403, "multi-hotel plans require tier 3+")
        try:
            out = run_decision(b["records"], prof, tenant_salt=p["salt"], mode=mode,
                               extra_scope={"tenant": p["tenant"], "tier": str(p["tier"])})
        except QuantityRefusal as exc:
            raise HTTPException(422, str(exc)) from exc
        with s.lock:
            record_run(s.ledger, out)
        stored = {k: out[k] for k in ("bundle", "quarantine", "signalBundleHash", "artifact", "artifactHash")}
        s.save("decisions", p["tenant"], out["artifactHash"], stored)
        return _view(p, out)

    def _view(p, out):
        if p["role"] == "hotel":
            return hotel_view(out, p["salt"], p.get("hotel_id"))
        if p["role"] == "funder":
            return funder_view(out)
        return ops_view(out)

    @app.get("/v1/decisions/{id}")
    def get_decision(id: str, p=Depends(principal("/v1/decisions/{id}"))):
        return _view(p, app.state.s.load("decisions", p["tenant"], id))

    @app.post("/v1/insights")
    async def insights(request: Request, p=Depends(principal("/v1/insights"))):
        b = await body(request)
        res = {}
        if b.get("price_history"):
            res["should_cost"], res["should_cost_meta"] = learn.should_cost(b["price_history"])
        if b.get("deliveries"):
            res["reliability"], res["reliability_meta"] = learn.reliability(b["deliveries"])
        if b.get("consumption") and b.get("occupancy_forecast"):
            res["demand"], res["demand_meta"] = learn.demand_forecast(b["consumption"], b["occupancy_forecast"], int(b.get("periods", 4)))
        an = learn.detect_anomalies(b.get("prices", []), b.get("invoices", []))
        res["anomalies"] = an
        if an:
            f = anomaly_findings(p["tenant"], an, b.get("as_of", "2026-11-22T00:00:00Z"))
            for x in f:
                app.state.s.save("ghost", p["tenant"], x["id"], json.loads(to_json(x)))
        return res

    @app.get("/v1/ghost/findings")
    def ghost(p=Depends(principal("/v1/ghost/findings"))):
        d = app.state.s.path("ghost", p["tenant"])
        if not os.path.isdir(d):
            return {"findings": []}
        return {"findings": [json.load(open(os.path.join(d, f))) for f in sorted(os.listdir(d)) if f.endswith(".json")]}

    @app.post("/v1/shadow/score")
    async def shadow(request: Request, p=Depends(principal("/v1/shadow/score"))):
        need_role(p, "ops", "auditor")
        b = await body(request)
        s = app.state.s
        out = s.load("decisions", p["tenant"], b["decision_id"])
        a = out["artifact"]
        cat, actual = b["category"], b.get("actual_cost_p")
        if actual is not None and not isinstance(actual, int):
            raise HTTPException(422, "actual_cost_p must be integer piastres")
        sbp = s.path("shadow", p["tenant"] + ".json")
        sb = Scoreboard()
        if os.path.exists(sbp):
            for k, v in json.load(open(sbp)).items():
                sb.cycles[tuple(k.split("|"))] = v
        sb.record(p["tenant"], cat, a.get("objective_p"), actual, a["status"],
                  (a.get("certificate") or {}).get("verdict"), level=s.gate.level(p["tenant"], cat))
        os.makedirs(os.path.dirname(sbp), exist_ok=True)
        json.dump({"|".join(k): v for k, v in sb.cycles.items()}, open(sbp, "w"))
        if a["status"] == "POSTCHECK_FAILED":
            s.gate.demote(p["tenant"], cat, "on_postcheck_failure")
        f = shadow_findings(p["tenant"], a, out["artifactHash"], actual, b.get("as_of", "2026-11-22T00:00:00Z"))
        for x in f:
            s.save("ghost", p["tenant"], x["id"], json.loads(to_json(x)))
        return {"summary": sb.summary(p["tenant"], cat), "level": s.gate.level(p["tenant"], cat),
                "findings": [json.loads(to_json(x)) for x in f]}

    @app.post("/v1/autonomy/promote")
    async def promote(request: Request, p=Depends(principal("/v1/shadow/score"))):
        need_role(p, "ops")
        b = await body(request)
        s = app.state.s
        sbp = s.path("shadow", p["tenant"] + ".json")
        sb = Scoreboard()
        if os.path.exists(sbp):
            for k, v in json.load(open(sbp)).items():
                sb.cycles[tuple(k.split("|"))] = v
        maxl = TIERS[str(p["tier"])]["max_autonomy"]
        cur = s.gate.level(p["tenant"], b["category"])
        if cur >= maxl:
            raise HTTPException(403, f"tier {p['tier']} caps autonomy at {maxl}")
        try:
            ev = s.gate.promote(p["tenant"], b["category"], sb.summary(p["tenant"], b["category"]), b.get("approver"),
                                b.get("realised_vs_claimed_bps"))
        except ValueError as e:
            raise HTTPException(409, str(e))
        return {"level": ev[0]["payload"]["to"], "event_hash": ev[0]["event_hash"]}

    @app.post("/v1/releases")
    async def release(request: Request, p=Depends(principal("/v1/releases"))):
        need_role(p, "ops")
        b = await body(request)
        s = app.state.s
        s.load("decisions", p["tenant"], b["decision_id"])
        try:
            with s.lock:
                ev, new = release_extraction(s.ledger, b["decision_id"], b.get("approver"))
        except LedgerError as e:
            raise HTTPException(409, str(e))
        return {"released": True, "new": new, "event_hash": ev["event_hash"]}

    @app.post("/v1/outbox")
    async def outbox_create(request: Request, p=Depends(principal("/v1/outbox"))):
        need_role(p, "ops")
        b = await body(request)
        s = app.state.s
        out = s.load("decisions", p["tenant"], b["decision_id"])
        try:
            with s.lock:
                ids = s.outbox.create_intents(out["artifact"], out["artifactHash"], b.get("target_system", "HV_PLATFORM"))
        except LedgerError as e:
            raise HTTPException(409, str(e))
        return {"intent_ids": ids, "status": "PENDING_APPROVAL", "note": "mock outbox; nothing is sent"}

    @app.get("/v1/outbox")
    def outbox_list(p=Depends(principal("/v1/outbox"))):
        need_role(p, "ops", "auditor")
        return {"intents": app.state.s.outbox.list()}

    @app.post("/v1/outbox/{id}/approve")
    async def outbox_approve(id: str, request: Request, p=Depends(principal("/v1/outbox/{id}/approve"))):
        need_role(p, "ops")
        b = await body(request)
        try:
            with app.state.s.lock:
                it = app.state.s.outbox.approve(id, b.get("approver"), eta_evidence=b.get("eta_evidence"), funder_id=b.get("funder_id"))
        except ReleaseGateError as e:
            raise HTTPException(409, str(e))
        except (LedgerError, KeyError) as e:
            raise HTTPException(409, str(e))
        return it

    @app.get("/v1/evidence/{id}")
    def evidence(id: str, p=Depends(principal("/v1/evidence/{id}"))):
        need_role(p, "funder", "auditor", "ops")
        s = app.state.s
        out = s.load("decisions", p["tenant"], id)
        return build_pack(out, s.profiles["hv_plan_v2"], s.ledger, s.anchor)

    @app.post("/v1/evidence/verify")
    async def evidence_verify(request: Request, p=Depends(principal("/v1/evidence/verify"))):
        b = await body(request)
        # Trusted key comes from the configured trust anchor only; a key in the request is ignored.
        try:
            key = app.state.s.anchor.trust.key_for(b["pack"]["head_checkpoint"])
        except Exception as e:
            return {"verdict": "REJECTED", "checks": {"trusted_identity": False}, "error": str(e)[:200]}
        return verify_pack(b["pack"], key)

    @app.post("/v1/verify/hash")
    async def vhash(request: Request, p=Depends(principal("/v1/verify/hash"))):
        b = await body(request)
        try:
            return {"sha256": sha256_hex(b["object"])}
        except (TypeError, ValueError) as e:
            raise HTTPException(422, "not canonicalisable: " + str(e))

    @app.exception_handler(AssertionError)
    async def anon(request, exc):
        return JSONResponse(status_code=500, content={"error": "FAIL_CLOSED", "detail": str(exc)[:200]})

    return app


app = None
if os.environ.get("HVCCP_SERVE"):
    app = create_app()
