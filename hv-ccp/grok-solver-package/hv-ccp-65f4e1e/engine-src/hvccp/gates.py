"""Normalisation + 3-gate fail-closed validation + quarantine.

Order-independence: gate 1/2 are per-record; gate 3 operates on the multiset of
gate-2 survivors grouped by natural key, and every output list is sorted by a
content hash, so any permutation of input records yields identical outputs.
"""
import re
from datetime import datetime
from decimal import Decimal, InvalidOperation

from .canonical import dec_str, sha256_hex
from .reasons import ALL_CODES

DEC_RE = re.compile(r"^-?(0|[1-9][0-9]*)(\.[0-9]+)?$")
TS_RE = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$")
SAFE_INT = 2 ** 53 - 1   # JCS/IEEE-754 exact range; also the HiGHS (double) exact-integer range


class MalformedLine(dict):
    """Sentinel produced by the loader for one bad input line; gate 1 quarantines it."""


def _valid_ts(v):
    if not (isinstance(v, str) and TS_RE.match(v)):
        return False
    try:
        datetime.strptime(v, "%Y-%m-%dT%H:%M:%SZ")
        return True
    except ValueError:
        return False


def _q(raw, gate, code, field, detail):
    assert code in ALL_CODES and ALL_CODES[code][0] == gate, code
    rec = {"gate": gate, "reason_code": code, "field": field, "detail": detail,
           "record_hash": _safe_hash(raw), "raw": _safe_raw(raw)}
    rec["quarantine_id"] = sha256_hex({k: rec[k] for k in ("gate", "reason_code", "field", "record_hash")})
    return rec


def _safe_raw(raw):
    """Quarantine keeps the evidence; floats are stringified with a marker so the
    record stays hashable (repr is exact for Python floats)."""
    if isinstance(raw, float):
        return {"$float": repr(raw)}
    if isinstance(raw, int) and not isinstance(raw, bool) and abs(raw) > SAFE_INT:
        return {"$int": str(raw)}
    if isinstance(raw, dict):
        return {str(k): _safe_raw(v) for k, v in raw.items()}
    if isinstance(raw, list):
        return [_safe_raw(x) for x in raw]
    return raw


def _safe_hash(raw):
    return sha256_hex(_safe_raw(raw))


def gate1(raw, profile):
    if isinstance(raw, MalformedLine):
        return None, _q(dict(raw), 1, raw["code"], None, f"line {raw['line']}")
    if not isinstance(raw, dict):
        return None, _q(raw, 1, "G1_NOT_OBJECT", None, type(raw).__name__)
    rt = raw.get("record_type")
    spec = profile["record_types"].get(rt) if isinstance(rt, str) else None
    if spec is None:
        return None, _q(raw, 1, "G1_UNKNOWN_RECORD_TYPE", "record_type", repr(rt))
    fields = spec["fields"]
    for f in sorted(set(raw) - set(fields) - {"record_type"}):
        return None, _q(raw, 1, "G1_UNEXPECTED_FIELD", f, "not in profile")
    for f in sorted(fields):
        fs = fields[f]
        if not fs.get("required", True):
            continue
        if f not in raw:
            return None, _q(raw, 1, "G1_MISSING_REQUIRED", f, "absent")
        if raw[f] is None:
            return None, _q(raw, 1, "G1_NULL_REQUIRED", f, "null")
        if isinstance(raw[f], str) and raw[f].strip() == "":
            return None, _q(raw, 1, "G1_EMPTY_REQUIRED", f, "empty")
    for group in spec.get("any_of", []):  # at least one of these optional fields must be present & non-null
        if not any(raw.get(f) is not None for f in group):
            return None, _q(raw, 1, "G1_MISSING_REQUIRED", "|".join(group), "none of any_of present")
    return raw, None


def _coerce(v, fs):
    t = fs["type"]
    if t in ("decimal", "int"):
        if isinstance(v, bool):
            return None, "G2_BOOL_NOT_NUMBER"
        if isinstance(v, float):
            return None, "G2_FLOAT_NOT_ALLOWED"
        if isinstance(v, int) and abs(v) > SAFE_INT:
            return None, "G2_INT_OUT_OF_SAFE_RANGE"
    if t == "decimal":
        if isinstance(v, int):
            d = Decimal(v)
        elif isinstance(v, str) and DEC_RE.match(v):
            try:
                d = Decimal(v)
            except InvalidOperation:
                return None, "G2_BAD_DECIMAL"
        else:
            return None, "G2_BAD_DECIMAL"
        scale = fs.get("scale")
        if scale is not None and d != 0 and -d.normalize().as_tuple().exponent > scale:
            return None, "G2_TOO_MANY_DECIMALS"
        if abs(d) * 100 > SAFE_INT:   # money is carried in integer piastres
            return None, "G2_INT_OUT_OF_SAFE_RANGE"
        return d, None
    if t == "int":
        if isinstance(v, int):
            return v, None
        return None, "G2_BAD_INT"   # Phase-B: "12" is not 12; strings are never coerced
    if t == "string":
        return (v, None) if isinstance(v, str) else (None, "G2_BAD_STRING")
    if t == "bool":
        return (v, None) if isinstance(v, bool) else (None, "G2_BAD_BOOL")
    if t == "enum":
        return (v, None) if isinstance(v, str) and v in fs["values"] else (None, "G2_BAD_ENUM")
    if t == "datetime":
        return (v, None) if _valid_ts(v) else (None, "G2_BAD_DATETIME")
    raise ValueError(f"profile error: unknown type {t}")


def gate2(raw, profile):
    spec = profile["record_types"][raw["record_type"]]
    out = {"record_type": raw["record_type"]}
    for f in sorted(spec["fields"]):
        fs = spec["fields"][f]
        if f not in raw:  # optional & absent: stays absent, never defaulted
            continue
        v, err = _coerce(raw[f], fs)
        if err:
            return None, _q(raw, 2, err, f, repr(raw[f]))
        if "min" in fs and v < Decimal(fs["min"]):
            return None, _q(raw, 2, "G2_BELOW_MIN", f, f"{v} < {fs['min']}")
        if "max" in fs and v > Decimal(fs["max"]):
            return None, _q(raw, 2, "G2_ABOVE_MAX", f, f"{v} > {fs['max']}")
        out[f] = dec_str(v) if fs["type"] == "decimal" else v
    for rule in spec.get("checks", []):  # declarative cross-field checks
        if rule["kind"] == "lte" and rule["a"] in out and rule["b"] in out:
            if Decimal(out[rule["a"]]) > Decimal(out[rule["b"]]):
                return None, _q(raw, 2, rule["code"], rule["a"], f"{out[rule['a']]} > {out[rule['b']]}")
    return out, None


def gate3(records, raws, profile):
    """records: list of normalised gate-2 survivors, raws: their raw originals."""
    admitted, quarantined = [], []
    wm = profile.get("watermark")
    groups = {}
    for rec, raw in zip(records, raws):
        spec = profile["record_types"][rec["record_type"]]
        if wm and "observed_at" in rec and rec["observed_at"] < wm:
            quarantined.append(_q(raw, 3, "G3_STALE_WATERMARK", "observed_at", f"{rec['observed_at']} < {wm}"))
            continue
        key = (rec["record_type"],) + tuple(rec[k] for k in spec["key"])
        groups.setdefault(key, []).append((rec, raw))
    for key in groups:
        # sort by raw hash so the admitted/quarantined split is order-independent
        members = sorted(groups[key], key=lambda m: _safe_hash(m[1]))
        hashes = {sha256_hex(r) for r, _ in members}
        if len(hashes) > 1:
            for _, raw in members:
                quarantined.append(_q(raw, 3, "G3_CONFLICTING_DUPLICATE", "|".join(map(str, key)),
                                      f"{len(hashes)} distinct versions"))
        else:
            admitted.append(members[0][0])
            for _, raw in members[1:]:
                quarantined.append(_q(raw, 3, "G3_EXACT_DUPLICATE", "|".join(map(str, key)), "dup"))
    return admitted, quarantined


def _plain(r):
    return {k: (dec_str(v) if isinstance(v, Decimal) else v) for k, v in r.items()}


def run_gates(raw_records, profile, ai_validator=None):
    survivors, raws, quarantined = [], [], []
    for raw in raw_records:
        r1, q = gate1(raw, profile)
        if q:
            quarantined.append(q)
            continue
        r2, q = gate2(r1, profile)
        if q:
            quarantined.append(q)
            continue
        survivors.append(r2)
        raws.append(raw)
    adm, q3 = gate3(survivors, raws, profile)
    quarantined += q3
    if ai_validator is not None:  # can only remove (quarantine), never admit or edit
        adm.sort(key=sha256_hex)
        flagged = {}
        for (i, field, detail) in ai_validator.validate(adm):
            flagged.setdefault(i, (field, detail))
        for i in sorted(flagged):
            field, detail = flagged[i]
            q = _q(_plain(adm[i]), 3, "G3_AI_VALIDATOR_FLAG", field, detail)
            q["validator"] = ai_validator.name
            quarantined.append(q)
        adm = [r for i, r in enumerate(adm) if i not in flagged]
    if len(adm) + len(quarantined) != len(raw_records):
        raise AssertionError("count parity violated")  # fail closed, never continue
    adm.sort(key=sha256_hex)
    quarantined.sort(key=lambda q: (q["quarantine_id"], q["record_hash"]))
    seen = {}
    for q in quarantined:  # identical raw duplicates get a stable ordinal
        q["occurrence"] = seen.get(q["quarantine_id"], 0)
        seen[q["quarantine_id"]] = q["occurrence"] + 1
    return adm, quarantined


# ---------------------------------------------------------------------------
# Hotel-visible quarantine view (fixes D3-F5): supplier identity never leaks.
# Banned keys mirror HV lib/procurement/solver/matrix.ts SOLVER_B2_BANNED_FIELDS
# plus the CCP's own supplier-identity fields.
# ---------------------------------------------------------------------------
BANNED_HOTEL_VISIBLE = frozenset({
    "supplierName", "supplierLegalName", "supplierTaxId", "etaUuid", "etaTaxId", "sourceUrl",
    "hotelName", "hotelTaxId", "name", "legalName", "taxId",
    "supplier_name", "supplier_legal_name", "supplier_tax_id", "supplier_phone", "supplier_email",
    "vendor_name", "CardName", "SupplierName", "Supplier", "CardCode", "supplier_no",
})
SUPPLIER_KEY_FIELDS = ("supplier_ref", "supplierId", "supplier_id")


class AnonymityError(AssertionError):
    pass


def anon_supplier_key(tenant_salt: str, supplier_ref: str) -> str:
    """Stable per-tenant anonymous key (HV uses cuid supplier keys; this is a salted digest)."""
    return "SUP-" + sha256_hex({"salt": tenant_salt, "s": supplier_ref})[:16]


def _redact(v, salt):
    if isinstance(v, dict):
        out = {}
        for k, x in v.items():
            if k in BANNED_HOTEL_VISIBLE:
                out[k] = "[REDACTED]"
            elif k in SUPPLIER_KEY_FIELDS and isinstance(x, str):
                out[k] = anon_supplier_key(salt, x)
            else:
                out[k] = _redact(x, salt)
        return out
    if isinstance(v, list):
        return [_redact(x, salt) for x in v]
    return v


def hotel_visible_quarantine(quarantined, tenant_salt):
    """Role-scoped view: reason codes and evidence shape stay, supplier identity goes."""
    view = [{k: (_redact(q[k], tenant_salt) if k == "raw" else q[k])
             for k in ("quarantine_id", "occurrence", "gate", "reason_code", "field", "detail", "raw")}
            for q in quarantined]
    for q, orig in zip(view, quarantined):  # 'field'/'detail' can echo identity-bearing values
        if q["field"] in BANNED_HOTEL_VISIBLE or q["field"] in SUPPLIER_KEY_FIELDS:
            q["detail"] = "[REDACTED]"
        raw = orig.get("raw")
        if isinstance(raw, dict):
            for k in SUPPLIER_KEY_FIELDS:
                sv = raw.get(k)
                if isinstance(sv, str) and sv:
                    for fld in ("field", "detail"):
                        if isinstance(q[fld], str):
                            q[fld] = q[fld].replace(sv, anon_supplier_key(tenant_salt, sv))
    assert_anonymous(view)
    return view


def assert_anonymous(obj, path=""):
    """Fail-closed anonymity assertion (same spirit as HV assertSolverRowAnonymous)."""
    leaked = []

    def visit(v, p):
        if isinstance(v, dict):
            for k, x in v.items():
                if k in BANNED_HOTEL_VISIBLE and x != "[REDACTED]":
                    leaked.append(f"{p}.{k}" if p else k)
                visit(x, f"{p}.{k}" if p else k)
        elif isinstance(v, list):
            for i, x in enumerate(v):
                visit(x, f"{p}[{i}]")
    visit(obj, path)
    if leaked:
        raise AnonymityError("HV_SOLVER_ANONYMITY_DRIFT: " + ",".join(leaked))
