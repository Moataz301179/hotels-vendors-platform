// Server-only console presentation projection. Buyer-safe, hash-matched, fail-closed.
// Exposes only the owner-approved addendum fields derived from a stored CCP artifact.
import { createHash } from "node:crypto";
import { isCcpProfileId, type CcpProfileId } from "./nextjs_ccp_bridge.ts";

export const CCP_SUMMARY_SHOWN_KIND = "CCP_SUMMARY_SHOWN" as const;

export type ConsoleProjectionStatus = "recorded-requires-review" | "blocked" | "error" | "loading";

export interface ConsoleProjectionFamily {
  name: string;
  min_slack: number | string;
  checked: number;
  violations: number;
}

export interface ConsoleProjectionCandidate {
  candidate: string;
  objective_p: number | string;
}

export interface ConsoleProjectionPayload {
  // 1. Certified result
  objective_egp: string;
  objective_p: number | string;
  status: string | null;
  certificate: {
    verdict: string | null;
    gap: string | number | null;
    bound_p: number | string | null;
    violation_count: number | null;
    objective_match: boolean | null;
  };
  artifactHash: string;
  artifactHashShort: string;
  // 2. Candidate gap
  candidateGap: {
    candidates: ConsoleProjectionCandidate[];
    chosenObjectiveP: number | string | null;
    bestAlternative: { candidate: string; objective_p: number | string } | null;
    deltaP: number | string | null;
    label: "best alternative strategy the engine ran";
  };
  // 3. Binding constraint families
  families: ConsoleProjectionFamily[];
  tightFamilies: ConsoleProjectionFamily[];
  headroomFamilies: ConsoleProjectionFamily[];
  // 4. Refusals - engine's own report only
  refusals: {
    notes: Array<Record<string, unknown>>;
    explanation: string | null;
    label: "engine's own report";
  };
  // 5. Runtime pin
  runtimePin: {
    python: string | null;
    highspy: string | null;
    threads: number | null;
    random_seed: number | null;
    exact_subproblem_gap: string | number | null;
  };
  fixture: {
    hotels: number | null;
    skus: number | null;
    periods: number | null;
    seed: number | null;
  };
}

export interface ConsoleProjectionRecord {
  kind: typeof CCP_SUMMARY_SHOWN_KIND;
  solverRunId: string;
  hotelId: string;
  shownTo: string;
  summaryShownAt: string;
  summarySha256: string;
  profile?: CcpProfileId;
  payload: ConsoleProjectionPayload;
}

export interface ProjectionAuditRow {
  id: string;
  tenantId: string;
  actorId?: string | null;
  entityId?: string | null;
  changes: unknown;
}

export interface ProjectionClient {
  auditLog: {
    create(args: { data: { tenantId: string; actorId: string; entityId?: string; changes: ConsoleProjectionRecord } }): Promise<ProjectionAuditRow>;
    findFirst(args: { where: Record<string, unknown>; orderBy?: Record<string, unknown> }): Promise<ProjectionAuditRow | null>;
  };
}

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

function isStr(v: unknown): v is string { return typeof v === "string" && v.trim().length > 0; }
function isNum(v: unknown): v is number { return typeof v === "number" && Number.isFinite(v); }
function isNumOrStr(v: unknown): v is number | string { return isNum(v) || isStr(v); }
function asObj(v: unknown): Record<string, unknown> | null { return v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : null; }
function asArr(v: unknown): unknown[] { return Array.isArray(v) ? v : []; }
function shortHash(h: string): string { return h.length > 12 ? `${h.slice(0, 12)}…` : h; }

export function canonicalProjectionJson(payload: ConsoleProjectionPayload): string {
  return JSON.stringify(payload);
}

export function hashProjectionPayload(payload: ConsoleProjectionPayload): string {
  return createHash("sha256").update(canonicalProjectionJson(payload), "utf8").digest("hex");
}

function toNumOrStr(v: unknown): number | string | null {
  if (isNum(v)) return v;
  if (isStr(v)) return v.trim();
  return null;
}

function extractCandidates(rounds: unknown[]): ConsoleProjectionCandidate[] {
  const lastByCandidate = new Map<string, number | string>();
  for (const r of rounds) {
    const ro = asObj(r);
    if (!ro || !isStr(ro.candidate)) continue;
    const obj = toNumOrStr(ro.objective_p);
    if (obj === null) continue;
    lastByCandidate.set(ro.candidate, obj);
  }
  return [...lastByCandidate.entries()].map(([candidate, objective_p]) => ({ candidate, objective_p }));
}

function numeric(v: number | string | null | undefined): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return null;
}

export function projectCcpArtifact(rawResult: unknown): Result<ConsoleProjectionPayload> {
  const root = asObj(rawResult);
  const artifact = asObj(root?.artifact) ?? root; // tolerate either {artifact,...} or artifact directly
  if (!artifact) return { ok: false, error: "CCP_RESULT_MISSING" };

  const cert = asObj(artifact.certificate);
  const diag = asObj(artifact.diagnostics);
  const meta = asObj(root?.meta);
  const runtime = asObj(meta?.runtime_pin);
  const fixture = asObj(meta?.fixture);
  const explanation = asObj(artifact.explanation);

  const objective_egp = isStr(artifact.objective_egp) ? artifact.objective_egp : (isNum(artifact.objective_egp) ? String(artifact.objective_egp) : null);
  const objective_p = toNumOrStr(artifact.objective_p);
  const artifactHash = isStr(root?.artifactHash) ? root!.artifactHash as string : (isStr(artifact.artifactHash) ? artifact.artifactHash as string : null);
  if (objective_egp === null || objective_p === null || !artifactHash) return { ok: false, error: "CCP_RESULT_INCOMPLETE" };
  if (!/^[a-f0-9]{64}$/i.test(artifactHash)) return { ok: false, error: "CCP_RESULT_HASH_INVALID" };

  const familiesObj = asObj(cert?.families) ?? {};
  const families: ConsoleProjectionFamily[] = Object.entries(familiesObj).map(([name, v]) => {
    const f = asObj(v) ?? {};
    return {
      name,
      min_slack: toNumOrStr(f.min_slack) ?? 0,
      checked: isNum(f.checked) ? f.checked : 0,
      violations: isNum(f.violations) ? f.violations : 0,
    };
  }).sort((a, b) => a.name.localeCompare(b.name));

  const tightFamilies = families.filter((f) => numeric(f.min_slack) === 0);
  const headroomFamilies = families.filter((f) => (numeric(f.min_slack) ?? 0) > 0).sort((a, b) => (numeric(b.min_slack) ?? 0) - (numeric(a.min_slack) ?? 0));

  const candidates = extractCandidates(asArr(diag?.rounds));
  const chosenObjectiveP = objective_p;
  const chosenN = numeric(chosenObjectiveP);
  let bestAlternative: { candidate: string; objective_p: number | string } | null = null;
  let deltaP: number | string | null = null;
  if (chosenN !== null) {
    const rejected = candidates.filter((c) => numeric(c.objective_p) !== null && numeric(c.objective_p) !== chosenN);
    rejected.sort((a, b) => (numeric(a.objective_p)! - numeric(b.objective_p)!));
    if (rejected.length > 0) {
      bestAlternative = { candidate: rejected[0].candidate, objective_p: rejected[0].objective_p };
      const bestN = numeric(rejected[0].objective_p)!;
      deltaP = bestN - chosenN;
    }
  }

  const notesRaw = asArr(diag?.notes);
  const notes = notesRaw.map((n) => asObj(n)).filter((n): n is Record<string, unknown> => !!n);
  const prose = typeof explanation?.prose === "string" ? explanation.prose : null;

  const payload: ConsoleProjectionPayload = {
    objective_egp,
    objective_p,
    status: isStr(artifact.status) ? artifact.status : null,
    certificate: {
      verdict: isStr(cert?.verdict) ? cert!.verdict as string : (cert?.verdict === null ? null : null),
      gap: toNumOrStr(cert?.gap),
      bound_p: toNumOrStr(cert?.bound_p),
      violation_count: isNum(cert?.violation_count) ? cert!.violation_count as number : null,
      objective_match: typeof cert?.objective_match === "boolean" ? cert!.objective_match as boolean : null,
    },
    artifactHash: artifactHash.toLowerCase(),
    artifactHashShort: shortHash(artifactHash.toLowerCase()),
    candidateGap: {
      candidates,
      chosenObjectiveP,
      bestAlternative,
      deltaP,
      label: "best alternative strategy the engine ran",
    },
    families,
    tightFamilies,
    headroomFamilies,
    refusals: {
      notes,
      explanation: prose,
      label: "engine's own report",
    },
    runtimePin: {
      python: isStr(runtime?.python) ? runtime!.python as string : null,
      highspy: isStr(runtime?.highspy) ? runtime!.highspy as string : null,
      threads: isNum(runtime?.threads) ? runtime!.threads as number : null,
      random_seed: isNum(runtime?.random_seed) ? runtime!.random_seed as number : null,
      exact_subproblem_gap: toNumOrStr(runtime?.exact_subproblem_gap),
    },
    fixture: {
      hotels: isNum(fixture?.n_hotels) ? fixture!.n_hotels as number : (isNum(fixture?.hotels) ? fixture!.hotels as number : null),
      skus: isNum(fixture?.n_skus) ? fixture!.n_skus as number : (isNum(fixture?.skus) ? fixture!.skus as number : null),
      periods: isNum(fixture?.T) ? fixture!.T as number : (isNum(fixture?.periods) ? fixture!.periods as number : null),
      seed: isNum(fixture?.seed) ? fixture!.seed as number : null,
    },
  };

  return { ok: true, value: payload };
}

export async function recordConsoleProjection(args: {
  tenantId: string; actorId: string; hotelId: string; solverRunId: string;
  rawResult: unknown; profile?: CcpProfileId; now?: () => Date; client: ProjectionClient;
}): Promise<Result<{ id: string; record: ConsoleProjectionRecord }>> {
  const tenantId = isStr(args.tenantId) ? args.tenantId.trim() : "";
  const actorId = isStr(args.actorId) ? args.actorId.trim() : "";
  const hotelId = isStr(args.hotelId) ? args.hotelId.trim() : "";
  const solverRunId = isStr(args.solverRunId) ? args.solverRunId.trim() : "";
  if (!tenantId || !actorId || !hotelId || !solverRunId) return { ok: false, error: "CCP_PROJECTION_SCOPE_INVALID" };
  if (args.profile !== undefined && !isCcpProfileId(args.profile)) return { ok: false, error: "CCP_PROFILE_UNSUPPORTED" };

  const projected = projectCcpArtifact(args.rawResult);
  if (!projected.ok) return projected;

  const summaryShownAt = (args.now ?? (() => new Date()))().toISOString();
  if (!Number.isFinite(Date.parse(summaryShownAt))) return { ok: false, error: "BAD_TIMESTAMP" };

  const record: ConsoleProjectionRecord = {
    kind: CCP_SUMMARY_SHOWN_KIND,
    solverRunId,
    hotelId,
    shownTo: actorId,
    summaryShownAt,
    summarySha256: hashProjectionPayload(projected.value),
    ...(args.profile ? { profile: args.profile } : {}),
    payload: projected.value,
  };

  const row = await args.client.auditLog.create({
    data: { tenantId, actorId, entityId: solverRunId, changes: record },
  });
  if (!row || !isStr(row.id)) return { ok: false, error: "CCP_PROJECTION_WRITE_FAILED" };
  return { ok: true, value: { id: row.id, record } };
}

export function readConsoleProjection(changes: unknown): Result<ConsoleProjectionRecord> {
  const c = asObj(changes);
  if (!c || c.kind !== CCP_SUMMARY_SHOWN_KIND) return { ok: false, error: "CCP_PROJECTION_MISSING" };
  if (!isStr(c.solverRunId) || !isStr(c.hotelId) || !isStr(c.shownTo) || !isStr(c.summaryShownAt) || !isStr(c.summarySha256)) {
    return { ok: false, error: "CCP_PROJECTION_INVALID" };
  }
  if (!/^[a-f0-9]{64}$/i.test(c.summarySha256)) return { ok: false, error: "CCP_PROJECTION_HASH_INVALID" };
  if (c.profile !== undefined && !isCcpProfileId(c.profile)) return { ok: false, error: "CCP_PROFILE_UNSUPPORTED" };
  const payload = asObj(c.payload);
  if (!payload) return { ok: false, error: "CCP_PROJECTION_PAYLOAD_MISSING" };
  // Validate by projecting nothing - payload must be the approved shape; recompute hash.
  const projectedPayload = payload as unknown as ConsoleProjectionPayload;
  const recomputed = hashProjectionPayload(projectedPayload);
  if (recomputed !== String(c.summarySha256).toLowerCase()) return { ok: false, error: "CCP_PROJECTION_HASH_MISMATCH" };
  // Required buyer-safe fields presence check (fail closed)
  if (!isStr(projectedPayload.objective_egp) || !isNumOrStr(projectedPayload.objective_p) || !isStr(projectedPayload.artifactHash)) {
    return { ok: false, error: "CCP_PROJECTION_PAYLOAD_INVALID" };
  }
  return { ok: true, value: c as unknown as ConsoleProjectionRecord };
}

export function projectionDisplayStatus(record: ConsoleProjectionRecord | null, err?: string | null): ConsoleProjectionStatus {
  if (err) return err === "CCP_PROJECTION_MISSING" ? "error" : "error";
  if (!record) return "error";
  const verdict = record.payload.certificate.verdict;
  const status = record.payload.status;
  if (verdict !== "PASS" || !["OPTIMAL", "OPTIMAL_WITHIN_GAP", "FEASIBLE_CERTIFIED", "GAP_EXCEEDS_TOLERANCE"].includes(status ?? "")) return "blocked";
  // Anything recorded is shown as recorded-requires-review until human approval flow happens.
  return "recorded-requires-review";
}
