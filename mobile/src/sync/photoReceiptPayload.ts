/**
 * Pure codec for photo-bearing GRN payloads held in the durable outbox.
 *
 * A queued receipt must keep enough evidence to finish the job later: either
 * the server file ids from a completed upload, or the local photo URI so the
 * flusher can upload it first. The idempotency key is carried beside the row
 * by the outbox, never inside this payload.
 */
import type { ReceiptSubmission } from "../api/hovin";

export const QUEUED_RECEIPT_VERSION = 1;

export type QueuedReceipt = {
  submission: ReceiptSubmission;
  localPhotoUri: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function encodeQueuedReceipt(submission: ReceiptSubmission, localPhotoUri: string | null): string {
  return JSON.stringify({
    v: QUEUED_RECEIPT_VERSION,
    submission,
    localPhotoUri: localPhotoUri?.trim() ? localPhotoUri : null,
  });
}

export function decodeQueuedReceipt(raw: string): QueuedReceipt {
  const parsed: unknown = JSON.parse(raw);
  if (isRecord(parsed) && isRecord(parsed.submission)) {
    return {
      submission: parsed.submission as ReceiptSubmission,
      localPhotoUri: typeof parsed.localPhotoUri === "string" && parsed.localPhotoUri.trim() ? parsed.localPhotoUri : null,
    };
  }
  // Legacy rows held a bare ReceiptSubmission and never carried a local URI.
  return { submission: parsed as ReceiptSubmission, localPhotoUri: null };
}

/**
 * Upload only when the queue has a local URI and no server file id yet. Once a
 * file id exists we never re-upload, so a submit retry cannot orphan a second
 * copy of the same photo.
 */
export async function resolveReceiptEvidence(
  raw: string,
  upload: (uri: string) => Promise<string>,
): Promise<ReceiptSubmission> {
  const { submission, localPhotoUri } = decodeQueuedReceipt(raw);
  if (!localPhotoUri || (submission.evidenceFileIds?.length ?? 0) > 0) return submission;
  const fileId = await upload(localPhotoUri);
  return { ...submission, evidenceFileIds: [fileId] };
}
