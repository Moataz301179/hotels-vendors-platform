"""ingest -> gates -> canonical bundle -> signalBundleHash -> solve -> artifactHash.

v1 (PoC quote_award_v1) stays available for backward compatibility; v2 models
are dispatched by profile['model'] through hvccp.engine.
"""
import json

from . import CCP_VERSION
from .canonical import sha256_hex
from .gates import run_gates
from .models.quote_award_v1 import solve_quote_award

MODELS = {"quote_award_v1": solve_quote_award}


def profile_hash(profile):
    return sha256_hex(profile)


def build_bundle(raw_records, profile, extra=None, ai_validator=None):
    admitted, quarantined = run_gates(raw_records, profile, ai_validator=ai_validator)
    bundle = {
        "schema": "ccp.signal_bundle/1",
        "profile_id": profile["profile_id"],
        "profileVersion": profile["profileVersion"],
        "solverSemVer": profile["solverSemVer"],
        "profile_hash": profile_hash(profile),
        "counts": {"input": len(raw_records), "admitted": len(admitted), "quarantined": len(quarantined)},
        "admitted": admitted,
        "quarantine_refs": [[q["quarantine_id"], q["occurrence"]] for q in quarantined],
    }
    if extra:
        bundle.update(extra)  # e.g. modelVersions of learning outputs, tier/tenant scope
    return bundle, quarantined, sha256_hex(bundle)


def run(raw_records, profile):
    if profile["model"] != "quote_award_v1":
        from .engine import run_decision
        return run_decision(raw_records, profile)
    bundle, quarantined, sbh = build_bundle(raw_records, profile)
    result = MODELS[profile["model"]](bundle["admitted"], profile)
    artifact = {"schema": "ccp.artifact/1", "ccp_version": CCP_VERSION, "signalBundleHash": sbh,
                "profileVersion": profile["profileVersion"], "solverSemVer": profile["solverSemVer"], **result}
    return {"bundle": bundle, "quarantine": quarantined, "signalBundleHash": sbh,
            "artifact": artifact, "artifactHash": sha256_hex(artifact)}


class DuplicateKeyError(ValueError):
    pass


def strict_pairs(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            raise DuplicateKeyError(k)
        d[k] = v
    return d


def loads_strict(text):
    """json.loads that refuses duplicate keys (raises DuplicateKeyError)."""
    return json.loads(text, object_pairs_hook=strict_pairs)


def load_jsonl(path):
    """Parse floats as floats so gate 2 can reject them (never silently Decimal-ise).
    A bad line (invalid JSON / duplicate key) becomes a per-line MalformedLine sentinel that
    gate 1 quarantines; the rest of the file still flows (count parity preserved)."""
    from .gates import MalformedLine
    out = []
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            if not line.strip():
                continue
            try:
                out.append(loads_strict(line))
            except DuplicateKeyError:
                out.append(MalformedLine(code="G1_DUPLICATE_KEY", line=n))
            except ValueError:
                out.append(MalformedLine(code="G1_MALFORMED_JSON", line=n))
    return out
