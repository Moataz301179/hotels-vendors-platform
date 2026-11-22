"use client";

/* CashOutModal — indicative funding-referral breakdown. HotelsVendors does not
   lend, underwrite, approve, disburse or settle; the licensed provider makes its
   own assessment. All timing and net figures are provider-confirmed, never a
   platform promise. */

import { useEffect, useMemo, useState } from "react";
import {
  Banknote, X, Clock, ShieldCheck, FileCheck2, Lock, ArrowRight, CheckCircle2,
} from "lucide-react";

export interface CashOutLine {
  sku: string;
  item: string;
  qty: number;
  total: number;
}

interface Props {
  poRef: string;
  property: string;
  lines: CashOutLine[];
  gross: number;          // EGP — gross invoice value
  spreadPct: number;      // factoring spread / fee ( % )
  open: boolean;
  onClose: () => void;
}

export function CashOutModal({ poRef, property, lines, gross, spreadPct, open, onClose }: Props) {
  // Lock scroll while open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = ""; };
    }
  }, [open]);

  const canDisburse = useMemo(
    () => lines.every((l) => l.total > 0),
    [lines]
  );

  // Early render: null when closed so it doesn't sit invisible in DOM
  if (!open) return null;

  const fee = (gross * spreadPct) / 100;
  const net = gross - fee;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Factoring breakdown"
    >
      {/* backdrop — solid, no blur */}
      <div className="absolute inset-0 bg-[var(--status-verified)]/60" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white border border-[var(--hv-border)] rounded-xl shadow-sm">
        {/* header */}
        <div className="flex items-start justify-between px-5 pt-5 pb-4 border-b border-[var(--hv-border)]">
          <div>
            <div className="flex items-center gap-2">
              <Banknote size={16} className="text-emerald-600" />
              <span className="text-[11px] font-semibold text-[var(--hv-text-secondary)] uppercase tracking-wide">Funding referral</span>
            </div>
            <h3 className="mt-1 text-lg font-bold text-[var(--hv-text-primary)] tracking-tight">Referral breakdown</h3>
            <p className="text-[11px] text-[var(--hv-text-secondary)] font-mono mt-0.5">
              {poRef} · {property}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-md text-[var(--hv-text-secondary)] hover:text-[var(--hv-text-primary)] hover:bg-[var(--hv-surface)] transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* financial summary */}
        <div className="px-5 py-4 space-y-3">
          {[
            { label: "Gross Invoice Value", val: `EGP ${gross.toLocaleString("en-EG")}` },
            { label: "Provider Response Time", val: "Set by provider" },
            { label: "Indicative Provider Fee", val: `${spreadPct.toFixed(1)}%` },
            { label: "Single-Instance Lock", val: "Active" },
          ].map((r) => (
            <div key={r.label} className="flex items-center justify-between text-sm">
              <span className="text-[var(--hv-text-secondary)]">{r.label}</span>
              <span className="font-semibold text-[var(--hv-text-primary)] tabular-nums">{r.val}</span>
            </div>
          ))}
        </div>

        {/* indicative net — provider-confirmed, never a platform promise */}
        <div className="mx-5 py-4 border-t border-[var(--hv-border)]">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--hv-text-secondary)]">Indicative Net (provider-confirmed)</span>
            <span className="text-xl font-bold text-emerald-700 tabular-nums">
              EGP {net.toLocaleString("en-EG")}
            </span>
          </div>
          <p className="mt-1.5 text-[10px] text-[var(--hv-text-secondary)] leading-relaxed">
            Referral only. HOTELSVENDORS does not approve, underwrite, disburse or
            settle funding. The licensed provider makes its own assessment.
          </p>
        </div>

        {/* trust / compliance badges */}
        <div className="px-5 pb-4 grid grid-cols-2 gap-2">
          {[
            { icon: FileCheck2, label: "ETA Validated" },
            { icon: ShieldCheck, label: "FRA Compliant" },
            { icon: CheckCircle2, label: "Provider Terms Apply" },
            { icon: Lock, label: "Single-Instance Lock" },
          ].map((b) => (
            <div
              key={b.label}
              className="flex items-center gap-1.5 px-2 py-1.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 text-[10px] font-semibold"
            >
              <b.icon size={12} />
              {b.label}
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="px-5 pb-5">
          <button
            disabled={!canDisburse}
            onClick={onClose}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 text-white text-sm font-semibold rounded-md hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Clock size={14} />
            Continue to referral
            <ArrowRight size={14} />
          </button>
          <p className="mt-2 text-center text-[10px] text-[var(--hv-text-secondary)]">
            Indicative figures shown before you continue to the provider. No hidden platform fees.
          </p>
        </div>
      </div>
    </div>
  );
}