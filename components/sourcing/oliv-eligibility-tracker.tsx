"use client";

import { useCallback, useEffect, useState } from "react";
import { Banknote, CheckCircle2, RefreshCw, ShieldCheck, Users, FileSearch, BadgeCheck } from "lucide-react";

/**
 * Supplier Eligibility & Referral Tracker.
 * Reads real eligible suppliers and their referral status.
 * Pre-handoff safe: does not name the licensed funder, never exposes a
 * referral credential, and routes to the readiness wizard rather than a
 * funder URL.
 */

interface EligibleLead {
  name: string;
  taxId?: string;
  hasTrn: boolean;
  annualEgp?: number;
  eligible: boolean;
  reason?: string;
  category?: string;
  city?: string;
  governorate?: string;
}

interface Audit {
  supplierId: string;
  supplierTaxId: string;
  companyName: string;
  referralStatus: string;
  attributionSource: string;
  createdAt: string;
}

interface Payload {
  success: boolean;
  data?: {
    milestone?: { minAnnualEgp: number; eligibleCount: number; eligibleTop: EligibleLead[] };
    audits?: Audit[];
    message?: string;
  };
  error?: string;
}

const fmt = (n?: number) => (n == null ? "—" : "EGP " + n.toLocaleString("en-US"));

export function EligibilityTracker({ tone = "light" }: { tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  const [data, setData] = useState<NonNullable<Payload["data"]> | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const res = await fetch("/api/v2/funding/eligibility");
      const json: Payload = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to load eligibility");
      setData(json.data ?? null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);

  const runMilestone = async () => {
    setRunning(true); setResult(null);
    try {
      const res = await fetch("/api/v2/funding/eligibility", { method: "POST" });
      const json: Payload = await res.json();
      setResult(json.data?.message || "Referral updated.");
      await load();
    } catch (e) {
      setResult("Error: " + (e instanceof Error ? e.message : "unknown"));
    } finally {
      setRunning(false);
    }
  };

  const mil = data?.milestone;

  return (
    <section aria-labelledby="eligibility-heading" className="mt-16">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <p className={`text-[11px] font-semibold uppercase tracking-widest ${dark ? "text-[var(--pal-taupe)]" : "text-[var(--ink)]"`}}>Licensed Funder Referral</p>
          <h2 id="eligibility-heading" className={`text-2xl md:text-3xl font-bold tracking-tight mt-1 ${dark ? "text-[var(--pal-ivory)]" : "text-[var(--ink)]"`}}>
            Supplier Eligibility &amp; Referral Pipeline
          </h2>
          <p className={`text-sm mt-2 max-w-2xl ${dark ? "text-[var(--pal-ivory)]/50" : "text-[var(--pal-gray)]"}`}>
            Real Egyptian suppliers with a TRN and estimated annual revenue ≥ EGP 5M are
            flagged as potentially eligible for a licensed funder's published criteria —
            independent of HOTELSVENDORS signup. HotelsVendors runs the readiness checklist only;
            the licensed funder decides.
          </p>
        </div>
        <button
          onClick={runMilestone}
          disabled={running}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[var(--pal-sage)] text-[var(--pal-ivory)] rounded-lg hover:bg-[var(--pal-charcoal)] disabled:opacity-40 ${dark ? "" : "shadow-sm"}`}
        >
          {running ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Banknote className="w-4 h-4" />}
          {running ? "Referring…" : "Run Readiness Check"}
        </button>
      </div>

      {result && (
        <div className={`text-xs mb-4 px-3 py-2 rounded-md ${String(result).startsWith("Error") ? (dark ? "bg-red-500/10 text-red-300" : "bg-red-50 text-red-700") : (dark ? "bg-stone-500/10 text-stone-300" : "bg-stone-50 text-stone-800")}`}>
          {result}
        </div>
      )}
      {err && <div className={`text-xs mb-4 px-3 py-2 rounded-md ${dark ? "bg-red-500/10 text-red-300" : "bg-red-50 text-red-700"}`}>{err}</div>}

      {loading ? (
        <div className="text-sm text-slate-400">Loading eligibility data…</div>
      ) : mil ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Kpi tone={tone} icon={Users} label="Eligible suppliers" value={String(mil.eligibleCount)} />
            <Kpi tone={tone} icon={BadgeCheck} label="Min annual revenue" value="EGP 5M" />
            <Kpi tone={tone} icon={FileSearch} label="Referral code" value="—" />
            <Kpi tone={tone} icon={ShieldCheck} label="Referred to licensed funder" value={String((data?.audits ?? []).filter(a => a.referralStatus).length)} />
          </div>

          <div className={`${dark ? "bg-[var(--pal-black)] border-white/10" : "bg-[var(--pal-ivory)] border-[var(--pal-taupe)]"} border rounded-xl overflow-hidden`}>
            <div className={`px-5 py-3 border-b text-xs font-semibold uppercase tracking-wider ${dark ? "text-[var(--pal-ivory)]/40 border-[var(--pal-taupe)]/8" : "text-[var(--pal-gray)] border-[var(--pal-taupe)]/20"}`}>
              Top eligible real suppliers
            </div>
            <div className={`divide-y ${dark ? "divide-[var(--pal-ivory)]/6" : "divide-[var(--pal-taupe)]/20"}`}>
              {mil.eligibleTop.map((l) => {
                const referred = (data?.audits ?? []).some(a => a.supplierTaxId === l.taxId);
                return (
                  <div key={l.taxId + l.name} className="px-5 py-3.5 flex flex-wrap items-center gap-x-6 gap-y-2">
                    <div className="min-w-0 flex-1">
                      <div className={`text-sm font-semibold ${dark ? "text-white" : "text-slate-900"}`}>{l.name}</div>
                      <div className={`text-xs ${dark ? "text-white/45" : "text-slate-500"}`}>
                        TRN {l.taxId} · {l.category ?? "—"} · {l.city ?? ""} {l.governorate ?? ""}
                      </div>
                    </div>
                    <div className={`text-sm font-semibold tabular-nums ${dark ? "text-white" : "text-slate-700"}`}>{fmt(l.annualEgp)}</div>
                    <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${
                      referred
                        ? (dark ? "bg-stone-500/10 text-stone-300 border-stone-500/30" : "bg-stone-50 text-stone-700 border-stone-200")
                        : (dark ? "bg-white/5 text-white/50 border-white/10" : "bg-slate-50 text-slate-500 border-slate-200")
                    }`}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {referred ? "Referred to licensed funder" : "Eligible · pending"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <div className="text-sm text-slate-400">No eligibility data.</div>
      )}
    </section>
  );
}

function Kpi({ icon: Icon, label, value, tone }: { icon: React.ElementType; label: string; value: string; tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  return (
    <div className={`${dark ? "bg-[var(--pal-black)] border-white/10" : "bg-[var(--pal-ivory)] border-[var(--pal-taupe)]"} border rounded-xl p-4`}>
      <div className="w-8 h-8 rounded-lg bg-[var(--pal-sage)] flex items-center justify-center mb-2">
        <Icon className="w-4 h-4 text-[var(--pal-ivory)]" />
      </div>
      <div className={`text-lg font-bold tabular-nums ${dark ? "text-[var(--pal-ivory)]" : "text-[var(--pal-black)]"}`}>{value}</div>
      <div className={`text-xs ${dark ? "text-[var(--pal-ivory)]/45" : "text-[var(--pal-gray)]"}`}>{label}</div>
    </div>
  );
}
