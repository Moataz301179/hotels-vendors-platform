import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { PILOT_CATEGORIES, PilotError, pilotPropertyForActor, type PilotActor } from "./access";

const D = Prisma.Decimal;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const PILOT_INVOICE_SOURCES = ["WHATSAPP_PDF", "WHATSAPP_PHOTO", "TEXT_PASTE", "MANUAL"] as const;

const validDay = (value: string) => !Number.isNaN(Date.parse(value + "T00:00:00.000Z"));

export const pilotInvoiceSchema = z.object({
  supplierName: z.string().trim().min(2, "Supplier name is required.").max(200),
  invoiceNumber: z.string().trim().min(1, "Invoice number is required.").max(120),
  invoiceDate: z.string().regex(DAY, "Invoice date must be YYYY-MM-DD."),
  category: z.enum(PILOT_CATEGORIES),
  currency: z.string().trim().regex(/^[A-Za-z]{3}$/, "Currency must be a three-letter code.").transform((value) => value.toUpperCase()).default("EGP"),
  source: z.enum(PILOT_INVOICE_SOURCES),
  sourceReference: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(1000).optional(),
  subtotal: z.number().finite().min(0).max(1_000_000_000_000).optional(),
  tax: z.number().finite().min(0).max(1_000_000_000_000).optional(),
  total: z.number().finite().min(0).max(1_000_000_000_000).optional(),
  lines: z.array(z.object({
    description: z.string().trim().min(1, "Every line needs a description.").max(300),
    category: z.enum(PILOT_CATEGORIES).optional(),
    quantity: z.number().finite().gt(0, "Quantity must be greater than zero.").max(1_000_000_000),
    unit: z.string().trim().max(40).optional(),
    unitPrice: z.number().finite().min(0, "Unit price cannot be negative.").max(1_000_000_000),
  })).min(1, "Add at least one invoice line.").max(200),
}).superRefine((value, context) => {
  if (!validDay(value.invoiceDate)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["invoiceDate"], message: "Invoice date is not a valid calendar date." });
  }
  const computed = value.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  if (computed <= 0 && (value.total ?? 0) <= 0) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["lines"], message: "The invoice total must be greater than zero." });
  }
  if (value.total !== undefined && value.subtotal !== undefined && value.total < value.subtotal) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["total"], message: "Total cannot be less than subtotal." });
  }
});

export type PilotInvoiceInput = z.infer<typeof pilotInvoiceSchema>;

/**
 * Record an external supplier invoice from the money already spent (photo/PDF
 * relayed by the field operator, or pasted text). Tenant and property come
 * from the session actor; the period's invoice lines become the price baseline
 * and the receipt-gap baseline for the close pack.
 */
export async function recordPilotInvoice(actor: PilotActor, propertyId: string, input: PilotInvoiceInput, now = new Date()) {
  const property = await pilotPropertyForActor(actor, propertyId);
  const invoiceDate = new Date(input.invoiceDate + "T00:00:00.000Z");
  const lines = input.lines.map((line) => ({
    description: line.description.trim(),
    category: line.category ?? null,
    quantity: new D(line.quantity),
    unit: line.unit?.trim() || null,
    unitPrice: new D(line.unitPrice).toDecimalPlaces(4),
    lineTotal: new D(line.quantity).times(line.unitPrice).toDecimalPlaces(2, D.ROUND_CEIL),
  }));
  const computedSubtotal = lines.reduce((sum, line) => sum.plus(line.lineTotal), new D(0));
  const tax = new D(input.tax ?? 0).toDecimalPlaces(2);
  const subtotal = input.subtotal !== undefined ? new D(input.subtotal).toDecimalPlaces(2) : computedSubtotal;
  const total = input.total !== undefined ? new D(input.total).toDecimalPlaces(2) : subtotal.plus(tax).toDecimalPlaces(2);

  try {
    const invoice = await prisma.$transaction(async (tx) => {
      const created = await tx.pilotInvoice.create({
        data: {
          tenantId: property.tenantId, propertyId: property.id,
          supplierName: input.supplierName.trim(), invoiceNumber: input.invoiceNumber.trim(), invoiceDate,
          category: input.category, currency: input.currency, subtotal, tax, total,
          source: input.source, sourceReference: input.sourceReference ?? null, notes: input.notes ?? null,
          createdById: actor.id ?? null,
          lines: { create: lines },
        },
        include: { lines: true },
      });
      await appendAuditEntry({
        entityName: "INVOICE",
        entityId: created.id,
        actionType: "CREATED",
        tenantId: property.tenantId,
        actorId: actor.id ?? null,
        actorRole: actor.platformRole,
        changes: {
          kind: "PILOT_INVOICE", propertyId: property.id, supplierName: created.supplierName,
          invoiceNumber: created.invoiceNumber, invoiceDate: input.invoiceDate, category: created.category,
          total: created.total.toString(), lineCount: lines.length, source: created.source,
        },
      }, tx);
      return created;
    }, { isolationLevel: "RepeatableRead" });

    return {
      id: invoice.id, propertyId: property.id, supplierName: invoice.supplierName, invoiceNumber: invoice.invoiceNumber,
      invoiceDate: input.invoiceDate, category: invoice.category, currency: invoice.currency,
      subtotal: invoice.subtotal?.toString() ?? null, tax: invoice.tax?.toString() ?? null, total: invoice.total.toString(),
      source: invoice.source, lineCount: invoice.lines.length,
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new PilotError("DUPLICATE_INVOICE", 409, `Invoice ${input.invoiceNumber} from ${input.supplierName} is already recorded for this property.`);
    }
    throw error;
  }
}
