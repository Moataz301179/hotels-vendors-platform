type ProductImageRecord = { url?: unknown };

/**
 * Product media has historically been stored as either URL strings or source
 * records with a URL. Public responses expose only absolute HTTP(S) images.
 */
function isPublicImageUrl(url: string) {
  return /^https?:\/\//i.test(url);
}

function extractImageUrl(image: unknown) {
  if (typeof image === 'string') return image;
  if (image && typeof image === 'object') return (image as ProductImageRecord).url;
  return null;
}

export function publicProductImageUrls(images: string | null) {
  try {
    const parsed: unknown = JSON.parse(images ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((image) => {
      const url = extractImageUrl(image);
      return typeof url === 'string' && isPublicImageUrl(url) ? [url] : [];
    });
  } catch {
    return [];
  }
}

/** Catalog-safe URLs include first-party app paths (e.g. seeded supplier uploads) but never protocol-relative or non-http schemes. */
export function catalogProductImageUrls(images: string | null) {
  try {
    const parsed: unknown = JSON.parse(images ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((image) => {
      const url = extractImageUrl(image);
      return typeof url === 'string' && (isPublicImageUrl(url) || (url.startsWith('/') && !url.startsWith('//'))) ? [url] : [];
    });
  } catch {
    return [];
  }
}

export function firstPublicProductImageUrl(images: string | null) {
  return publicProductImageUrls(images)[0] ?? null;
}
