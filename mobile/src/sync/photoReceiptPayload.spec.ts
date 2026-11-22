import { describe, expect, it, vi } from "vitest";
import type { ReceiptSubmission } from "../api/hovin";
import {
  decodeQueuedReceipt,
  encodeQueuedReceipt,
  resolveReceiptEvidence,
} from "./photoReceiptPayload";

const SUBMISSION: ReceiptSubmission = {
  orderId: "order-1",
  lines: [{ orderItemId: "line-1", receivedQuantity: 2, acceptedQuantity: 1, rejectionReason: "damaged" }],
  evidenceUrls: [],
};

describe("photo-safe queued receipt payloads", () => {
  it("round-trips a local photo URI with the submission", () => {
    const raw = encodeQueuedReceipt(SUBMISSION, "file:///photos/receipt.jpg");
    expect(decodeQueuedReceipt(raw)).toEqual({
      submission: SUBMISSION,
      localPhotoUri: "file:///photos/receipt.jpg",
    });
  });

  it("keeps uploaded evidence ids and clears the local URI", () => {
    const withIds: ReceiptSubmission = { ...SUBMISSION, evidenceFileIds: ["file-123"] };
    const raw = encodeQueuedReceipt(withIds, null);
    expect(decodeQueuedReceipt(raw)).toEqual({ submission: withIds, localPhotoUri: null });
  });

  it("reads legacy bare submissions without inventing a photo", () => {
    expect(decodeQueuedReceipt(JSON.stringify(SUBMISSION))).toEqual({
      submission: SUBMISSION,
      localPhotoUri: null,
    });
  });

  it("treats blank and non-string URIs as absent", () => {
    const raw = JSON.stringify({ v: 1, submission: SUBMISSION, localPhotoUri: "   " });
    expect(decodeQueuedReceipt(raw).localPhotoUri).toBeNull();
  });

  it("uploads a held photo before submit when no server id exists", async () => {
    const upload = vi.fn().mockResolvedValue("file-new");
    const raw = encodeQueuedReceipt(SUBMISSION, "file:///photos/receipt.jpg");
    const resolved = await resolveReceiptEvidence(raw, upload);
    expect(upload).toHaveBeenCalledTimes(1);
    expect(upload).toHaveBeenCalledWith("file:///photos/receipt.jpg");
    expect(resolved).toEqual({ ...SUBMISSION, evidenceFileIds: ["file-new"] });
  });

  it("does not re-upload when evidence ids were already preserved", async () => {
    const upload = vi.fn().mockResolvedValue("file-new");
    const raw = encodeQueuedReceipt(
      { ...SUBMISSION, evidenceFileIds: ["file-123"] },
      "file:///photos/receipt.jpg",
    );
    const resolved = await resolveReceiptEvidence(raw, upload);
    expect(upload).not.toHaveBeenCalled();
    expect(resolved.evidenceFileIds).toEqual(["file-123"]);
  });

  it("submits directly when there is no held photo", async () => {
    const upload = vi.fn().mockResolvedValue("file-new");
    const raw = encodeQueuedReceipt(SUBMISSION, null);
    expect(await resolveReceiptEvidence(raw, upload)).toEqual(SUBMISSION);
    expect(upload).not.toHaveBeenCalled();
  });

  it("propagates an upload failure so the outbox row stays pending", async () => {
    const raw = encodeQueuedReceipt(SUBMISSION, "file:///photos/receipt.jpg");
    await expect(resolveReceiptEvidence(raw, async () => {
      throw new Error("network");
    })).rejects.toThrow("network");
  });
});
