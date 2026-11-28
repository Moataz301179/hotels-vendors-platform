import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { isSupplierOwnedProductMedia } from "@/lib/catalog/owned-product-media";
import { catalogProductImageUrls } from "@/lib/catalog/public-product-images";
import { hasResolvedProductEvidence } from "@/lib/catalog/resolved-product-evidence";
import { isGenuineSupplier, isSyntheticProductName } from "@/lib/catalog/synthetic-supplier";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export async function GET(request: Request, { params }: { params: Promise<{ productId: string; imageIndex: string }> }) {
  const actor = await getActor();
  if (!actor) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "HOTEL") return Response.json({ error: "BUYER_CATALOG_ACCESS_REQUIRED" }, { status: 403 });

  const { productId, imageIndex } = await params;
  const index = Number(imageIndex);
  if (!Number.isSafeInteger(index) || index < 0) return Response.json({ error: "CATALOG_IMAGE_NOT_FOUND" }, { status: 404 });

  const product = await prisma.product.findFirst({
    where: { id: productId, status: "ACTIVE", isPublicReady: true, publicationStatus: "PUBLISHED", deletedAt: null, source: { not: "FIXTURE" }, supplier: { status: "ACTIVE", isVerified: true, deletedAt: null } },
    select: { id: true, name: true, images: true, sourceKey: true, supplier: { select: { name: true, website: true } } },
  });
  if (!product || !isGenuineSupplier(product.supplier) || isSyntheticProductName(product.name) || !await hasResolvedProductEvidence(prisma, product)) {
    return Response.json({ error: "CATALOG_IMAGE_NOT_FOUND" }, { status: 404 });
  }
  const imageUrl = catalogProductImageUrls(product.images)[index];
  if (!imageUrl) return Response.json({ error: "CATALOG_IMAGE_NOT_FOUND" }, { status: 404 });
  if (imageUrl.startsWith('/')) return Response.redirect(new URL(imageUrl, request.url), 307);
  if (!product.sourceKey || !isSupplierOwnedProductMedia(imageUrl, product.sourceKey, product.supplier.website)) return Response.json({ error: "CATALOG_IMAGE_NOT_FOUND" }, { status: 404 });

  let imageResponse: Response;
  try { imageResponse = await fetch(imageUrl, { redirect: "manual", headers: { accept: "image/*" }, signal: AbortSignal.timeout(5_000) }); }
  catch { return Response.json({ error: "CATALOG_IMAGE_UNAVAILABLE" }, { status: 502 }); }
  const contentType = imageResponse.headers.get("content-type") ?? "";
  const contentLength = Number(imageResponse.headers.get("content-length") ?? "0");
  if (!imageResponse.ok || !contentType.startsWith("image/") || (Number.isFinite(contentLength) && contentLength > MAX_IMAGE_BYTES)) return Response.json({ error: "CATALOG_IMAGE_UNAVAILABLE" }, { status: 502 });

  const baseHeaders = { "content-type": contentType, "cache-control": "private, max-age=300", "x-content-type-options": "nosniff" };
  const requestedWidth = Number(new URL(request.url).searchParams.get("w") ?? "0");

  // Resized variants keep the catalog download proportional to its display size.
  // Absence of the resizer degrades to the original bytes rather than failing.
  if (requestedWidth >= 80 && requestedWidth <= 1600) {
    try {
      const sharp = (await import("sharp")).default;
      const buffer = Buffer.from(await imageResponse.arrayBuffer());
      const resized = await sharp(buffer).resize({ width: requestedWidth, withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
      return new Response(resized, { status: 200, headers: { ...baseHeaders, "content-type": "image/jpeg" } });
    } catch {
      // fall through to the original image
    }
  }

  return new Response(imageResponse.body, { status: 200, headers: baseHeaders });
}
