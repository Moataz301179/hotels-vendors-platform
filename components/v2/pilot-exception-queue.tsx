"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type PilotExceptionView = {
  id: string | null;
  kind: string;
  title: string;
  detail: string;
  amount: string | null;
  currency: string | null;
  verdict: string;
  verdictNote: string | null;
};

const VERDICT_LABEL: Record<string, string> = {
  OPEN: "Open",
  TRUE_POSITIVE: "True positive",
  FALSE_POSITIVE: "False positive",
};

/**
 * The pilot exception queue. A derived exception is marked true or false
 * positive by the person who checked it; the share of true positives and the
 * alerts per week are the signal-to-noise measure in the pilot scorecard.
 */
export function PilotExceptionQueue({ propertyId, exceptions }: { propertyId: string; exceptions: PilotExceptionView[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function mark(exceptionId: string, verdict: "TRUE_POSITIVE" | "FALSE_POSITIVE" | "OPEN") {
    setBusy(exceptionId);
    setError(null);
    try {
      const response = await fetch(`/api/v2/pilot/properties/${encodeURIComponent(propertyId)}/exceptions`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exceptionId, verdict }),
      });
      const body = await response.json().catch(() => null) as { error?: string; message?: string } | null;
      if (!response.ok) {
        setError(body?.message ?? body?.error ?? "Could not mark the exception.");
        return;
      }
      router.refresh();
    } catch {
      setError("The service is unavailable. The marking was not saved.");
    } finally {
      setBusy(null);
    }
  }

  if (exceptions.length === 0) {
    return <p className="ops-lead">No exceptions derived for this period. Receipt gaps and invoice variances appear here when they exist.</p>;
  }

  return (
    <div className="ops-form">
      {exceptions.map((exception) => (
        <article key={exception.id} style={{ display: "grid", gap: 6, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
          <strong>{exception.title}</strong>
          <p className="ops-lead" style={{ margin: 0 }}>{exception.detail}</p>
          <div className="ops-actions">
            <span className="ops-count">{exception.kind.replaceAll("_", " ").toLowerCase()}</span>
            {exception.amount !== null ? <span className="ops-count">{Number(exception.amount).toLocaleString("en-EG")} {exception.currency ?? ""}</span> : null}
            <span className="ops-count" data-verdict={exception.verdict}>{VERDICT_LABEL[exception.verdict] ?? exception.verdict}</span>
            {exception.id !== null ? <>
              <button type="button" className="btn btn-ghost" disabled={busy === exception.id || exception.verdict === "TRUE_POSITIVE"}
                onClick={() => void mark(exception.id!, "TRUE_POSITIVE")}>True positive</button>
              <button type="button" className="btn btn-ghost" disabled={busy === exception.id || exception.verdict === "FALSE_POSITIVE"}
                onClick={() => void mark(exception.id!, "FALSE_POSITIVE")}>False positive</button>
              {exception.verdict !== "OPEN" ? (
                <button type="button" className="btn btn-ghost" disabled={busy === exception.id}
                  onClick={() => void mark(exception.id!, "OPEN")}>Reopen</button>
              ) : null}
            </> : <small>Syncing this exception…</small>}
          </div>
        </article>
      ))}
      {error ? <p role="alert" className="workspace-status">{error}</p> : null}
    </div>
  );
}
