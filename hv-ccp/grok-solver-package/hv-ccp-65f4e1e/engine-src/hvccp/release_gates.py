"""Release gates (fail closed). Restricted lines (route FUNDED, or TERMS with a restricted
payment-terms length) need (a) an allowlisted third-party funder and (b) a structured, verified,
unexpired ETA record. ETA parts are INTERFACE ONLY, NOT VERIFIED AGAINST ETA (needs credentials).
Endpoint reference: https://sdk.invoicing.eta.gov.eg  GET /api/v1.0/documents/{documentUUID}/details
(exact response fields = OPEN, not checked)."""
import time
from datetime import datetime, timezone
from .finance import credit_gate

ETA_CODE = "FUNDED_REQUIRES_VERIFIED_ETA_TAX_UUID"
FUNDER_CODE = "RESTRICTED_LINE_REQUIRES_ALLOWLISTED_FUNDER"
ETA_VALID_STATUS = "VALID"       # OPEN-PROPOSED: previously "ACCEPTED"; confirm against ETA docs
RESTRICTED_TERMS_DAYS = frozenset({45, 60})  # NET_45 decided; NET_60 OPEN (unconfirmed)
ETA_MAX_AGE_SECONDS = 24 * 3600              # OPEN-PROPOSED expiry window


class ReleaseGateError(RuntimeError):
    def __init__(self, code, detail=None):
        super().__init__(f"{code}: {detail}" if detail else code)
        self.code, self.detail = code, detail


class EtaAdapter:
    """Interface only. Implementations fetch GET /api/v1.0/documents/{uuid}/details and return
    {eta_tax_uuid, eta_validation_status, eta_verified_at}. No live implementation shipped."""
    def details(self, eta_tax_uuid):
        raise NotImplementedError


def _ts(v):
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        return float(v)
    if isinstance(v, str):
        try:
            return datetime.fromisoformat(v.replace("Z", "+00:00")).astimezone(timezone.utc).timestamp()
        except ValueError:
            return None
    return None


def _verified(ev, now=None, max_age=ETA_MAX_AGE_SECONDS):
    if not isinstance(ev, dict):
        return False
    u = ev.get("eta_tax_uuid")
    if not (isinstance(u, str) and u.strip()):
        return False
    if ev.get("eta_verified") is not True or ev.get("eta_validation_status") != ETA_VALID_STATUS:
        return False
    t = _ts(ev.get("eta_verified_at"))
    now = time.time() if now is None else now
    return t is not None and t <= now + 60 and now - t <= max_age


def is_restricted(line):
    r = line.get("route")
    return r == "FUNDED" or (r == "TERMS" and line.get("terms_days") in RESTRICTED_TERMS_DAYS)


def assert_funded_releasable(lines, eta_evidence, hotel_id, period, funder_id=None, now=None):
    """eta_evidence: list of {hotel_id, offer_id, period, eta_tax_uuid, eta_verified,
    eta_validation_status, eta_verified_at}. Raises ReleaseGateError for any restricted line with
    no allowlisted funder (FUNDER_CODE) or no strictly verified, unexpired ETA record (ETA_CODE)."""
    ev = {(e.get("hotel_id"), e.get("offer_id"), e.get("period")): e for e in (eta_evidence or []) if isinstance(e, dict)}
    for ln in lines:
        if not is_restricted(ln):
            continue
        if not credit_gate(funder_id)["allowed"]:
            raise ReleaseGateError(FUNDER_CODE, {"funder_id": funder_id, "offer_id": ln.get("offer_id")})
        if not _verified(ev.get((hotel_id, ln.get("offer_id"), period)), now):
            raise ReleaseGateError(ETA_CODE, {"hotel_id": hotel_id, "offer_id": ln.get("offer_id"), "period": period})
    return True


def verify_with_adapter(adapter, eta_tax_uuid, now=None):
    """Build a structured record from an adapter. Never trusts missing fields."""
    d = adapter.details(eta_tax_uuid) or {}
    st = d.get("eta_validation_status")
    return {"eta_tax_uuid": eta_tax_uuid, "eta_validation_status": st,
            "eta_verified": st == ETA_VALID_STATUS and d.get("eta_tax_uuid") == eta_tax_uuid,
            "eta_verified_at": d.get("eta_verified_at")}
