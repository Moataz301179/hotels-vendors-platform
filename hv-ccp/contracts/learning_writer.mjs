// Server-side learning/outcome writer. Parameterized queries only. No secrets.
// Connection string must come from env: HV_LEARNING_DATABASE_URL or DATABASE_URL.
import { randomUUID } from "node:crypto";

export const SAMPLE_LABEL = "Sample";

async function getPgClient() {
  // Dynamic import so tests that don't use DB hop can run without node_modules/pg present.
  const mod = await import("pg");
  return mod.Client ?? mod.default?.Client;
}

function getConnectionString(env = process.env) {
  const cs = env.HV_LEARNING_DATABASE_URL || env.DATABASE_URL;
  if (!cs) throw new Error("HV_LEARNING_DATABASE_URL_REQUIRED");
  return cs;
}

async function withClient(connectionString, fn) {
  const Client = await getPgClient();
  if (!Client) throw new Error("PG_CLIENT_UNAVAILABLE");
  const client = new Client({ connectionString });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

function nowIso() {
  return new Date().toISOString();
}

function baseRow(input, extra = {}) {
  return {
    id: input.id || randomUUID(),
    tenantId: input.tenantId,
    hotelId: input.hotelId,
    sampleLabel: input.sampleLabel || SAMPLE_LABEL,
    recordedAt: input.recordedAt || nowIso(),
    createdAt: input.createdAt || nowIso(),
    ...extra,
  };
}

export async function appendRunLineage(input, opts = {}) {
  const row = baseRow(input, {
    solverRunId: input.solverRunId,
    inputHash: input.inputHash,
    profileHash: input.profileHash ?? null,
    triggeringEvent: input.triggeringEvent,
    triggeringRef: input.triggeringRef ?? null,
    assumptionsJson: JSON.stringify(input.assumptionsJson ?? {}),
    alternativesJson: JSON.stringify(input.alternativesJson ?? []),
    boundGapBps: input.boundGapBps ?? null,
    blocked: Boolean(input.blocked),
    blockerCodesJson: input.blockerCodesJson ? JSON.stringify(input.blockerCodesJson) : null,
  });
  const cs = opts.connectionString || getConnectionString(opts.env);
  const sql = `INSERT INTO "HvCcpRunLineage"
    ("id","tenantId","hotelId","solverRunId","inputHash","profileHash","triggeringEvent","triggeringRef","assumptionsJson","alternativesJson","boundGapBps","blocked","blockerCodesJson","sampleLabel","recordedAt","createdAt")
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11,$12,$13::jsonb,$14,$15,$16) RETURNING "id"`;
  const values = [row.id,row.tenantId,row.hotelId,row.solverRunId,row.inputHash,row.profileHash,row.triggeringEvent,row.triggeringRef,row.assumptionsJson,row.alternativesJson,row.boundGapBps,row.blocked,row.blockerCodesJson,row.sampleLabel,row.recordedAt,row.createdAt];
  return withClient(cs, async (c) => (await c.query(sql, values)).rows[0]);
}

export async function appendDecisionEvent(input, opts = {}) {
  const row = baseRow(input, {
    solverRunId: input.solverRunId,
    action: input.action,
    reasonCode: input.reasonCode ?? null,
    reasonText: input.reasonText ?? null,
    actorId: input.actorId,
    actorRole: input.actorRole ?? null,
    replacementRunId: input.replacementRunId ?? null,
    summaryHash: input.summaryHash ?? null,
    approvalRecordRef: input.approvalRecordRef ?? null,
    originalSnapshotJson: JSON.stringify(input.originalSnapshotJson ?? {}),
  });
  const cs = opts.connectionString || getConnectionString(opts.env);
  const sql = `INSERT INTO "HvCcpDecisionEvent"
    ("id","tenantId","hotelId","solverRunId","action","reasonCode","reasonText","actorId","actorRole","replacementRunId","summaryHash","approvalRecordRef","originalSnapshotJson","sampleLabel","recordedAt","createdAt")
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15,$16) RETURNING "id"`;
  const values = [row.id,row.tenantId,row.hotelId,row.solverRunId,row.action,row.reasonCode,row.reasonText,row.actorId,row.actorRole,row.replacementRunId,row.summaryHash,row.approvalRecordRef,row.originalSnapshotJson,row.sampleLabel,row.recordedAt,row.createdAt];
  return withClient(cs, async (c) => (await c.query(sql, values)).rows[0]);
}

export async function appendExecutedCommitment(input, opts = {}) {
  const row = baseRow(input, {
    solverRunId: input.solverRunId,
    runLineId: input.runLineId,
    quoteVersionId: input.quoteVersionId,
    poLineId: input.poLineId,
    supplierRef: input.supplierRef ?? null,
    sku: input.sku ?? null,
    qty: input.qty,
    unitPricePiastres: String(input.unitPricePiastres),
    lineTotalPiastres: String(input.lineTotalPiastres),
    currency: input.currency,
    promisedLeadDays: input.promisedLeadDays ?? null,
    promisedAt: input.promisedAt ?? null,
    originalSnapshotJson: JSON.stringify(input.originalSnapshotJson ?? {}),
  });
  const cs = opts.connectionString || getConnectionString(opts.env);
  const sql = `INSERT INTO "HvCcpExecutedCommitment"
    ("id","tenantId","hotelId","solverRunId","runLineId","quoteVersionId","poLineId","supplierRef","sku","qty","unitPricePiastres","lineTotalPiastres","currency","promisedLeadDays","promisedAt","originalSnapshotJson","sampleLabel","recordedAt","createdAt")
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16::jsonb,$17,$18,$19) RETURNING "id"`;
  const values = [row.id,row.tenantId,row.hotelId,row.solverRunId,row.runLineId,row.quoteVersionId,row.poLineId,row.supplierRef,row.sku,row.qty,row.unitPricePiastres,row.lineTotalPiastres,row.currency,row.promisedLeadDays,row.promisedAt,row.originalSnapshotJson,row.sampleLabel,row.recordedAt,row.createdAt];
  return withClient(cs, async (c) => (await c.query(sql, values)).rows[0]);
}

export async function appendOutcomeObservation(input, opts = {}) {
  const row = baseRow(input, {
    solverRunId: input.solverRunId ?? null,
    executedCommitmentId: input.executedCommitmentId ?? null,
    runLineId: input.runLineId ?? null,
    poLineId: input.poLineId ?? null,
    promisedQty: input.promisedQty ?? null,
    deliveredQty: input.deliveredQty ?? null,
    acceptedQty: input.acceptedQty ?? null,
    promisedUnitPricePiastres: input.promisedUnitPricePiastres == null ? null : String(input.promisedUnitPricePiastres),
    actualUnitPricePiastres: input.actualUnitPricePiastres == null ? null : String(input.actualUnitPricePiastres),
    promisedLeadDays: input.promisedLeadDays ?? null,
    actualLeadDays: input.actualLeadDays ?? null,
    deliveredAt: input.deliveredAt ?? null,
    varianceReason: input.varianceReason ?? null,
    originalSnapshotJson: JSON.stringify(input.originalSnapshotJson ?? {}),
  });
  const cs = opts.connectionString || getConnectionString(opts.env);
  const sql = `INSERT INTO "HvCcpOutcomeObservation"
    ("id","tenantId","hotelId","solverRunId","executedCommitmentId","runLineId","poLineId","promisedQty","deliveredQty","acceptedQty","promisedUnitPricePiastres","actualUnitPricePiastres","promisedLeadDays","actualLeadDays","deliveredAt","varianceReason","originalSnapshotJson","sampleLabel","recordedAt","createdAt")
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17::jsonb,$18,$19,$20) RETURNING "id"`;
  const values = [row.id,row.tenantId,row.hotelId,row.solverRunId,row.executedCommitmentId,row.runLineId,row.poLineId,row.promisedQty,row.deliveredQty,row.acceptedQty,row.promisedUnitPricePiastres,row.actualUnitPricePiastres,row.promisedLeadDays,row.actualLeadDays,row.deliveredAt,row.varianceReason,row.originalSnapshotJson,row.sampleLabel,row.recordedAt,row.createdAt];
  return withClient(cs, async (c) => (await c.query(sql, values)).rows[0]);
}
