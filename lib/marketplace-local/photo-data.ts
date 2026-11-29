/**
 * Server-only, local-only photo source for the preview slice.
 *
 * Every source image is copied into the repo with rightsStatus PENDING_RIGHTS.
 * No remote fetch, no proxy route, no public/ asset: the bytes are embedded in
 * the server-rendered preview only, and this module is never imported by a
 * client component.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { evaluateProductImage } from "./image-quality";

const PHOTO_DIR = path.join(process.cwd(), "data", "marketplace-local", "photos-pending-rights");

/**
 * Re-check the gate before embedding a photo. A null result makes the caller
 * drop the card; no placeholder, substitute art or stretched crop is rendered.
 */
export async function localPhotoDataUrl(localFile: string): Promise<string | null> {
  const basename = path.basename(localFile);
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9]+$/i.test(basename) || basename !== localFile) {
    throw new Error("INVALID_LOCAL_PHOTO_NAME");
  }
  const bytes = await readFile(path.join(PHOTO_DIR, basename));
  const evaluated = await evaluateProductImage(bytes);
  if (!evaluated.report.ok) return null;
  const resized = await sharp(evaluated.bytes)
    .rotate()
    .resize({ width: 480, withoutEnlargement: true })
    .jpeg({ quality: 86 })
    .toBuffer();
  return `data:image/jpeg;base64,${resized.toString("base64")}`;
}
