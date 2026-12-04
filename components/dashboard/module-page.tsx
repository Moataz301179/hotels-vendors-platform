"use client";
import { ReactNode } from "react";

export function ModulePage({ title, description, children, loading, error, empty }: { title: string; description?: string; children?: ReactNode; loading?: boolean; error?: string | null; empty?: string | null }) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
        {description && <p className="text-sm text-foreground-muted mt-1">{description}</p>}
      </div>
      {loading && <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-6 text-sm text-foreground-muted">Loading…</div>}
      {!loading && error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-300">{error}</div>}
      {!loading && !error && empty && <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-6 text-sm text-foreground-muted">{empty}</div>}
      {!loading && !error && !empty && children}
    </div>
  );
}
