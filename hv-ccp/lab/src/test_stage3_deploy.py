"""Stage 3 deploy bundle checks. Static checks of unit/nginx/requirements text, plus TestClient checks of /healthz and /readyz.
NOT verified here: a real uvicorn/systemd/nginx run on a VPS (OPEN)."""
from __future__ import annotations
import json, re, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
DEPLOY = ROOT / "deploy"
ENGINE = ROOT / "grok-solver-package" / "hv-ccp-65f4e1e" / "engine-src"
sys.path.insert(0, str(ENGINE)); sys.path.insert(0, str(DEPLOY)); sys.path.insert(0, str(Path(__file__).resolve().parent))
import pytest
from fastapi.testclient import TestClient


def test_requirements_fully_pinned_with_highs():
    lines = [l.strip() for l in (DEPLOY / "requirements.txt").read_text().splitlines() if l.strip() and not l.startswith("#")]
    assert all(re.fullmatch(r"[A-Za-z0-9_.-]+==[0-9][A-Za-z0-9.]*", l) for l in lines), lines
    names = {l.split("==")[0].lower() for l in lines}
    assert {"highspy", "fastapi", "cryptography", "pydantic", "uvicorn"} <= names
    assert "highspy==1.16.0" in lines


def test_systemd_unit_non_root_restart_localhost_single_worker():
    u = (DEPLOY / "hv-ccp.service").read_text()
    assert re.search(r"^User=hvccp$", u, re.M) and "User=root" not in u
    assert re.search(r"^Restart=always$", u, re.M)
    assert "--host 127.0.0.1" in u and "0.0.0.0" not in u and "--workers 1" in u
    assert re.search(r"^EnvironmentFile=/etc/hv-ccp/hv-ccp.env$", u, re.M)
    assert "NoNewPrivileges=true" in u and "ProtectSystem=strict" in u


def test_nginx_proxies_to_localhost_with_timeouts_and_allowlist():
    n = (DEPLOY / "nginx-hv-ccp.conf").read_text()
    assert "server 127.0.0.1:8765" in n and "proxy_pass http://hvccp_upstream;" in n
    for d in ("proxy_connect_timeout", "proxy_read_timeout", "proxy_send_timeout", "limit_req ", "client_max_body_size", "deny all;"):
        assert d in n, d
    assert re.search(r"^\s*allow \S+;", n, re.M)


def test_env_example_holds_no_secret_values():
    seen = []
    for l in (DEPLOY / "hv-ccp.env.example").read_text().splitlines():
        if l.startswith(("HVCCP_SIGNING_KEY", "HVCCP_TRUST_ANCHOR", "HVCCP_API_KEYS_FILE")):
            assert l.endswith("="), l
            seen.append(l.split("=")[0])
    assert sorted(seen) == ["HVCCP_API_KEYS_FILE", "HVCCP_SIGNING_KEY", "HVCCP_TRUST_ANCHOR"]


@pytest.fixture
def svc(tmp_path, monkeypatch):
    from hvccp.labinit import lab_state
    import hv_ccp_service
    kf = tmp_path / "keys.json"; kf.write_text("{}")
    st = lab_state(str(tmp_path / "lab"), str(kf))
    return hv_ccp_service.build(st), tmp_path


def test_healthz_no_auth_and_existing_auth_intact(svc):
    c = TestClient(svc[0])
    assert c.get("/healthz").json() == {"status": "ok"}
    assert c.get("/v1/health").status_code == 401


def test_readyz_fails_closed_without_key_env_and_leaks_nothing(svc, monkeypatch):
    monkeypatch.delenv("HVCCP_SIGNING_KEY", raising=False); monkeypatch.delenv("HVCCP_TRUST_ANCHOR", raising=False)
    r = TestClient(svc[0]).get("/readyz")
    assert r.status_code == 503 and r.json()["ready"] is False
    assert r.json()["checks"]["signing_key_configured"] is False and r.json()["checks"]["trust_anchor_configured"] is False
    assert all(isinstance(v, bool) for v in r.json()["checks"].values())
    assert str(svc[1]) not in r.text


def test_readyz_ready_when_env_files_exist(svc, monkeypatch):
    app, tmp = svc
    (tmp / "sk").write_text("x"); (tmp / "ta").write_text("x")
    monkeypatch.setenv("HVCCP_SIGNING_KEY", str(tmp / "sk")); monkeypatch.setenv("HVCCP_TRUST_ANCHOR", str(tmp / "ta"))
    r = TestClient(app).get("/readyz")
    assert r.status_code == 200 and r.json() == {"ready": True, "checks": {"solver_pinned": True, "signing_key_configured": True, "trust_anchor_configured": True, "data_dir_writable": True, "ledger_verified": True}}, r.text
    assert str(tmp) not in r.text


def test_service_module_has_no_app_without_serve_env():
    import hv_ccp_service
    assert hv_ccp_service.app is None


def test_bench_runner_smoke_deterministic_across_processes():
    p = subprocess.run([sys.executable, str(DEPLOY / "bench_vps_hostinger.py"), "--hotels", "1", "--skus", "12", "--periods", "3", "--repeats", "2", "--time-limit", "30"],
                       capture_output=True, text=True, timeout=300)
    assert p.returncode == 0, p.stderr[-500:] + p.stdout[-300:]
    out = json.loads(p.stdout)
    assert out["deterministic"] is True and out["violations"] == 0 and out["peak_rss_mb_children_max"] > 0 and len(out["solve_seconds"]) == 2


def test_review_hardening_items_present():
    u = (DEPLOY / "hv-ccp.service").read_text()
    for d in ("UMask=0077", "StateDirectory=hv-ccp", "StartLimitBurst=5", "RestrictSUIDSGID=true", "PrivateDevices=true"):
        assert d in u, d
    n = (DEPLOY / "nginx-hv-ccp.conf").read_text()
    assert "proxy_pass http://hvccp_upstream;" in n and "X-Forwarded-Proto" in n and "server_tokens off;" in n and "TLSv1.2 TLSv1.3" in n


def test_serve_flag_parsed_strictly(monkeypatch):
    import importlib, hv_ccp_service
    monkeypatch.setenv("HVCCP_SERVE", "0")
    assert importlib.reload(hv_ccp_service).app is None
    monkeypatch.delenv("HVCCP_SERVE")
    importlib.reload(hv_ccp_service)


def test_readyz_503_booleans_even_if_handler_breaks(svc):
    app, _ = svc
    app.state.s = None
    r = TestClient(app).get("/readyz")
    assert r.status_code == 503 and r.json()["ready"] is False


def test_bench_rejects_zero_repeats():
    p = subprocess.run([sys.executable, str(DEPLOY / "bench_vps_hostinger.py"), "--repeats", "0"], capture_output=True, text=True, timeout=60)
    assert p.returncode != 0 and "repeats" in p.stderr
