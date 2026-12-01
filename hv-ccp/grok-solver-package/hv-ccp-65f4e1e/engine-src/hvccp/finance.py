"""Finance rules ported from HV (read-only reference, not imported from HV):

- lib/fintech/dual-price-engine.ts: CREDIT price = what the hotel pays on terms;
  CASH price = what the supplier receives in 48h from the licensed funder;
  BUFFER = (credit - cash) / credit. R1 both prices: buffer < 800 bps blocks
  factoring. R2 credit only: convert at 1200 bps and require supplier
  confirmation. R3 cash only: never factors.
- lib/fintech/factoring-gate.ts: facility must be ACTIVE; ETA UUID bound and
  ACCEPTED (checked at invoice time, so CCP awards on the FUNDED route are
  'conditional on ETA clearance'); one invoice factors once.
- lib/fintech/fee-math.ts: transaction fee bps by HotelTier CORE 250 /
  PREMIER 200 / COASTAL 150 (approved-tier-structure); factoring referral 50 bps
  and EGP 5 per document are HYPOTHETICAL; `chargeable` is always false.

All arithmetic is exact integer piastres / basis points.
"""
from decimal import ROUND_FLOOR, ROUND_HALF_EVEN, Decimal

BPS = 10_000
BUFFER_DEFAULT_RATE_BPS = 1_200
BUFFER_BLOCK_THRESHOLD_BPS = 800
TRANSACTION_RATES_BPS = {"CORE": 250, "PREMIER": 200, "COASTAL": 150}
FACTORING_REFERRAL_BPS = 50
DOCUMENT_PROCESSING_PIASTRES = 500
LIABILITY_DISCLAIMER = ("Restaurants for E-Marketing operates strictly as a technical data orchestrator. "
                        "Zero liability for counterparty collection defaults.")


NATIVE_CREDIT_CODE = "HV_NO_NATIVE_CREDIT"


class CreditGateError(ValueError):
    """HV never extends native balance-sheet credit; fail closed."""
    code = NATIVE_CREDIT_CODE


def is_native_funder(funder_id):
    """True when a funding source is HV itself (HV / HV_* / HV-* / NATIVE*), case-insensitive.
    A missing or non-string id is treated as native (fail closed)."""
    if not isinstance(funder_id, str) or not funder_id.strip():
        return True
    f = funder_id.strip().upper()
    return f == "HV" or f.startswith(("HV_", "HV-", "NATIVE"))


# Explicit allowlist of licensed third-party funders (Stage 1). Default INVOLIV is OPEN:
# Mozi + legal confirmation pending. Changes are a logged config action, not a code edit.
import json as _json, time as _time
DEFAULT_ALLOWED_THIRD_PARTY_FUNDERS = frozenset({"INVOLIV"})
ALLOWED_THIRD_PARTY_FUNDERS = set(DEFAULT_ALLOWED_THIRD_PARTY_FUNDERS)
ALLOWLIST_LOG = []  # entries: funder_id, approver, timestamp, action


def _norm(funder_id):
    return funder_id.strip().upper() if isinstance(funder_id, str) else ""


def allowlist_change(action, funder_id, approver, log_path=None, ts=None):
    """Logged config action. action in {"add","remove"}. Requires a named approver.
    Native/empty ids can never be added."""
    f = _norm(funder_id)
    if action not in ("add", "remove") or not f:
        raise ValueError("bad allowlist change")
    if not isinstance(approver, str) or not approver.strip():
        raise ValueError("allowlist change requires approver name")
    if action == "add" and is_native_funder(f):
        raise CreditGateError(f"{NATIVE_CREDIT_CODE}: native funder cannot be allowlisted")
    (ALLOWED_THIRD_PARTY_FUNDERS.add if action == "add" else ALLOWED_THIRD_PARTY_FUNDERS.discard)(f)
    e = {"action": action, "funder_id": f, "approver": approver.strip(),
         "timestamp": ts or _time.strftime("%Y-%m-%dT%H:%M:%SZ", _time.gmtime())}
    ALLOWLIST_LOG.append(e)
    if log_path:
        with open(log_path, "a") as fh:
            fh.write(_json.dumps(e, sort_keys=True) + "\n")
    return e


def credit_gate(funder_id):
    """Allowed only for a funder on the explicit allowlist. Never raises. Empty, native,
    internal and unlisted ids are refused."""
    if is_native_funder(funder_id):
        return {"allowed": False, "available": 0, "reason": NATIVE_CREDIT_CODE}
    if _norm(funder_id) not in ALLOWED_THIRD_PARTY_FUNDERS:
        return {"allowed": False, "available": 0, "reason": "FUNDER_NOT_ALLOWLISTED"}
    return {"allowed": True, "reason": "THIRD_PARTY_FUNDER"}


def assert_credit_allowed(funder_id):
    g = credit_gate(funder_id)
    if not g["allowed"]:
        raise CreditGateError(f"{g['reason']}: funder {funder_id!r}")
    return g


def piastres(egp_str):
    q = Decimal(egp_str) * 100
    if q != q.to_integral_value():
        raise ValueError(f"sub-piastre amount {egp_str}")
    return int(q)


def egp(p):
    """Integer piastres -> canonical decimal string."""
    from .canonical import dec_str
    return dec_str(Decimal(p) / 100)


def resolve_dual_price(credit_p, cash_p, supplier_confirmed_conversion=False):
    """Mirror of resolveDualPrice (integer piastres). Returns dict incl. factorable/blockingGate."""
    if credit_p is None and cash_p is None:
        raise ValueError("EITHER_CREDIT_PRICE_OR_CASH_PRICE_REQUIRED")
    if credit_p is None:
        return {"scenario": "CASH_ONLY", "cash": cash_p, "buffer_bps": None, "factorable": False, "blocking_gate": "CASH_ONLY"}
    if cash_p is None:
        conv = credit_p * (BPS - BUFFER_DEFAULT_RATE_BPS) // BPS
        return {"scenario": "CREDIT_ONLY", "cash": conv, "buffer_bps": BUFFER_DEFAULT_RATE_BPS,
                "factorable": bool(supplier_confirmed_conversion),
                "blocking_gate": "NONE" if supplier_confirmed_conversion else "SUPPLIER_CONFIRMATION_REQUIRED"}
    if cash_p > credit_p:
        raise ValueError("CASH_PRICE_EXCEEDS_CREDIT_PRICE")
    buf = (credit_p - cash_p) * BPS // credit_p if credit_p > 0 else 0
    ok = buf >= BUFFER_BLOCK_THRESHOLD_BPS
    return {"scenario": "BOTH_PRICES", "cash": cash_p, "buffer_bps": buf, "factorable": ok,
            "blocking_gate": "NONE" if ok else "BUFFER_TOO_LOW"}


def pv_piastres(amount_p, delay_days, annual_bps):
    """Present value (hotel view) of paying `amount_p` after `delay_days`, simple
    interest at the hotel's cost of capital; exact Decimal, half-even to piastre."""
    v = Decimal(amount_p) * (1 - Decimal(annual_bps) * Decimal(delay_days) / (Decimal(BPS) * 365))
    return int(v.to_integral_value(ROUND_HALF_EVEN))


def apply_bps(p, bps):
    return p * bps // BPS


def fee_breakdown(invoice_p, hotel_tier, documents=1):
    """Illustrative only: mirrors calculateFullFeeBreakdown; never chargeable."""
    tx = apply_bps(invoice_p, TRANSACTION_RATES_BPS[hotel_tier])
    fr = apply_bps(invoice_p, FACTORING_REFERRAL_BPS)
    doc = DOCUMENT_PROCESSING_PIASTRES * documents
    return {"transaction_fee_egp": egp(tx), "transaction_basis": "approved-tier-structure",
            "factoring_referral_egp": egp(fr), "document_processing_egp": egp(doc), "hypothetical_basis": "hypothetical",
            "illustrative_total_egp": egp(tx + fr + doc), "chargeable": False}


def ceil_div(a, b):
    return -((-a) // b)


def floor_dec(d):
    return int(Decimal(d).to_integral_value(ROUND_FLOOR))
