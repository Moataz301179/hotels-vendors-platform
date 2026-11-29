import { readFile } from "node:fs/promises";
import path from "node:path";
import { notFound } from "next/navigation";
import { LocalCatalogue } from "@/components/marketplace-local/catalogue";
import { buildBuyerCatalogue } from "@/lib/marketplace-local/buyer-catalogue";
import { loadCategoryTree } from "@/lib/marketplace-local/category-tree";
import { groupRotations } from "@/lib/marketplace-local/rotation";
import { localPhotoDataUrl } from "@/lib/marketplace-local/photo-data";
import type { ListedProduct } from "@/lib/marketplace-local/seed";

// Local-only review surface. Never indexed, never eligible for publication.
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Local catalogue preview — pending rights",
  robots: { index: false, follow: false },
};

const PER_DEPARTMENT = 3;

function isListedProduct(value: unknown): value is ListedProduct {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    typeof item.unit === "string" &&
    typeof item.departmentKey === "string" &&
    typeof item.qualityScore === "number" &&
    typeof item.photoFile === "string" &&
    item.rightsStatus === "PENDING_RIGHTS" &&
    item.localOnly === true
  );
}

export default async function LocalCataloguePreview({
  searchParams,
}: {
  searchParams: Promise<{ seed?: string | string[] }>;
}) {
  // The route exists in source only so a local reviewer can see the slice.
  if (process.env.NODE_ENV !== "development") notFound();

  const query = await searchParams;
  const requested = Array.isArray(query.seed) ? query.seed[0] : query.seed;
  const windowSeed =
    requested && /^[A-Za-z0-9_-]{1,64}$/.test(requested)
      ? requested
      : new Date().toISOString().slice(0, 10);

  const [treeRaw, seedRaw] = await Promise.all([
    readFile(
      path.join(process.cwd(), "docs", "marketplace", "inputs", "category-tree.json"),
      "utf8",
    ),
    readFile(
      path.join(process.cwd(), "data", "marketplace-local", "catalogue-seed.json"),
      "utf8",
    ),
  ]);

  const tree = loadCategoryTree(JSON.parse(treeRaw) as unknown);
  const seedJson = JSON.parse(seedRaw) as unknown;
  if (typeof seedJson !== "object" || seedJson === null || !("products" in seedJson)) {
    throw new Error("Invalid local catalogue seed");
  }
  const listed = (seedJson as { products: unknown }).products;
  if (!Array.isArray(listed) || !listed.every(isListedProduct)) {
    throw new Error("Invalid local catalogue seed products");
  }

  // Fix the rotation first; only those photos are read and embedded. Cards
  // with no photo are dropped by buildBuyerCatalogue, not replaced with art.
  const selected = groupRotations(tree, listed, windowSeed, PER_DEPARTMENT);
  const photos: Record<string, string> = {};
  for (const department of selected) {
    for (const product of department.products) {
      // A photo that fails the gate at render time is skipped; the buyer
      // payload builder drops the card, and an emptied department stays hidden.
      const photo = await localPhotoDataUrl(product.photoFile);
      if (photo) photos[product.id] = photo;
    }
  }

  const catalogue = buildBuyerCatalogue({
    tree,
    listed,
    photos,
    windowSeed,
    perDepartment: PER_DEPARTMENT,
  });

  return <LocalCatalogue catalogue={catalogue} />;
}
