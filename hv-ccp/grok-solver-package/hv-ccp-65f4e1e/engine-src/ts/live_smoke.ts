// Live smoke: TS client against a running CCP server (decide -> release -> evidence -> local verify).
import { readFileSync } from "node:fs";
import { HvCcpClient, sha256Hex, verifyEvidencePackHashes } from "./hvccp.ts";
const [base, key, recordsPath] = process.argv.slice(2);
const c = new HvCcpClient(base, key);
const h = await c.health();
const records = readFileSync(recordsPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const d = await c.decide(records);
const okHash = sha256Hex(d.artifact) === d.artifactHash;
await c.release(d.artifactHash, "Moataz Ghani");
const pack = await c.evidence(d.artifactHash);
const v = verifyEvidencePackHashes(pack, h.ledger_head ? pack.public_key_b64 : "");
const srv = await c.hash({ a: [1, "ط"] });
console.log(JSON.stringify({ health: h.ledger, status: d.artifact.status, localArtifactHashMatches: okHash, packVerdict: v.verdict, serverHashMatches: srv.sha256 === sha256Hex({ a: [1, "ط"] }) }));
