"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Fires once after the pilot close pack mounts: syncs derived exceptions and
 * records an instrumented queue-open (eligibility is enforced server-side).
 * The server page itself stays read-only; a refresh happens only when new
 * exception rows were created.
 */
export function PilotVisitSync({ propertyId, from, to, category }: { propertyId: string; from: string; to: string; category: string }) {
  const router = useRouter();
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    const controller = new AbortController();
    fetch(`/api/v2/pilot/properties/${encodeURIComponent(propertyId)}/sync`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, category }), signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) return;
        const body = await response.json().catch(() => null) as { synced?: number } | null;
        if (body?.synced && body.synced > 0) router.refresh();
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [propertyId, from, to, category, router]);
  return null;
}
