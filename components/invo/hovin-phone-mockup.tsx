import React from "react";
import { PackageSearch, ScanLine, Bell, MapPin, CheckCircle2, Truck, FileCheck } from "lucide-react";

/* Self-contained HOVIN phone mockup — renders the app UI inside a device frame.
   Pure UI chrome + label placeholders (no fabricated order/supplier data). */

export function HovinPhoneMockup() {
  return (
    <div className="relative mx-auto w-[290px] select-none">
      {/* Device frame */}
      <div className="rounded-[2.6rem] border-[10px] border-[var(--hv-border-subtle)] bg-[var(--hv-bg-canvas)] shadow-none overflow-hidden">
        {/* Notch / status */}
        <div className="relative h-9 flex items-center justify-center">
          <div className="w-24 h-6 rounded-full bg-[var(--hv-text-secondary)]" />
          <div className="absolute right-5 top-1/2 -translate-y-1/2 text-[9px] font-mono text-[var(--hv-text-primary)]">9:41</div>
        </div>

        {/* App status bar */}
        <div className="px-4 pb-1 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-none border border-[var(--hv-border-subtle)] bg-[var(--hv-bg-elevated)] flex items-center justify-center">
              <span className="text-[11px] font-bold text-[var(--hv-text-primary)]">H</span>
            </div>
            <span className="text-[12px] font-semibold text-[var(--hv-text-primary)]">HOVIN</span>
          </div>
          <div className="flex items-center gap-2 text-[var(--hv-text-primary)]">
            <Bell size={13} />
            <div className="w-6 h-6 rounded-none bg-[var(--hv-bg-elevated)] border border-[var(--hv-border-subtle)] flex items-center justify-center">
              <span className="text-[9px] font-bold text-[var(--hv-text-primary)]">OP</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-4 pt-2 flex gap-1 bg-[var(--hv-bg-surface)] border-b border-[var(--hv-border-subtle)] pb-2">
          {["Orders", "Deliveries", "Invoices"].map((t, i) => (
            <span key={t} className={`px-2.5 py-1 rounded-none text-[10px] font-semibold ${i === 0 ? "bg-[var(--hv-button-bg)] text-[var(--hv-button-text)]" : "text-[var(--hv-text-secondary)]"}`}>
              {t}
            </span>
          ))}
        </div>

        {/* Orders list */}
        <div className="px-4 py-3 space-y-2.5">
          <Section icon={PackageSearch} label="LIVE ORDER INBOX" pill="2 TO PICK" />
          {[0, 1].map((i) => (
            <div key={i} className="rounded-none border border-[var(--hv-border-subtle)] bg-[var(--hv-bg-elevated)] p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[var(--hv-text-primary)]">Order {8 + i}</span>
                <span className="text-[9px] font-semibold text-[var(--hv-text-secondary)]">HOTEL · READY</span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-[var(--hv-text-primary)]">
                <span className="w-9 h-7 rounded-none border border-[var(--hv-border-subtle)] bg-[var(--hv-bg-surface)]" />
                <span className="text-[10px] leading-tight">Linen pack × 12<br /><span className="text-[var(--hv-text-secondary)]">FM Group · Cairo</span></span>
              </div>
            </div>
          ))}
        </div>

        {/* Dock scan CTA */}
        <div className="mx-4 rounded-none border border-[var(--hv-border-subtle)] bg-[var(--hv-bg-elevated)] p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-none border border-[var(--hv-border-subtle)] bg-[var(--hv-bg-surface)] flex items-center justify-center">
            <ScanLine size={16} className="text-[var(--hv-text-primary)]" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[var(--hv-text-primary)]">Dock Scanner</div>
            <div className="text-[9px] text-[var(--hv-text-secondary)]">Scan QR → GRN · instant credit notes</div>
          </div>
        </div>

        {/* Delivery track */}
        <div className="px-4 py-3 space-y-2.5 pb-8">
          <Section icon={Truck} label="IN TRANSIT" pill="1 TRUCK" />
          <div className="rounded-none border border-[var(--hv-border-subtle)] bg-[var(--hv-bg-elevated)] p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[var(--hv-text-primary)]">Delivery · Sharm Resort</span>
              <span className="text-[9px] font-semibold text-[var(--hv-text-secondary)]">GPS</span>
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              {[0, 1, 2, 3].map((s) => (
                <div key={s} className={`h-1 flex-1 rounded-full ${s < 3 ? "bg-[var(--status-verified)]" : "bg-[var(--hv-border-subtle)]"}`} />
              ))}
            </div>
            <div className="mt-1.5 flex items-center gap-1 text-[9px] text-[var(--hv-text-secondary)]">
              <MapPin size={9} /> En route · ETA 14:20
            </div>
          </div>
        </div>

        {/* Home indicator */}
        <div className="pb-4 pt-1 flex justify-center">
          <div className="w-24 h-1 rounded-full bg-[var(--hv-text-secondary)]" />
        </div>
      </div>

      {/* Floating "cash out" pill */}
      <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-none border border-[var(--hv-border-subtle)] bg-[var(--hv-bg-surface)] text-[var(--hv-text-primary)] text-[11px] font-bold px-4 py-2 shadow-none flex items-center gap-1.5">
        <FileCheck size={12} /> 48h cash-out
        <CheckCircle2 size={12} className="text-[var(--status-verified)]" />
      </div>
    </div>
  );
}

function Section({ icon: Icon, label, pill }: { icon: React.ElementType; label: string; pill: string }) {
  return (
    <div className="flex items-center justify-between px-1">
      <div className="flex items-center gap-1.5 text-[var(--hv-text-secondary)]">
        <Icon size={11} />
        <span className="text-[9px] font-semibold tracking-wider">{label}</span>
      </div>
      <span className="text-[8px] font-bold text-[var(--hv-button-text)] px-1.5 py-0.5 border border-[var(--hv-border-subtle)] rounded-none bg-[var(--hv-button-bg)]">{pill}</span>
    </div>
  );
}