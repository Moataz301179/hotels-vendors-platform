// Cross-language check: TS canonical hashes must equal the Python engine's, byte for byte.
import { readFileSync } from "node:fs";
import { sha256Hex, canonicalize, verifyEvidencePackHashes, verifyArtifact } from "./hvccp.ts";

const vec = JSON.parse(readFileSync(process.argv[2], "utf8"));
let fail = 0, n = 0;
for (const c of vec.cases) {
  n++;
  const h = sha256Hex(c.value);
  if (h !== c.sha256) { fail++; console.error("MISMATCH", c.name, h, c.sha256); }
}
for (const bad of [1.5, { a: 0.1 }]) {
  n++;
  try { canonicalize(bad as any); fail++; console.error("float accepted"); } catch { /* expected */ }
}
n++; if (!verifyArtifact(vec.artifact, vec.artifactHash)) { fail++; console.error("artifact hash"); }
n++;
const ok = verifyEvidencePackHashes(vec.pack, vec.publicKey);
if (ok.verdict !== "VERIFIED") { fail++; console.error("pack", ok); }
const t = structuredClone(vec.pack); t.artifact.allocation[0].qty += 1;
n++; if (verifyEvidencePackHashes(t, vec.publicKey).verdict !== "REJECTED") { fail++; console.error("tamper not caught"); }
const tr = structuredClone(vec.pack); tr.ledger_suffix.pop();
n++; if (verifyEvidencePackHashes(tr, vec.publicKey).verdict !== "REJECTED") { fail++; console.error("truncation not caught"); }
n++; if (verifyEvidencePackHashes(vec.pack, "AAAA").verdict !== "REJECTED") { fail++; console.error("wrong key accepted"); }
console.log(JSON.stringify({ checks: n, failed: fail }));
process.exit(fail ? 1 : 0);
