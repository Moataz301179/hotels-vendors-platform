/** Keep the Clerk token on the first-party buyer-safe image proxy only. */
export function buyerImageSource(path: string | undefined, origin: string | null | undefined, token: string | null | undefined) {
  if (!path || !origin || !token || !/^\/api\/v2\/catalog\/products\/[^/]+\/images\/\d+$/.test(path)) return null;
  try {
    const base = new URL(origin);
    if (base.protocol !== "https:" || base.origin !== origin) return null;
    return { uri: `${origin}${path}?w=360`, headers: { Authorization: `Bearer ${token}` } };
  } catch {
    return null;
  }
}
