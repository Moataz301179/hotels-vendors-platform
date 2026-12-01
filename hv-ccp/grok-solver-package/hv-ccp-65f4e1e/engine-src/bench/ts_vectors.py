"""Emit cross-language hash vectors (Python is the reference) for ts/test_hvccp.ts."""
import json
import os
import shutil
import sys
import tempfile

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from bench.gen import generate  # noqa: E402
from hvccp.anchor import AnchorStore, FileAnchorBackend, TrustAnchor, generate_keypair, initialize_ledger  # noqa: E402
from hvccp.canonical import sha256_hex  # noqa: E402
from hvccp.engine import run_decision  # noqa: E402
from hvccp.integration.evidence import build_pack  # noqa: E402
from hvccp.ledger import Ledger, record_run  # noqa: E402

CASES = [("empty", {}), ("arabic", {"name_ar": "طماطم", "x": "ملاية سرير"}), ("emoji", {"e": "😀\u2028\u2029"}),
         ("escapes", {"s": "a\"b\\c\n\t\r\b\f\u0001\u001f\u007f"}), ("key_order_utf16", {"\u20ac": 1, "\U0001F600": 2, "a": 3, "Z": 4, "é": 5}),
         ("nested", {"b": [1, -2, {"y": None, "x": True}], "a": False}), ("bigint", {"n": 9007199254740991, "m": -9007199254740991}),
         ("decimal_strings", {"p": "18.2", "q": "0", "r": "-0.01"})]


def main(path):
    prof = json.load(open(os.path.join(os.path.dirname(__file__), "..", "profiles", "hv_plan_v2.json")))
    d = tempfile.mkdtemp()
    kp = generate_keypair(os.path.join(d, "k"))
    be = FileAnchorBackend(os.path.join(d, "anchor"))
    tp = os.path.join(d, "owner", "trust.json")
    initialize_ledger(be, kp, "vec", os.path.join(d, "ledger", "l.jsonl"), tp, "2026-11-22T10:00:00Z")
    st = AnchorStore(be, "vec", TrustAnchor.load(tp), signing_key_path=kp, ledger_dir=os.path.join(d, "ledger"))
    L = Ledger(os.path.join(d, "ledger", "l.jsonl"), clock=lambda: "2026-11-22T10:00:00Z", anchor_store=st)
    out = run_decision(generate(n_hotels=1, n_skus=6, T=4, seed=3), prof)
    record_run(L, out)
    pack = json.loads(json.dumps(build_pack(out, prof, L, st), default=str))
    cases = [{"name": n, "value": v, "sha256": sha256_hex(v)} for n, v in CASES]
    cases.append({"name": "bundle", "value": json.loads(json.dumps(out["bundle"])), "sha256": out["signalBundleHash"]})
    json.dump({"cases": cases, "artifact": out["artifact"], "artifactHash": out["artifactHash"], "pack": pack,
               "publicKey": st.public_key()}, open(path, "w"), ensure_ascii=False)
    shutil.rmtree(d)


if __name__ == "__main__":
    main(sys.argv[1])
