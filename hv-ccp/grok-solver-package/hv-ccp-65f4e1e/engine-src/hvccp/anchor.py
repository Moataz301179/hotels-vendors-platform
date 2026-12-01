"""External head anchor + explicitly configured trust anchor for the ledger.

Audit-integrity model (Phase-B N1 pass):
  * SIGNING (private key, used only by the writer) is separate from TRUST (the pinned public-key
    fingerprints, ledger id and genesis-checkpoint hash in a TrustAnchor). Verification takes its
    identity ONLY from the explicitly configured TrustAnchor; it never learns or replaces it from
    the log, the checkpoints or any key file it is checking.
  * First-time initialisation is an explicit, separate operation (`initialize_ledger`); it refuses
    to run over any existing history. Verification never treats existing history as a fresh install.
  * In this lab the TrustAnchor is a LABELLED TEST FIXTURE that stands in for an owner-controlled
    external trust anchor. It is not real external pinning.

Original note (fixes D3-F1: tail truncation undetected):

A checkpoint is {ledger_id, count, head_hash, prev_checkpoint_hash, signed_at},
signed with Ed25519 and written to a *separate* append-only checkpoint file
(production: a different store, e.g. a DB row or object storage with retention
lock; owner decision pending). The latest head digest is also embedded in each
funder evidence pack, so a funder holding an older pack detects truncation too.

The key pair generated here is a LOCAL DEV KEY for tests and staging only.
"""
import base64
import json
import os

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey, Ed25519PublicKey
from cryptography.exceptions import InvalidSignature

from .canonical import canonical_bytes, sha256_hex


class AnchorError(RuntimeError):
    pass


def generate_keypair(key_dir):
    os.makedirs(key_dir, exist_ok=True)
    sk = Ed25519PrivateKey.generate()
    priv = sk.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption())
    pub = sk.public_key().public_bytes(serialization.Encoding.Raw, serialization.PublicFormat.Raw)
    p = os.path.join(key_dir, "anchor_dev_ed25519.pem")
    with open(p, "wb") as f:
        f.write(priv)
    os.chmod(p, 0o600)
    with open(os.path.join(key_dir, "anchor_dev_ed25519.pub.b64"), "w") as f:
        f.write(base64.b64encode(pub).decode())
    return p


def load_private(path):
    with open(path, "rb") as f:
        return serialization.load_pem_private_key(f.read(), password=None)


def public_b64(sk):
    return base64.b64encode(sk.public_key().public_bytes(serialization.Encoding.Raw, serialization.PublicFormat.Raw)).decode()


def fingerprint(public_key_b64):
    """sha256 of the raw 32-byte Ed25519 public key (hex)."""
    import hashlib
    raw = base64.b64decode(public_key_b64, validate=True)
    if len(raw) != 32:
        raise ValueError("not an Ed25519 public key")
    return hashlib.sha256(raw).hexdigest()


def _real(p):
    return os.path.realpath(os.path.abspath(p))


def _inside(path, directory):
    """True if `path` is `directory` or below it, after resolving symlinks (closes N3)."""
    a, d = _real(path), _real(directory)
    return os.path.commonpath([a, d]) == d


def writable_dirs_from_env():
    """Extra attacker-writable dirs configured by the operator (HVCCP_WRITABLE_DIRS, os.pathsep-separated)."""
    return [d for d in os.environ.get("HVCCP_WRITABLE_DIRS", "").split(os.pathsep) if d]


def _dir_holds_private_key(directory):
    """True if a file in `directory` holds PEM private-key material (the signer's area)."""
    try:
        names = os.listdir(directory)
    except OSError:
        return False
    for n in names:
        f = os.path.join(directory, n)
        try:
            if os.path.isfile(f) and os.path.getsize(f) < 65536:
                with open(f, "rb") as fh:
                    if b"PRIVATE KEY-----" in fh.read():
                        return True
        except OSError:
            continue
    return False


def check_trust_independent(trust_path, forbidden_dirs=(), signing_key_path=None):
    """Phase-B3 V1: the trust anchor must not resolve (symlinks resolved) inside any configured
    attacker-writable dir: data, checkpoint, SIGNING-KEY dir, HVCCP_WRITABLE_DIRS, and must not
    sit next to private-key material."""
    dirs = list(forbidden_dirs) + writable_dirs_from_env()
    if signing_key_path:
        dirs.append(os.path.dirname(_real(signing_key_path)))
    for d in dirs:
        if d and _inside(trust_path, d):
            raise AnchorError("TRUST_ANCHOR_NOT_INDEPENDENT: trust anchor resolves inside writable state " + _real(d))
    if _dir_holds_private_key(os.path.dirname(_real(trust_path))):
        raise AnchorError("TRUST_ANCHOR_NOT_INDEPENDENT: trust anchor sits next to private-key material (signer's area)")


def sign_checkpoint(body, sk):
    sig = sk.sign(canonical_bytes(body))
    return {"body": body, "signature_b64": base64.b64encode(sig).decode(), "alg": "Ed25519",
            "public_key_b64": public_b64(sk)}


def verify_signature(cp, public_key_b64):
    if public_key_b64 is None:
        raise AnchorError("public key required to trust an anchor")
    if cp.get("public_key_b64") != public_key_b64:
        raise AnchorError("anchor signed by an unexpected key")
    pk = Ed25519PublicKey.from_public_bytes(base64.b64decode(public_key_b64))
    try:
        pk.verify(base64.b64decode(cp["signature_b64"]), canonical_bytes(cp["body"]))
    except InvalidSignature as e:
        raise AnchorError("anchor signature invalid") from e
    return True


def check_against_anchor(events, cp, public_key_b64):
    """Ledger must contain the anchored head at the anchored position."""
    verify_signature(cp, public_key_b64)
    b = cp["body"]
    n = b["count"]
    if len(events) < n:
        raise AnchorError(f"LEDGER_TRUNCATED: anchor says {n} events, ledger has {len(events)}")
    if n > 0 and events[n - 1]["event_hash"] != b["head_hash"]:
        raise AnchorError(f"LEDGER_REWRITTEN: event {n - 1} hash differs from anchored head")
    return True


class AnchorBackend:
    """Interface for the EXTERNAL checkpoint store (Phase-B D1, N1).

    Guarantees a production implementation MUST provide (none of them is provided by the lab
    file backend against an attacker who can write its directory):
      * ACCESS SEPARATION: the CCP host may only *append* checkpoints (compare-and-swap on a
        monotonic per-ledger counter). It must hold no credential that can delete, rewrite or
        rewind checkpoints or the counter. Retention/immutability is enforced by the store.
      * FRESHNESS: verifiers read the current high-water count directly from the store over an
        authenticated channel, with credentials the CCP host does not have; that value is the
        independent freshness evidence that detects restoring an older, validly signed state.
      * IDENTITY: checkpoints are signed by a key whose fingerprint is pinned in the owner's
        TrustAnchor; the store never supplies the trusted identity itself.
    """

    def publish(self, ledger_id, cp):
        raise NotImplementedError

    def latest(self, ledger_id):
        raise NotImplementedError

    def checkpoints(self, ledger_id):
        raise NotImplementedError

    def high_water(self, ledger_id):
        raise NotImplementedError

    def location(self):
        raise NotImplementedError


class FileAnchorBackend(AnchorBackend):
    """LAB reference implementation: a directory OUTSIDE the ledger dir with, per ledger, an
    append-only signed checkpoint log and a monotonic counter file (flock-guarded).
    It enforces monotonicity only against honest callers: anyone who can write the directory
    can rewind it. It is therefore NOT independent freshness evidence (see FreshnessWitness)."""

    def __init__(self, directory):
        self.dir = _real(directory)
        os.makedirs(self.dir, exist_ok=True)

    def location(self):
        return self.dir

    def _p(self, ledger_id, ext):
        safe = "".join(c if c.isalnum() or c in "-_" else "_" for c in ledger_id)
        return os.path.join(self.dir, f"{safe}.{ext}")

    def high_water(self, ledger_id):
        p = self._p(ledger_id, "counter")
        if not os.path.exists(p):
            return 0
        return int(open(p).read().strip() or 0)

    @staticmethod
    def line_form(cp):
        """The ONLY accepted byte form of a checkpoint line (what publish() writes)."""
        return json.dumps(cp, sort_keys=True)

    def checkpoints(self, ledger_id):
        from .canonical import StrictJSONError, read_canonical_jsonl
        try:
            return read_canonical_jsonl(self._p(ledger_id, "checkpoints.jsonl"), self.line_form, "CHECKPOINT")
        except StrictJSONError as e:
            raise AnchorError(str(e)) from None

    def latest(self, ledger_id):
        cps = self.checkpoints(ledger_id)
        return cps[-1] if cps else None

    def publish(self, ledger_id, cp):
        import fcntl
        with open(self._p(ledger_id, "lock"), "a") as lf:
            fcntl.flock(lf.fileno(), fcntl.LOCK_EX)
            try:
                hw = self.high_water(ledger_id)
                n = cp["body"]["count"]
                if n < hw:
                    raise AnchorError(f"ANCHOR_COUNTER_REGRESSION: refusing count {n} < high-water {hw}")
                with open(self._p(ledger_id, "checkpoints.jsonl"), "a", encoding="utf-8") as f:
                    f.write(self.line_form(cp) + "\n")
                    f.flush()
                    os.fsync(f.fileno())
                tmp = self._p(ledger_id, "counter.tmp")
                with open(tmp, "w") as f:
                    f.write(str(n))
                    f.flush()
                    os.fsync(f.fileno())
                os.replace(tmp, self._p(ledger_id, "counter"))
            finally:
                fcntl.flock(lf.fileno(), fcntl.LOCK_UN)


class HvDbRowAnchorBackend(AnchorBackend):
    """INTERFACE ONLY (not implemented; the permanent checkpoint host is an OPEN OWNER DECISION).
    A DB-backed store is safe only if the AnchorBackend guarantees hold: e.g. an append-only table
      ccp_ledger_checkpoint(ledger_id, count BIGINT, checkpoint JSONB, PRIMARY KEY(ledger_id, count))
    plus a high-water row updated with  ... WHERE ledger_id=$id AND count <= $n  (CAS), written by a
    role that has INSERT/conditional-UPDATE only (no DELETE/TRUNCATE/UPDATE of history), with PITR /
    backup-restore controlled by people other than the CCP operators, and verifiers reading with a
    separate read-only role. A DB the CCP host can restore from backup gives NO freshness guarantee."""

    def __init__(self, dsn):
        self.dsn = dsn

    def location(self):
        return "hv-db-row"

    def publish(self, ledger_id, cp):
        raise NotImplementedError("DB checkpoint store: not implemented (owner decision: checkpoint host)")

    latest = high_water = checkpoints = publish


class TimestampAuthorityAnchorBackend(AnchorBackend):
    """INTERFACE ONLY: publish sha256(checkpoint) to an RFC 3161 timestamping service and keep the
    token chain. A TSA proves a checkpoint EXISTED at a time; it does NOT by itself prove it is the
    LATEST one. Freshness additionally needs the verifier to obtain the newest token from a source
    the CCP host cannot suppress (e.g. a transparency log or an owner-held counter). Not implemented."""

    def __init__(self, url):
        self.url = url

    def location(self):
        return self.url

    def publish(self, ledger_id, cp):
        raise NotImplementedError("RFC 3161 anchor: not implemented in the standalone build")

    latest = high_water = checkpoints = publish


TRUST_SCHEMA = "ccp.trust_anchor/1"
LAB_TRUST_LABEL = ("LAB TEST FIXTURE: stands in for an owner-controlled external trust anchor. "
                   "NOT real external pinning; no protection against anyone who can change the verifier, "
                   "this file, or the verifier's configuration.")


class TrustAnchor:
    """The verifier's ONLY source of trusted identity: ledger id, pinned Ed25519 public keys
    (by fingerprint) and the hash of the genesis checkpoint created at explicit initialisation.
    Holds no private key. Authorised key rotation = the owner adds a key to this anchor."""

    def __init__(self, ledger_id, keys, genesis_checkpoint_hash, source=None, label=None):
        self.ledger_id = ledger_id
        self.keys = dict(keys)                     # fingerprint -> public_key_b64
        self.genesis_checkpoint_hash = genesis_checkpoint_hash
        self.source = source
        self.label = label

    @classmethod
    def load(cls, path, forbidden_dirs=(), signing_key_path=None):
        """Fail closed: missing path/file -> TRUST_ANCHOR_MISSING; anything malformed or
        inconsistent -> TRUST_ANCHOR_INVALID; file inside attacker-writable state -> TRUST_ANCHOR_NOT_INDEPENDENT."""
        if not path:
            raise AnchorError("TRUST_ANCHOR_MISSING: no trusted anchor configured (HVCCP_TRUST_ANCHOR)")
        if not os.path.isfile(path):
            raise AnchorError(f"TRUST_ANCHOR_MISSING: {path} not found")
        check_trust_independent(path, forbidden_dirs, signing_key_path)
        try:
            from .pipeline import loads_strict
            doc = loads_strict(open(path, encoding="utf-8").read())
            if doc.get("schema") != TRUST_SCHEMA:
                raise ValueError("schema")
            lid, gh, tk = doc["ledger_id"], doc["genesis_checkpoint_hash"], doc["trusted_keys"]
            if not (isinstance(lid, str) and lid and isinstance(gh, str) and len(gh) == 64
                    and all(c in "0123456789abcdef" for c in gh) and isinstance(tk, list) and tk):
                raise ValueError("fields")
            keys = {}
            for k in tk:
                fp = fingerprint(k["public_key_b64"])
                if fp != k.get("fingerprint_sha256"):
                    raise ValueError("fingerprint mismatch")
                keys[fp] = k["public_key_b64"]
        except AnchorError:
            raise
        except Exception as e:
            raise AnchorError(f"TRUST_ANCHOR_INVALID: {type(e).__name__}: {e}") from None
        return cls(lid, keys, gh, source=_real(path), label=doc.get("label"))

    def key_for(self, cp):
        """Trusted key for a checkpoint, chosen by the pinned fingerprint, never by the checkpoint."""
        try:
            fp = fingerprint(cp.get("public_key_b64") or "")
        except Exception:
            fp = None
        if fp not in self.keys:
            raise AnchorError("UNAUTHORIZED_KEY_REPLACEMENT: checkpoint signed by a key not pinned in the trust anchor")
        return self.keys[fp]


class FreshnessWitness:
    """Independent freshness evidence: the latest checkpoint count, obtained from a source the
    attacker cannot write (production: the external store read with verifier-only credentials,
    or an owner-held counter). The lab has NO such source; tests use StaticFreshnessWitness."""

    def high_water(self, ledger_id):
        raise NotImplementedError


class StaticFreshnessWitness(FreshnessWitness):
    """LAB TEST FIXTURE: a count held by the test harness, outside the attacker's state. Simulates
    what a real external high-water read would return; it is not a real freshness source."""

    def __init__(self, counts):
        self.counts = dict(counts)

    def high_water(self, ledger_id):
        return self.counts.get(ledger_id)


def _genesis_body(ledger_id, signed_at, key_fp):
    return {"schema": "ccp.ledger_checkpoint/1", "ledger_id": ledger_id, "count": 0, "head_hash": "0" * 64,
            "prev_checkpoint_hash": None, "signed_at": signed_at, "key_fingerprint": key_fp}


def initialize_ledger(backend, signing_key_path, ledger_id, ledger_path, trust_out_path, signed_at):
    """EXPLICIT first-time initialisation (never called by verification). Refuses if any history,
    checkpoint, counter or trust file already exists. Publishes a signed genesis checkpoint and
    writes the LAB trust-anchor fixture, which the owner must then keep outside the CCP's writable
    state (production: distribute the fingerprint + genesis hash out-of-band)."""
    if os.path.exists(ledger_path) and os.path.getsize(ledger_path) > 0:
        raise AnchorError("INIT_REFUSED_EXISTING_HISTORY: ledger already has content; verify it instead")
    if backend.checkpoints(ledger_id) or backend.high_water(ledger_id) > 0:
        raise AnchorError("INIT_REFUSED_EXISTING_ANCHOR: checkpoint store already has state for this ledger")
    if os.path.exists(trust_out_path):
        raise AnchorError("INIT_REFUSED_TRUST_EXISTS: refusing to overwrite an existing trust anchor")
    check_trust_independent(trust_out_path, (os.path.dirname(os.path.abspath(ledger_path)), getattr(backend, "dir", None)),
                            signing_key_path)
    sk = load_private(signing_key_path)
    pub = public_b64(sk)
    fp = fingerprint(pub)
    cp = sign_checkpoint(_genesis_body(ledger_id, signed_at, fp), sk)
    backend.publish(ledger_id, cp)
    doc = {"schema": TRUST_SCHEMA, "label": LAB_TRUST_LABEL, "ledger_id": ledger_id,
           "trusted_keys": [{"public_key_b64": pub, "fingerprint_sha256": fp}],
           "genesis_checkpoint_hash": sha256_hex(cp["body"]), "created_at": signed_at}
    os.makedirs(os.path.dirname(os.path.abspath(trust_out_path)), exist_ok=True)
    with open(trust_out_path, "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=1, sort_keys=True)
    os.chmod(trust_out_path, 0o444)
    return doc


class AnchorStore:
    """Verifies against a TrustAnchor; optionally signs (writer role) with a key the anchor pins."""

    def __init__(self, backend, ledger_id, trust, signing_key_path=None, ledger_dir=None):
        if isinstance(backend, str):
            raise TypeError("AnchorStore needs an AnchorBackend (external store), not a path")
        if not isinstance(trust, TrustAnchor):
            raise AnchorError("TRUST_ANCHOR_MISSING: an explicitly configured TrustAnchor is required")
        if trust.ledger_id != ledger_id:
            raise AnchorError(f"TRUST_ANCHOR_MISMATCH: anchor is for ledger {trust.ledger_id!r}, not {ledger_id!r}")
        self.backend, self.ledger_id, self.trust = backend, ledger_id, trust
        if ledger_dir is not None and isinstance(backend, FileAnchorBackend) and _inside(backend.location(), ledger_dir):
            raise AnchorError("ANCHOR_NOT_EXTERNAL: checkpoint directory resolves inside the ledger directory")
        if trust.source:
            check_trust_independent(trust.source, (ledger_dir, getattr(backend, "dir", None)), signing_key_path)
        self.sk = None
        if signing_key_path is not None:
            sk = load_private(signing_key_path)
            if fingerprint(public_b64(sk)) not in trust.keys:
                raise AnchorError("UNAUTHORIZED_SIGNING_KEY: signing key is not pinned in the trust anchor")
            self.sk = sk

    def public_key(self):
        """The trusted key the current writer signs with (or the single pinned key)."""
        if self.sk is not None:
            return public_b64(self.sk)
        return sorted(self.trust.keys.values())[0]

    def latest(self):
        return self.backend.latest(self.ledger_id)

    def high_water(self):
        return self.backend.high_water(self.ledger_id)

    def checkpoint(self, events, signed_at):
        if self.sk is None:
            raise AnchorError("SIGNER_NOT_CONFIGURED: verification-only store cannot publish checkpoints")
        prev = self.latest()
        if prev is None:
            raise AnchorError("NOT_INITIALIZED: no genesis checkpoint; run explicit initialisation")
        pub = public_b64(self.sk)
        body = {"schema": "ccp.ledger_checkpoint/1", "ledger_id": self.ledger_id, "count": len(events),
                "head_hash": events[-1]["event_hash"] if events else "0" * 64,
                "prev_checkpoint_hash": sha256_hex(prev["body"]), "signed_at": signed_at,
                "key_fingerprint": fingerprint(pub)}
        cp = sign_checkpoint(body, self.sk)
        self.backend.publish(self.ledger_id, cp)
        return cp

    def check(self, events, freshness=None, require_freshness=False):
        """Fail-closed verification of the ledger against the checkpoint store, using ONLY the
        TrustAnchor for identity. Returns a report; raises AnchorError on any failure."""
        cps = self.backend.checkpoints(self.ledger_id)
        hw = self.high_water()
        if not cps:
            if events or hw > 0:
                raise AnchorError("ANCHOR_MISSING: history exists but no checkpoints; never treated as a fresh install")
            raise AnchorError("ANCHOR_MISSING: no genesis checkpoint (ledger not initialised; run explicit init)")
        prev = None
        for i, cp in enumerate(cps):
            b = cp.get("body") or {}
            verify_signature(cp, self.trust.key_for(cp))
            if b.get("ledger_id") != self.ledger_id:
                raise AnchorError(f"ANCHOR_WRONG_LEDGER at checkpoint {i}")
            if i == 0:
                if sha256_hex(b) != self.trust.genesis_checkpoint_hash or b.get("count") != 0:
                    raise AnchorError("GENESIS_MISMATCH: first checkpoint is not the pinned genesis (replacement history)")
            else:
                if b.get("prev_checkpoint_hash") != sha256_hex(prev["body"]):
                    raise AnchorError(f"CHECKPOINT_CHAIN_BROKEN at checkpoint {i} (missing or reordered checkpoints)")
                if b["count"] < prev["body"]["count"]:
                    raise AnchorError(f"CHECKPOINT_COUNT_REGRESSION at checkpoint {i}")
            n = b["count"]
            if n > len(events):
                raise AnchorError(f"LEDGER_ROLLBACK: checkpoint {i} anchors {n} events, ledger has {len(events)}")
            if n > 0 and events[n - 1]["event_hash"] != b["head_hash"]:
                raise AnchorError(f"LEDGER_REWRITTEN: event {n - 1} differs from checkpoint {i} (inconsistent history)")
            prev = cp
        last = cps[-1]["body"]["count"]
        if last != hw:
            raise AnchorError(f"ANCHOR_ROLLBACK: latest checkpoint count {last} != monotonic counter {hw}")
        if len(events) > last:
            raise AnchorError(f"LEDGER_UNANCHORED_TAIL: {len(events) - last} event(s) after the last checkpoint")
        fresh = "NOT_PROVEN"
        if freshness is not None:
            w = freshness.high_water(self.ledger_id)
            if w is None:
                raise AnchorError("FRESHNESS_UNAVAILABLE: witness has no value for this ledger")
            if last < w:
                raise AnchorError(f"FRESHNESS_ROLLBACK: independent witness says {w} events, checkpoints end at {last}")
            fresh = "WITNESSED"
        elif require_freshness:
            raise AnchorError("FRESHNESS_REQUIRED: no independent freshness witness configured")
        return {"verdict": "VERIFIED", "ledger_id": self.ledger_id, "count": last, "checkpoints": len(cps),
                "head_hash": cps[-1]["body"]["head_hash"], "trusted_key_fingerprints": sorted(self.trust.keys),
                "trust_anchor_label": self.trust.label, "freshness": fresh}
