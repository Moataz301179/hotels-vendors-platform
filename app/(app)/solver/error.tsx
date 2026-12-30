"use client";

import Link from "next/link";

/**
 * Error boundary for the Solver decision dashboard. An unavailable service is
 * reported as unavailable — never rendered as an empty decision set.
 */
export default function SolverDashboardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="ops-empty" role="alert">
      <strong>The Solver decision dashboard could not be loaded</strong>
      <p>
        The requirement plan or its recorded inputs could not be read. Nothing was changed. Retry, or return to your
        workspace.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <button type="button" className="btn btn-blue" onClick={() => reset()}>
          Retry
        </button>
        <Link className="btn btn-ghost" href="/dashboard">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
