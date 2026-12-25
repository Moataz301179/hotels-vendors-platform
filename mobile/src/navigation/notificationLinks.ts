import type { PhoneNotification, PhonePlan } from "../api/hovin";

/**
 * Resolve the destination of an in-app alert from its persisted target.
 *
 * Only routes the phone can actually open are returned. An alert without a
 * target, or with a target type this build does not render, stays a read-only
 * row — it is never guessed from the subject text.
 */
export function hrefForNotification(
  notification: Pick<PhoneNotification, "targetType" | "targetId">,
  workspace: PhonePlan["workspace"],
): string | null {
  const type = notification.targetType?.trim().toUpperCase();
  const id = notification.targetId?.trim();
  if (!type || !id) return null;
  if (type === "ORDER") {
    if (workspace === "hotel" || workspace === "supplier" || workspace === "carrier-code") return `/order/${id}`;
    return null;
  }
  if (type === "RFQ") {
    // Hotels compare recorded quotes; suppliers answer from their inbox.
    if (workspace === "hotel") return `/quotes?rfqId=${encodeURIComponent(id)}`;
    if (workspace === "supplier") return `/respond/${id}`;
    return null;
  }
  return null;
}
