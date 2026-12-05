import "server-only";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

/**
 * Private storage for supplier evidence images.
 *
 * The bytes live on disk, outside the web root, under a directory this module
 * owns; nothing under it is reachable by URL. The database row keeps the path,
 * the hash, the content type and the size, and the only way to read a file back
 * is the tenant-scoped route that looks the row up first.
 *
 * The root is configurable so a deployment can put it on a mounted volume:
 * HV_EVIDENCE_DIR. The default sits beside the app and is ignored by git.
 */
export function evidenceRoot(): string {
  const configured = process.env.HV_EVIDENCE_DIR?.trim();
  return configured && configured.length > 0
    ? resolve(configured)
    : resolve(process.cwd(), "storage", "supplier-evidence");
}

function safeSegment(value: string): string {
  return value.replace(/[^A-Za-z0-9_-]/g, "");
}

export async function writeEvidence(
  tenantId: string,
  documentId: string,
  extension: string,
  bytes: Buffer,
): Promise<string> {
  const file = join(evidenceRoot(), safeSegment(tenantId), `${safeSegment(documentId)}.${safeSegment(extension)}`);
  await mkdir(dirname(file), { recursive: true, mode: 0o750 });
  await writeFile(file, bytes, { mode: 0o640 });
  return file;
}

export async function readEvidence(storagePath: string): Promise<Buffer> {
  return readFile(storagePath);
}

export async function removeEvidence(storagePath: string): Promise<void> {
  await unlink(storagePath).catch(() => undefined);
}
