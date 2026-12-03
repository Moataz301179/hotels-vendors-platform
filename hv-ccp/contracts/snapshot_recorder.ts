// Server-only approved-input snapshot recorder. Never import into a mobile/client bundle.
// Records a named human approval of a scoped CCP run input as an AuditLog row whose
// `changes` shape satisfies the solver route's Snapshot schema exactly. Fail closed:
// blocked adapter output, missing approver identity, or invalid shape is never recorded.
import { createHash } from "node:crypto";
import { HV_CCP_ADAPTER_SAMPLE_LABEL, type HvCcpAdapterResult, type HvCcpBlocker } from "./hv_ccp_adapter.ts";
import { isCcpProfileId, type CcpProfileId } from "./nextjs_ccp_bridge.ts";

export const CCP_RUN_INPUT_APPROVED_KIND = "CCP_RUN_INPUT_APPROVED" as const;

export interface ApprovedRunInputChanges {
  kind: typeof CCP_RUN_INPUT_APPROVED_KIND;
  sample: boolean;
  records: Record<string, unknown>[];
  inputSha256: string;
  approvedByName: string;
  approvedAt: string;
  profile: CcpProfileId;
}

export interface ApprovedRunInputAuditRow {
  id: string;
  tenantId: string;
  actorId: string | null;
  changes: unknown;
}

export interface SnapshotRecorderClient {
  auditLog: {
    create(args: {
      data: {
        tenantId: string;
        actorId: string;
        entityId?: string;
        entityName?: any;
        actionType?: any;
        changes: ApprovedRunInputChanges;
      };
    }): Promise<ApprovedRunInputAuditRow>;
  };
}

export interface RecordApprovedRunInputArgs {
  tenantId: string;
  actorId: string;
  approverName: string;
  adapterOutput: Pick<HvCcpAdapterResult, "records" | "blockers">;
  sample: boolean;
  client: SnapshotRecorderClient;
  now?: () => Date;
  profile?: CcpProfileId;
}

export type RecordApprovedRunInputResult =
  | { ok: true; id: string; changes: ApprovedRunInputChanges }
  | { ok: false; error: string };

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

export function canonicalRecordsJson(records: readonly Record<string, unknown>[]): string {
  return JSON.stringify(records);
}

export function sha256Records(records: readonly Record<string, unknown>[]): string {
  return createHash("sha256").update(canonicalRecordsJson(records), "utf8").digest("hex");
}

function hasUnresolvedBlockers(adapterOutput: Pick<HvCcpAdapterResult, "records" | "blockers">): boolean {
  if (Array.isArray(adapterOutput.blockers) && adapterOutput.blockers.length > 0) return true;
  if (Array.isArray(adapterOutput.records)) {
    return adapterOutput.records.some((r) => {
      const rt = (r as Record<string, unknown>).record_type;
      return rt === "hv_blocker" || rt === "blocker";
    });
  }
  return true; // fail closed on malformed shape
}

function isRecordObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

export async function recordApprovedRunInput(
  args: RecordApprovedRunInputArgs,
): Promise<RecordApprovedRunInputResult> {
  const tenantId = isNonEmptyString(args?.tenantId) ? args.tenantId.trim() : "";
  const actorId = isNonEmptyString(args?.actorId) ? args.actorId.trim() : "";
  const approverName = isNonEmptyString(args?.approverName) ? args.approverName.trim() : "";
  if (!tenantId) return { ok: false, error: "CCP_SNAPSHOT_TENANT_REQUIRED" };
  if (!actorId) return { ok: false, error: "CCP_SNAPSHOT_ACTOR_REQUIRED" };
  if (!approverName) return { ok: false, error: "CCP_SNAPSHOT_APPROVER_NAME_REQUIRED" };

  const adapterOutput = args?.adapterOutput;
  if (!adapterOutput || !Array.isArray(adapterOutput.records) || !Array.isArray(adapterOutput.blockers)) {
    return { ok: false, error: "CCP_SNAPSHOT_ADAPTER_OUTPUT_INVALID" };
  }
  if (hasUnresolvedBlockers(adapterOutput)) {
    return { ok: false, error: "CCP_SNAPSHOT_BLOCKED_INPUT" };
  }
  if (adapterOutput.records.length < 1) {
    return { ok: false, error: "CCP_SNAPSHOT_RECORDS_REQUIRED" };
  }
  if (!adapterOutput.records.every(isRecordObject)) {
    return { ok: false, error: "CCP_SNAPSHOT_RECORD_INVALID" };
  }
  if (typeof args.sample !== "boolean") {
    return { ok: false, error: "CCP_SNAPSHOT_SAMPLE_FLAG_REQUIRED" };
  }
  if (!args.client?.auditLog || typeof args.client.auditLog.create !== "function") {
    return { ok: false, error: "CCP_SNAPSHOT_CLIENT_INVALID" };
  }
  const profile = args.profile ?? "hv_plan_v2";
  if (!isCcpProfileId(profile)) {
    return { ok: false, error: "CCP_SNAPSHOT_PROFILE_INVALID" };
  }

  const approvedAt = (args.now ?? (() => new Date()))().toISOString();
  if (!isNonEmptyString(approvedAt) || Number.isNaN(Date.parse(approvedAt))) {
    return { ok: false, error: "CCP_SNAPSHOT_TIMESTAMP_INVALID" };
  }

  const inputSha256 = sha256Records(adapterOutput.records);
  const changes: ApprovedRunInputChanges = {
    kind: CCP_RUN_INPUT_APPROVED_KIND,
    sample: args.sample,
    records: adapterOutput.records as Record<string, unknown>[],
    inputSha256,
    approvedByName: approverName,
    approvedAt,
    profile,
  };

  const row = await args.client.auditLog.create({
    data: {
      tenantId,
      actorId,
      changes,
    },
  });

  if (!row || !isNonEmptyString(row.id)) {
    return { ok: false, error: "CCP_SNAPSHOT_WRITE_FAILED" };
  }
  return { ok: true, id: row.id, changes };
}

export function assertNoUnresolvedBlockers(blockers: readonly HvCcpBlocker[]): void {
  if (blockers.length > 0) throw new Error("CCP_SNAPSHOT_BLOCKED_INPUT");
  // Defensive: ensure sample labels are present on blockers if any slip through type system.
  for (const b of blockers) {
    if (b.sample_label !== HV_CCP_ADAPTER_SAMPLE_LABEL) throw new Error("CCP_SNAPSHOT_BLOCKER_LABEL_INVALID");
  }
}
