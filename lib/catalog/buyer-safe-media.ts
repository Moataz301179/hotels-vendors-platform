import { isSupplierOwnedProductMedia } from "@/lib/catalog/owned-product-media";
import { catalogProductImageUrls } from "@/lib/catalog/public-product-images";

type BuyerSafeCatalogMediaInput = { productId: string; images: string | null; imageSourceUrl: string | null; supplierWebsite: string | null };

/** Buyer catalog cards use a first-party path so a supplier host cannot be inferred before commercial disclosure. */
function isFirstPartyImageUrl(url: string) {
  return url.startsWith('/') && !url.startsWith('//');
}

export function buyerSafeCatalogImageUrls({ productId, images, imageSourceUrl, supplierWebsite }: BuyerSafeCatalogMediaInput) {
  const urls = catalogProductImageUrls(images);
  return urls.flatMap((imageUrl, index) => {
    if (isFirstPartyImageUrl(imageUrl)) return [imageUrl];
    if (!imageSourceUrl || !supplierWebsite) return [];
    return isSupplierOwnedProductMedia(imageUrl, imageSourceUrl, supplierWebsite)
      ? [`/api/v2/catalog/products/${encodeURIComponent(productId)}/images/${index}`]
      : [];
  });
}
