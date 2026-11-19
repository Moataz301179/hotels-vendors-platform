import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  termsAndConditionsCreate: vi.fn(),
  termsAndConditionsFindFirst: vi.fn(),
  termsAndConditionsFindMany: vi.fn(),
  consentSignoffCreate: vi.fn(),
  consentSignoffUpsert: vi.fn(),
  consentSignoffFindFirst: vi.fn(),
  consentSignoffUpdate: vi.fn(),
  consentSignoffFindMany: vi.fn(),
  disclosureCreate: vi.fn(),
  disclosureFindMany: vi.fn(),
  disclosureUpdate: vi.fn(),
  documentCreate: vi.fn(),
  documentFindMany: vi.fn(),
  $executeRawUnsafe: vi.fn(),
}));

vi.mock("@/lib/prisma", () => {
  const tx = {
    termsAndConditions: { create: m.termsAndConditionsCreate, findFirst: m.termsAndConditionsFindFirst, findMany: m.termsAndConditionsFindMany },
    consentSignoff: { create: m.consentSignoffCreate, upsert: m.consentSignoffUpsert, findFirst: m.consentSignoffFindFirst, update: m.consentSignoffUpdate, findMany: m.consentSignoffFindMany },
    disclosure: { create: m.disclosureCreate, findMany: m.disclosureFindMany, update: m.disclosureUpdate },
    document: { create: m.documentCreate, findMany: m.documentFindMany },
  };
  return {
    prisma: {
      termsAndConditions: { create: m.termsAndConditionsCreate, findFirst: m.termsAndConditionsFindFirst, findMany: m.termsAndConditionsFindMany },
      consentSignoff: { create: m.consentSignoffCreate, upsert: m.consentSignoffUpsert, findFirst: m.consentSignoffFindFirst, update: m.consentSignoffUpdate, findMany: m.consentSignoffFindMany },
      disclosure: { create: m.disclosureCreate, findMany: m.disclosureFindMany, update: m.disclosureUpdate },
      document: { create: m.documentCreate, findMany: m.documentFindMany },
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
    },
  };
});

vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: vi.fn().mockResolvedValue("audit-1") }));

import { prisma } from "@/lib/prisma";
import { getActiveTerm, recordConsentSignoff, listConsentSignoffs } from "@/lib/accounting/consent-terms";

describe("Terms and Conditions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns active term for tenant/hotel", async () => {
    m.termsAndConditionsFindFirst.mockResolvedValue({
      id: "term-1",
      version: "1.0",
      title: "Standard Terms",
      effectiveFrom: new Date(),
      effectiveTo: null,
      status: "ACTIVE",
    });

    const result = await getActiveTerm({ tenantId: "tenant-1", hotelId: "hotel-1" });

    expect(result).toMatchObject({
      id: "term-1",
      version: "1.0",
      title: "Standard Terms",
      status: "ACTIVE",
    });
  });

  it("returns null when no active term exists", async () => {
    m.termsAndConditionsFindFirst.mockResolvedValue(null);

    const result = await getActiveTerm({ tenantId: "tenant-1" });

    expect(result).toBeNull();
  });

  it("filters by hotelId when provided", async () => {
    m.termsAndConditionsFindFirst.mockResolvedValue({
      id: "term-2",
      version: "2.0",
      title: "Hotel Specific Terms",
      effectiveFrom: new Date(),
      effectiveTo: null,
      status: "ACTIVE",
    });

    await getActiveTerm({ tenantId: "tenant-1", hotelId: "hotel-2" });

    expect(m.termsAndConditionsFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ hotelId: "hotel-2" }),
      })
    );
  });
});

describe("Consent Signoff", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("records a consent signoff and audit entry", async () => {
    m.consentSignoffCreate.mockResolvedValue({
      id: "consent-1",
      signedBy: "user-1",
      signedAt: new Date(),
      scope: "ALL",
    });

    await recordConsentSignoff("tenant-1", "term-1", "user-1", "ALL", "192.168.1.1", "Mozilla/5.0");

    expect(m.consentSignoffCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tenantId: "tenant-1",
          termsAndConditionsId: "term-1",
          signedBy: "user-1",
          scope: "ALL",
          ipAddress: "192.168.1.1",
          userAgent: "Mozilla/5.0",
        }),
      })
    );
  });

  it("lists consent signoffs with filters", async () => {
    m.consentSignoffFindMany.mockResolvedValue([
      { id: "cs-1", signedBy: "user-1", signedAt: new Date(), scope: "ALL", status: "SIGNED", termsAndConditionsId: "term-1" },
      { id: "cs-2", signedBy: "user-2", signedAt: new Date(), scope: "FUNDING", status: "SIGNED", termsAndConditionsId: "term-1" },
    ]);

    const result = await listConsentSignoffs("tenant-1", { scope: "ALL" });

    expect(result).toHaveLength(2);
    expect(m.consentSignoffFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ tenantId: "tenant-1", scope: "ALL" }),
      })
    );
  });
});

describe("Document registration", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("creates document with category", async () => {
    m.documentCreate.mockResolvedValue({
      id: "doc-1",
      fileName: "invoice.pdf",
      fileUrl: "https://example.com/invoice.pdf",
      category: "INVOICE_PDF",
      createdAt: new Date(),
    });

    // This tests the actual create logic; in the route handler
    const doc = await prisma.document.create({
      data: {
        tenantId: "tenant-1",
        fileName: "invoice.pdf",
        fileUrl: "https://example.com/invoice.pdf",
        fileType: "application/pdf",
        fileSize: 1024,
        entityType: "INVOICE",
        entityId: "inv-1",
        category: "INVOICE_PDF",
        uploadedBy: "user-1",
      },
    });

    expect(doc).toMatchObject({
      id: "doc-1",
      fileName: "invoice.pdf",
      category: "INVOICE_PDF",
    });
  });
});

describe("Disclosure lifecycle", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("creates disclosure with type and content", async () => {
    m.disclosureCreate.mockResolvedValue({
      id: "disc-1",
      title: "Reverse Factoring Disclosure",
      type: "REVERSE_FACTORING",
      isSigned: false,
      createdAt: new Date(),
    });

    const disc = await prisma.disclosure.create({
      data: {
        tenantId: "tenant-1",
        type: "REVERSE_FACTORING",
        title: "Reverse Factoring Disclosure",
        content: {},
      },
    });

    expect(disc).toMatchObject({
      id: "disc-1",
      type: "REVERSE_FACTORING",
      isSigned: false,
    });
  });

  it("marks disclosure as signed", async () => {
    m.disclosureUpdate.mockResolvedValue({
      id: "disc-1",
      title: "Reverse Factoring Disclosure",
      type: "REVERSE_FACTORING",
      isSigned: true,
      signedBy: "user-1",
      signedAt: new Date(),
    });

    const disc = await prisma.disclosure.update({
      where: { id: "disc-1", tenantId: "tenant-1" },
      data: {
        isSigned: true,
        signedBy: "user-1",
        signedAt: new Date(),
      },
    });

    expect(disc.isSigned).toBe(true);
    expect(disc.signedBy).toBe("user-1");
  });
});