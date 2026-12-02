// STAGED CONTRACT, NOT WIRED INTO THE APP. Types and guard functions only; no network I/O.
// Not compiled against the product tsconfig (OPEN). Org-scoped Clerk JWT claims + explicit human
// approval before export_approved_po. Every check fails closed.
import { createHash } from "node:crypto";

export interface CcpJwtClaims {
  sub: string;      // Clerk user id
  orgId: string;    // tenant / organisation
  hotelId: string;  // hotel the caller is scoped to
  exp: number;
  iat?: number;
}

export interface ExecutiveSummary {
  lines: [string, string, string]; // output of executive_summary.py, exactly 3 lines
  certificate_verdict: string | null;
  status: string | null;
}

export interface ApprovalRecord {
  approvedBy: string;        // verified named human user id, must equal JWT sub
  approvedAt: string;        // ISO-8601
  summaryShownAt: string;    // when the 3-line summary was displayed to approvedBy
  summarySha256: string;     // sha256 of the exact 3 lines shown (joined by "\n")
  solverRunId: string;
}

export type BridgeError =
  | "MISSING_CLAIMS" | "ORG_MISMATCH" | "HOTEL_MISMATCH" | "BAD_SUMMARY"
  | "NO_HUMAN_APPROVER" | "SUMMARY_NOT_SHOWN" | "SUMMARY_HASH_MISMATCH" | "RUN_MISMATCH"
  | "CERT_NOT_PASS" | "TOKEN_EXPIRED" | "BAD_TIMESTAMP";

export type Result<T> = { ok: true; value: T } | { ok: false; error: BridgeError };

declare const authorizedBrand: unique symbol;
/** Only authorizeExport() returns this; export_approved_po accepts nothing else. */
export interface AuthorizedExport {
  readonly [authorizedBrand]: true;
  readonly solverRunId: string;
  readonly orgId: string;
  readonly hotelId: string;
  readonly approval: ApprovalRecord;
  readonly summarySha256: string;
}

const NON_HUMAN = /^(|system|agent|bot|service|solver)([:_\-].*)?$/i; // defence in depth only

const isStr = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

export function summaryHash(lines: readonly string[]): string {
  return createHash("sha256").update(lines.join("\n"), "utf8").digest("hex");
}

/** Claims must come from a verified Clerk JWT (verification itself is the caller's job). */
export function requireScope(
  claims: Partial<CcpJwtClaims> | null | undefined,
  want: { orgId: string; hotelId: string },
  nowSec: number = Math.floor(Date.now() / 1000),
): Result<CcpJwtClaims> {
  if (!claims || !isStr(claims.sub) || !isStr(claims.orgId) || !isStr(claims.hotelId) ||
      typeof claims.exp !== "number" || !Number.isFinite(claims.exp))
    return { ok: false, error: "MISSING_CLAIMS" };
  if (claims.exp <= nowSec) return { ok: false, error: "TOKEN_EXPIRED" };
  if (claims.orgId !== want.orgId) return { ok: false, error: "ORG_MISMATCH" };
  if (claims.hotelId !== want.hotelId) return { ok: false, error: "HOTEL_MISMATCH" };
  return { ok: true, value: claims as CcpJwtClaims };
}

export function validateSummary(s: ExecutiveSummary | null | undefined): Result<ExecutiveSummary> {
  if (!s || !Array.isArray(s.lines) || s.lines.length !== 3 || s.lines.some((l) => !isStr(l)))
    return { ok: false, error: "BAD_SUMMARY" };
  if (s.certificate_verdict !== "PASS") return { ok: false, error: "CERT_NOT_PASS" };
  return { ok: true, value: s };
}

/**
 * Gate that must succeed before export_approved_po may be called.
 * humanVerified: caller's positive proof (e.g. Clerk user record / role) that claims.sub is a named human.
 */
export function authorizeExport(
  claims: CcpJwtClaims,
  summary: ExecutiveSummary,
  approval: ApprovalRecord | null | undefined,
  solverRunId: string,
  humanVerified: boolean,
): Result<AuthorizedExport> {
  const sv = validateSummary(summary);
  if (!sv.ok) return sv;
  if (humanVerified !== true || !approval || !isStr(approval.approvedBy) ||
      NON_HUMAN.test(approval.approvedBy) || approval.approvedBy !== claims.sub)
    return { ok: false, error: "NO_HUMAN_APPROVER" };
  if (!isStr(solverRunId) || approval.solverRunId !== solverRunId) return { ok: false, error: "RUN_MISMATCH" };
  const shown = Date.parse(approval.summaryShownAt);
  const approved = Date.parse(approval.approvedAt);
  if (!Number.isFinite(shown) || !Number.isFinite(approved)) return { ok: false, error: "BAD_TIMESTAMP" };
  if (shown > approved) return { ok: false, error: "SUMMARY_NOT_SHOWN" };
  const h = summaryHash(summary.lines);
  if (!isStr(approval.summarySha256) || approval.summarySha256.toLowerCase() !== h)
    return { ok: false, error: "SUMMARY_HASH_MISMATCH" };
  return {
    ok: true,
    value: { solverRunId, orgId: claims.orgId, hotelId: claims.hotelId, approval, summarySha256: h } as unknown as AuthorizedExport,
  };
}

/** Contract for the caller: export_approved_po takes only the artifact produced by authorizeExport(). */
export interface ExportApprovedPo {
  (authorized: AuthorizedExport): Promise<unknown>;
}
