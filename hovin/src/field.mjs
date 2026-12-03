export const schema = `
CREATE TABLE IF NOT EXISTS commands (
 id TEXT PRIMARY KEY, kind TEXT NOT NULL, payload TEXT NOT NULL,
 state TEXT NOT NULL DEFAULT 'queued', detail TEXT, created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS snapshots (name TEXT PRIMARY KEY, value TEXT NOT NULL);
`;

export const COUNT_CAPTURE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function countCaptureExpired(payload, now = Date.now()) {
  if (!payload || typeof payload.capturedAt !== "string") return true;
  const capturedAt = Date.parse(payload.capturedAt);
  return !Number.isFinite(capturedAt) || capturedAt < now - COUNT_CAPTURE_MAX_AGE_MS;
}

export function quantity(value) {
  const digits = String(value)
    .trim()
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632));
  if (!/^\d{1,7}$/.test(digits) || Number(digits) > 1000000) throw Error("quantity");
  return Number(digits);
}

export function receipt(order, entries) {
  if (!order.canRecordReceipt) throw Error("permission");
  const lines = order.items.map((item) => {
    const entry = entries[item.id];
    const receivedQuantity = quantity(entry?.received ?? entry);
    if (receivedQuantity > item.remainingQuantity) throw Error("quantity");
    const rejected = quantity(entry?.rejected || "0");
    if (rejected > receivedQuantity || (rejected && !entry.reason?.trim())) throw Error("quantity");
    return {
      orderItemId: item.id,
      receivedQuantity,
      acceptedQuantity: receivedQuantity - rejected,
      ...(rejected ? { rejectionReason: entry.reason.trim() } : {}),
      ...(entry?.note?.trim() ? { conditionNotes: entry.note.trim() } : {}),
    };
  });
  if (!lines.some((line) => line.receivedQuantity)) throw Error("quantity");
  return { orderId: order.id, lines };
}

export function queue(db, api) {
  let active;
  async function flush() {
    const rows = await db.getAllAsync(
      "SELECT * FROM commands WHERE state='queued' ORDER BY created,rowid",
    );
    for (const row of rows) {
      const payload = JSON.parse(row.payload);
      if (row.kind === "count" && countCaptureExpired(payload)) {
        await db.runAsync(
          "UPDATE commands SET state='review',detail=? WHERE id=?",
          "COUNT_CAPTURE_EXPIRED",
          row.id,
        );
        continue;
      }
      try {
        const path = { count: "/inventory/counts", receipt: "/grn", request: "/rfq" }[row.kind];
        const data = await api(path, "POST", payload, row.id);
        const id = data[{ count: "count", receipt: "grn", request: "rfq" }[row.kind]]?.id;
        if (!id) throw Error("response");
        await db.runAsync("UPDATE commands SET state='sent',detail=? WHERE id=?", id, row.id);
      } catch (e) {
        if (!e.status || e.status === 401 || e.status === 429 || e.status >= 500) break;
        await db.runAsync(
          "UPDATE commands SET state='review',detail=? WHERE id=?",
          e.message,
          row.id,
        );
      }
    }
  }
  return {
    async add(kind, id, payload) {
      if (!["count", "receipt", "request"].includes(kind)) throw Error("onlineOnly");
      await db.runAsync(
        "INSERT INTO commands(id,kind,payload,created) VALUES (?,?,?,?)",
        id,
        kind,
        JSON.stringify(payload),
        Date.now(),
      );
    },
    sync() {
      return (active ??= flush().finally(() => {
        active = undefined;
      }));
    },
    list: () =>
      db.getAllAsync(
        "SELECT id,kind,state,detail,payload,created FROM commands ORDER BY created DESC",
      ),
  };
}

export async function approve(api, id) {
  const result = await api("/orders", "PATCH", { id, status: "APPROVED" });
  if (result.awaitingApproval && result.approvalRecorded) return "awaiting";
  if (result.updated === true) return "approved";
  throw Error("response");
}
