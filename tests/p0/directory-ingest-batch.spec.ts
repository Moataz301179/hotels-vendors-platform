import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  directorySourceFindUnique: vi.fn(), directorySourceCreate: vi.fn(),
  candidateFindUnique: vi.fn(), candidateCreate: vi.fn(),
  profileFindFirst: vi.fn(), profileCreate: vi.fn(),
  supplierFindUnique: vi.fn(), supplierCreate: vi.fn(),
  productCreate: vi.fn(),
  evidenceCreate: vi.fn(),
  auditAppend: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: {
  directorySource: { findUnique: m.directorySourceFindUnique, create: m.directorySourceCreate },
  directoryCandidate: { findUnique: m.candidateFindUnique, create: m.candidateCreate },
  directoryProfile: { findFirst: m.profileFindFirst, create: m.profileCreate },
  supplier: { findUnique: m.supplierFindUnique, create: m.supplierCreate },
  product: { create: m.productCreate },
  evidenceRecord: { create: m.evidenceCreate },
} }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.auditAppend }));

import { ingestDirectoryBatch, refusalsFor, type IngestBatch } from "@/lib/directory/ingest-batch";

const baseBatch = (): IngestBatch => ({
  tenantId: "tenant-1",
  sourceUrl: "https://vendor.example/catalog",
  sourceType: "VENDOR_AUTHORIZED_HORECA_CATALOG",
  permissionStatus: "PERMITTED",
  supplier: { name: "Nile Food Trading Co.", email: "sales@nilefood.example", city: "Cairo", governorate: "Cairo", isVerified: true },
  items: [{ sourceRecordKey: "SKU-77", name: "Long-grain rice 25kg", category: "F_AND_B", images: ["https://img/rice.jpg"], publish: true, reviewedBy: "catalogue-review", priceEgp: 1850 }],
});

describe("directory batch ingestion (persisted)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.directorySourceFindUnique.mockResolvedValue({ id: "src-1", sourceUrl: "https://vendor.example/catalog" });
    m.candidateFindUnique.mockResolvedValue(null);
    m.candidateCreate.mockImplementation((args: { data: { name: string } }) => Promise.resolve({ id: `cand-${args.data.name}` }));
    m.profileFindFirst.mockResolvedValue(null);
    m.profileCreate.mockResolvedValue({ id: "prof-1" });
    m.supplierFindUnique.mockResolvedValue({ id: "sup-1", isVerified: true, status: "ACTIVE" });
    m.supplierCreate.mockResolvedValue({ id: "sup-2" });
    m.productCreate.mockImplementation((args: { data: { sourceKey: string | null } }) => Promise.resolve({ id: `prod-${args.data.sourceKey}`, sku: "HV-X" }));
    m.evidenceCreate.mockResolvedValue({ id: "ev-1" });
    m.auditAppend.mockResolvedValue("audit-1");
  });

  it("creates candidate + profile + product with resolved evidence and audit entry", async () => {
    const result = await ingestDirectoryBatch(baseBatch());
    expect(result.candidatesCreated).toBe(1);
    expect(result.productsCreated).toBe(1);
    expect(result.evidenceCreated).toBe(1);
    expect(result.productIds).toHaveLength(1);

    expect(m.evidenceCreate.mock.calls[0][0].data).toMatchObject({ entityName: "PRODUCT", status: "RESOLVED", sourceUrl: "https://vendor.example/catalog", sourceReference: "SKU-77" });
    // evidence source key must match the product's sourceKey — the marketplace filter joins on it
    expect(m.productCreate.mock.calls[0][0].data.sourceKey).toBe("https://vendor.example/catalog");
    expect(m.auditAppend).toHaveBeenCalledTimes(1);
  });

  it("skips duplicate fingerprints without rewriting anything", async () => {
    m.candidateFindUnique.mockResolvedValue({ id: "exists" });
    const result = await ingestDirectoryBatch(baseBatch());
    expect(result.duplicatesSkipped).toBe(1);
    expect(result.candidatesCreated).toBe(0);
    expect(result.productsCreated).toBe(0);
    expect(m.candidateCreate).not.toHaveBeenCalled();
  });

  it("keeps publish-eligible items unresolved when the source is not PERMITTED", async () => {
    const result = await ingestDirectoryBatch({ ...baseBatch(), permissionStatus: "PERMISSION_UNKNOWN" });
    expect(result.productsCreated).toBe(0);
    expect(m.productCreate).not.toHaveBeenCalled();
    expect(m.evidenceCreate).not.toHaveBeenCalled();
    // candidate is still retained as research
    expect(result.candidatesCreated).toBe(1);
  });

  it("refuses whole batches whose sourceType is outside the allowed public classes", () => {
    const refusal = refusalsFor({ ...baseBatch(), sourceType: "OPEN_WEB_SCRRAPE" });
    expect(refusal.join(" ")).toContain("sourceType");
  });

  it("does not mint a verified supplier where verification is not claimed", async () => {
    m.supplierFindUnique.mockResolvedValue(null);
    const result = await ingestDirectoryBatch({
      ...baseBatch(),
      supplier: { name: "Delta Linen Co.", email: "orders@deltalinen.example", city: "Tanta", governorate: "Gharbia", isVerified: false },
    });
    expect(m.supplierCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "PENDING", isVerified: false }) }));
    expect(result.productsCreated).toBe(0);
  });

  it("never grants inline verification: a claimed-verified supplier lands PENDING and its products are refused", async () => {
    m.supplierFindUnique.mockResolvedValue(null);
    const result = await ingestDirectoryBatch(baseBatch()); // claims isVerified: true
    expect(m.supplierCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "PENDING", isVerified: false }) }));
    expect(result.productsCreated).toBe(0);
    expect(result.evidenceCreated).toBe(0);
    expect(m.productCreate).not.toHaveBeenCalled();
    expect(result.productsRefused.join(" ")).toMatch(/onboarding verification/);
  });

  it("refuses products for an existing supplier that claims verification it does not hold", async () => {
    m.supplierFindUnique.mockResolvedValue({ id: "sup-pending", isVerified: false, status: "PENDING" });
    const result = await ingestDirectoryBatch(baseBatch());
    expect(result.productsCreated).toBe(0);
    expect(m.productCreate).not.toHaveBeenCalled();
    expect(result.productsRefused.join(" ")).toMatch(/not a verified ACTIVE supplier/);
  });

  it("stores price only when provided and leaves it sealed otherwise", async () => {
    await ingestDirectoryBatch(baseBatch());
    expect(m.productCreate.mock.calls[0][0].data.unitPrice).toBe(1850);
    await ingestDirectoryBatch({ ...baseBatch(), items: [{ name: "Bath gel 30ml case", category: "GUEST_SUPPLIES", images: [], publish: true, reviewedBy: "reviewer" }] });
    expect(m.productCreate.mock.calls[1][0].data.unitPrice).toBeUndefined();
  });
});
