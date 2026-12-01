/**
 * HV Cost Control Plane — TypeScript client + independent hash/evidence verifier.
 * Dependency-free (node:crypto only). Canonical JSON = RFC 8785 (JCS) on the CCP value
 * subset: integers only (money travels as decimal strings), keys sorted by UTF-16 code units.
 * Runs on Node >= 22.6 with type stripping (Node 24 runs .ts directly).
 */
import { createHash, createPublicKey, verify as edVerify } from "node:crypto";

export type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

export function canonicalize(v: Json): string {
  if (v === null) return "null";
  if (v === true) return "true";
  if (v === false) return "false";
  if (typeof v === "number") {
    if (!Number.isInteger(v)) throw new Error(`non-integer number ${v} not allowed; use decimal string`);
    if (!Number.isSafeInteger(v)) throw new Error("integer outside IEEE-754 safe range");
    return String(v);
  }
  if (typeof v === "string") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canonicalize).join(",") + "]";
  if (typeof v === "object") {
    const keys = Object.keys(v).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)); // JS string compare = UTF-16 code units
    return "{" + keys.map((k) => JSON.stringify(k) + ":" + canonicalize((v as Record<string, Json>)[k])).join(",") + "}";
  }
  throw new Error(`unsupported type ${typeof v}`);
}

export function sha256Hex(v: Json): string {
  return createHash("sha256").update(canonicalize(v), "utf8").digest("hex");
}

export function verifyArtifact(artifact: Json, artifactHash: string): boolean {
  return sha256Hex(artifact) === artifactHash;
}

const ED25519_SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");

export function verifyCheckpointSignature(cp: any, trustedPublicKeyB64: string): boolean {
  if (cp.public_key_b64 !== trustedPublicKeyB64 || cp.alg !== "Ed25519") return false;
  const key = createPublicKey({ key: Buffer.concat([ED25519_SPKI_PREFIX, Buffer.from(trustedPublicKeyB64, "base64")]), format: "der", type: "spki" });
  return edVerify(null, Buffer.from(canonicalize(cp.body), "utf8"), key, Buffer.from(cp.signature_b64, "base64"));
}

/** Hash/chain/signature checks of an evidence pack (the certificate re-run stays server-side/Python). */
export function verifyEvidencePackHashes(pack: any, trustedPublicKeyB64: string): { verdict: "VERIFIED" | "REJECTED"; failed: string[] } {
  const failed: string[] = [];
  if (sha256Hex(pack.signalBundle) !== pack.signalBundleHash) failed.push("bundle_hash");
  if (sha256Hex(pack.artifact) !== pack.artifactHash) failed.push("artifact_hash");
  if (pack.artifact?.signalBundleHash !== pack.signalBundleHash) failed.push("artifact_binds_bundle");
  const sfx: any[] = pack.ledger_suffix ?? [];
  const start: number = pack.ledger_suffix_start_seq;
  let chain = true;
  sfx.forEach((e, j) => {
    const { event_hash, ...body } = e;
    if (e.seq !== start + j || sha256Hex(body) !== event_hash) chain = false;
    if (j > 0 && e.prev_hash !== sfx[j - 1].event_hash) chain = false;
  });
  const cp = pack.head_checkpoint;
  if (!verifyCheckpointSignature(cp, trustedPublicKeyB64)) chain = false;
  if (cp.body.count !== start + sfx.length) chain = false;
  if (sfx.length && sfx[sfx.length - 1].event_hash !== cp.body.head_hash) chain = false;
  if (!chain) failed.push("ledger_suffix_signed_head");
  if (!sfx.some((e) => e.payload?.artifactHash === pack.artifactHash)) failed.push("decision_in_ledger");
  return { verdict: failed.length ? "REJECTED" : "VERIFIED", failed };
}

export class HvCcpClient {
  baseUrl: string;
  apiKey: string;
  constructor(baseUrl: string, apiKey: string) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.apiKey = apiKey;
  }
  async req(method: string, path: string, body?: Json): Promise<any> {
    const r = await fetch(this.baseUrl + path, {
      method,
      headers: { "X-API-Key": this.apiKey, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const j = await r.json();
    if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}: ${JSON.stringify(j)}`), { status: r.status, body: j });
    return j;
  }
  health() { return this.req("GET", "/v1/health"); }
  decide(records: Json[], profileId = "hv_plan_v2", mode: "auto" | "exact" | "network" = "auto") {
    return this.req("POST", "/v1/decisions", { profile_id: profileId, records, mode });
  }
  getDecision(id: string) { return this.req("GET", `/v1/decisions/${id}`); }
  insights(body: Json) { return this.req("POST", "/v1/insights", body); }
  ghostFindings() { return this.req("GET", "/v1/ghost/findings"); }
  shadowScore(decisionId: string, category: string, actualCostP: number | null) {
    return this.req("POST", "/v1/shadow/score", { decision_id: decisionId, category, actual_cost_p: actualCostP });
  }
  release(decisionId: string, approver: string) { return this.req("POST", "/v1/releases", { decision_id: decisionId, approver }); }
  stageOutbox(decisionId: string) { return this.req("POST", "/v1/outbox", { decision_id: decisionId }); }
  approveOutbox(id: string, approver: string) { return this.req("POST", `/v1/outbox/${id}/approve`, { approver }); }
  evidence(id: string) { return this.req("GET", `/v1/evidence/${id}`); }
  hash(object: Json) { return this.req("POST", "/v1/verify/hash", { object }); }
}
