/**
 * PublisherLogKey — Solver Layer B1a model.
 *
 * Advisory lock on (tenantId, category, sku, publisherSlug). Each key is a
 * SHA-256 hash of the stable row identifiers for storage, with a unique
 * constraint backstop on `keyHash`. Writer (insert) advisory lock on the key.
 */
export const publisherLogKeyRow = {
  tenantId: "TEXT NOT NULL",
  category: "TEXT NOT NULL",
  sku: "TEXT NOT NULL",
  publisherSlug: "TEXT NOT NULL",
  keyHash: "TEXT NOT NULL UNIQUE",
  rowHash: "TEXT NOT NULL",
  createdAt: "TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP",
} as const;

export const PublisherLogKeyModel = "PublisherLogKey";
