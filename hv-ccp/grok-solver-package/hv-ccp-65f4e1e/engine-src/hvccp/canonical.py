"""RFC 8785 (JCS) canonical JSON for the value subset the CCP allows.

Floats are banned from canonical payloads (numbers travel as decimal strings),
so the JCS ES6 number-serialisation rules are only exercised for integers.
"""
import hashlib
import json
from decimal import Decimal


class CanonicalizationError(ValueError):
    pass


def _utf16_key(s: str):
    return s.encode("utf-16-be")


def _ser(v) -> str:
    if v is None:
        return "null"
    if v is True:
        return "true"
    if v is False:
        return "false"
    if isinstance(v, int):
        if abs(v) > 2**53 - 1:
            raise CanonicalizationError("integer outside IEEE-754 safe range; encode as decimal string")
        return str(v)
    if isinstance(v, (float, Decimal)):
        raise CanonicalizationError(f"non-integer number {v!r} not allowed; use decimal string")
    if isinstance(v, str):
        return json.dumps(v, ensure_ascii=False)
    if isinstance(v, (list, tuple)):
        return "[" + ",".join(_ser(x) for x in v) + "]"
    if isinstance(v, dict):
        for k in v:
            if not isinstance(k, str):
                raise CanonicalizationError("object keys must be strings")
        items = sorted(v.items(), key=lambda kv: _utf16_key(kv[0]))
        return "{" + ",".join(json.dumps(k, ensure_ascii=False) + ":" + _ser(x) for k, x in items) + "}"
    raise CanonicalizationError(f"unsupported type {type(v).__name__}")


def canonical_bytes(v) -> bytes:
    return _ser(v).encode("utf-8")


def sha256_hex(v) -> str:
    return hashlib.sha256(canonical_bytes(v)).hexdigest()


def dec_str(d: Decimal) -> str:
    """Canonical decimal string: no exponent, no trailing zeros, '-0' -> '0'."""
    d = Decimal(d)
    if d == 0:
        return "0"
    s = format(d.normalize(), "f")
    return s


class StrictJSONError(ValueError):
    pass


def _strict_pairs(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            raise StrictJSONError(f"duplicate key {k!r}")
        d[k] = v
    return d


def _no_constants(name):
    raise StrictJSONError(f"non-finite number {name} not allowed")


def loads_strict_json(text):
    """json.loads that rejects duplicate keys and NaN/Infinity/-Infinity."""
    return json.loads(text, object_pairs_hook=_strict_pairs, parse_constant=_no_constants)


def read_canonical_jsonl(path, line_form, what):
    """Read an append-only JSONL file strictly (Phase-B3 V2). Every line must parse with
    loads_strict_json AND its bytes must equal line_form(obj) + "\n" exactly: no duplicate keys,
    no NaN/Infinity, no blank lines, no re-ordered keys or alternative escapes, and the last line
    must be newline-terminated (a torn write fails closed). Raises StrictJSONError(code...)."""
    import os
    if not os.path.exists(path):
        return []
    out = []
    with open(path, "rb") as f:
        data = f.read()
    if not data:
        return []
    if not data.endswith(b"\n"):
        raise StrictJSONError(f"{what}_NONCANONICAL_LINE: last line is not newline-terminated")
    for n, raw in enumerate(data[:-1].split(b"\n"), 1):
        try:
            obj = loads_strict_json(raw.decode("utf-8"))
        except (StrictJSONError, ValueError, UnicodeDecodeError) as e:
            raise StrictJSONError(f"{what}_MALFORMED_LINE {n}: {e}") from None
        if (line_form(obj)).encode("utf-8") != raw:
            raise StrictJSONError(f"{what}_NONCANONICAL_LINE {n}: bytes differ from the canonical line form")
        out.append(obj)
    return out
