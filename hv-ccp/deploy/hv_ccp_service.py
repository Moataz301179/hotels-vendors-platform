"""systemd entry point: `uvicorn hv_ccp_service:app`. Adds /healthz (liveness) and /readyz (readiness) to the engine API.
/healthz and /readyz need no API key and return only booleans, never paths or key material."""
import os
import sys
import time
from pathlib import Path

_ENGINE = os.environ.get("HVCCP_ENGINE_DIR") or str(Path(__file__).resolve().parents[1] / "grok-solver-package" / "hv-ccp-65f4e1e" / "engine-src")
if _ENGINE not in sys.path:
    sys.path.insert(0, _ENGINE)

from fastapi.responses import JSONResponse  # noqa: E402
from hvccp.api import create_app  # noqa: E402
from hvccp.solverkit import PINNED_HIGHS  # noqa: E402


_VERIFY = {"t": 0.0, "ok": False}
_VERIFY_TTL = 30.0   # ledger.verify() is O(ledger size): cache so probes cannot cause load


def build(state=None):
    app = create_app(state)

    @app.get("/healthz")
    def healthz():
        return {"status": "ok"}

    @app.get("/readyz")
    def readyz():
        try:
            return _readyz()
        except Exception:
            return JSONResponse(status_code=503, content={"ready": False, "checks": {}})

    def _readyz():
        s = app.state.s
        checks = {}
        try:
            import highspy
            checks["solver_pinned"] = str(highspy.Highs().version()) == PINNED_HIGHS
        except Exception:
            checks["solver_pinned"] = False
        sk = os.environ.get("HVCCP_SIGNING_KEY")
        checks["signing_key_configured"] = bool(sk and os.path.isfile(sk) and os.access(sk, os.R_OK) and os.path.getsize(sk) > 0)
        ta = os.environ.get("HVCCP_TRUST_ANCHOR")
        checks["trust_anchor_configured"] = bool(ta and os.path.isfile(ta))
        checks["data_dir_writable"] = os.access(s.dir, os.W_OK)
        if time.monotonic() - _VERIFY["t"] > _VERIFY_TTL or not _VERIFY["ok"]:
            try:
                s.ledger.verify()
                _VERIFY["ok"] = True
            except Exception:
                _VERIFY["ok"] = False
            _VERIFY["t"] = time.monotonic()
        checks["ledger_verified"] = _VERIFY["ok"]
        ok = all(checks.values())
        return JSONResponse(status_code=200 if ok else 503, content={"ready": ok, "checks": checks})

    return app


app = build() if os.environ.get("HVCCP_SERVE", "").strip().lower() in ("1", "true", "yes") else None
