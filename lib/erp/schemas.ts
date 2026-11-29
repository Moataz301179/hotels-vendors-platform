import { z } from "zod";

import { ErpValidationError } from "./errors";
import type { ErpOperation } from "./types";

const connector = z.enum(["OPERA", "SAP"]);
const dryRun = z.boolean().default(true);
const ids = z.array(z.string().min(1)).min(1).max(100);

/**
 * Every body is strict: tenant, actor and permissions are server-derived and
 * must never be accepted from a caller.
 */
export const erpBodySchemas = {
  PUSH_ORDERS: z
    .object({ connector, orderIds: ids, dryRun })
    .strict(),
  PUSH_INVOICES: z
    .object({ connector, invoiceIds: ids, dryRun })
    .strict(),
  PUSH_STOCK_LEVELS: z
    .object({ connector, supplierId: z.string().min(1), productIds: ids.optional(), dryRun })
    .strict(),
  PULL_SUPPLIERS: z
    .object({
      connector,
      supplierIds: ids.optional(),
      changedSince: z.string().datetime().optional(),
      dryRun,
    })
    .strict(),
  PULL_PRODUCTS: z
    .object({
      connector,
      supplierId: z.string().min(1),
      productIds: ids.optional(),
      dryRun,
    })
    .strict(),
} satisfies Record<ErpOperation, z.ZodType>;

export type ErpBodyFor<O extends ErpOperation> = z.infer<(typeof erpBodySchemas)[O]>;
export type ErpRequestBody = ErpBodyFor<ErpOperation>;

export function parseErpBody<O extends ErpOperation>(operation: O, raw: unknown): ErpBodyFor<O> {
  const schema = erpBodySchemas[operation] as unknown as z.ZodType<ErpBodyFor<O>>;
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`)
      .join(", ");
    throw new ErpValidationError(details);
  }
  return parsed.data;
}
