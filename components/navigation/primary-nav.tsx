"use client";

/* PRIMARY NAVIGATION — clean two-tier airline-style header.
   Tier 1: thin top utility strap with a single rotating text line (flickers subtly).
   Tier 2: relaxed main nav bar with roomy, un-congested tabs.
   Light, crisp, flat. Logo untouched. */

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X, ChevronDown, Store, ShieldCheck, Banknote, Cpu, PackageSearch, Hotel, Factory } from "lucide-react";

/* ── The single rotating strap line (tier 1) — cycles our app's product features only ── */
const STRAP_LINES = [
  "Free to start — no subscription for hotels & suppliers",
  "2.0% supplier fee · hotels pay 0",
  "Multi-tier approval matrix · budget locks · AI spend forecasting",
  "RFQ auctions & cross-supplier price comparison built in",
  "Dock camera GRN in the HOVIN app — instant credit notes",
  "ETA e-invoicing & e-waybill compliance, submission-ready",
];

interface NavChild { href: string; icon: React.ElementType; label: string; desc: string; }
interface NavGroup { label: string; children: NavChild[]; }

const GROUPS: NavGroup[] = [
  {
    label: "Platform",
    children: [
      { href: "/platform", icon: Cpu, label: "One Record", desc: "Order, invoice & payment, one file" },
      { href: "/walkthrough", icon: Store, label: "How It Works", desc: "One sourcing workflow, six handoffs" },
      { href: "/hovin", icon: PackageSearch, label: "Exploring HOVIN", desc: "The mobile app for the field, up close" },
    ],
  },
  {
    label: "Marketplace",
    children: [
      { href: "/marketplace", icon: Store, label: "Marketplace", desc: "Browse real supplier SKUs by category" },
      { href: "/catalog", icon: Store, label: "Catalogue", desc: "The full hotel supply catalogue" },
    ],
  },
  {
    label: "Fintech",
    children: [
      { href: "/solutions/funders", icon: Banknote, label: "Payout", desc: "Early payout, funder-decided" },
      { href: "/eta-connect", icon: ShieldCheck, label: "ETA Connect", desc: "e-Invoicing & e-waybill, no rejected lines" },
      { href: "/hotels/join", icon: Hotel, label: "For Hotels", desc: "Approval matrix, budget locks" },
      { href: "/suppliers/join", icon: Factory, label: "For Suppliers", desc: "HOVIN app, verified orders" },
    ],
  },
  {
    label: "About",
    children: [
      { href: "/about", icon: Store, label: "About", desc: "Who we are & the platform story" },
      { href: "/contact", icon: Store, label: "Contact", desc: "Talk to the HOTELSVENDORS team" },
    ],
  },
];

export const NAV_HREFS = GROUPS.flatMap((g) => g.children.map((c) => c.href));

function MegaMenu({ group }: { group: NavGroup }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button className="flex items-center gap-1 text-sm font-medium text-[var(--pal-sage)] hover:text-[var(--pal-charcoal)] transition-colors cursor-pointer bg-transparent py-1.5" style={{ fontFamily: "var(--font-display), sans-serif" }}>
        {group.label}
        <ChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute top-full left-0 mt-1 w-[420px] bg-[var(--pal-ivory)] border border-[var(--pal-taupe)] rounded-lg py-1.5 z-20 shadow-sm">
            {group.children.map((c) => {
              const Icon = c.icon;
              return (
                <Link key={c.href} href={c.href} onClick={() => setOpen(false)} className="flex items-start gap-3 px-4 py-2.5 hover:bg-[var(--pal-ivory)] transition-colors">
                  <div className="w-8 h-8 rounded bg-[var(--pal-ivory)] flex items-center justify-center shrink-0">
                    <Icon size={15} className="text-[var(--pal-gray)]" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-[var(--ink)]">{c.label}</div>
                    <div className="text-xs text-[var(--pal-gray)] mt-0.5">{c.desc}</div>
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export function PrimaryNav() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [strap, setStrap] = useState(0);

  // Rotate the single strap line on an interval (subtle flicker as it swaps)
  useEffect(() => {
    const t = setInterval(() => setStrap((s) => (s + 1) % STRAP_LINES.length), 4500);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[var(--pal-ivory)] border-b border-[var(--pal-taupe)]">
      {/* ▸ Tier 1 — thin utility strap (rgb(171,162,148) taupe, gold flicker text) */}
      <div className="bg-[var(--pal-taupe)]">
        <div className="max-w-7xl mx-auto px-5 lg:px-8 h-8 flex items-center justify-center text-[11px] font-semibold tracking-wide overflow-hidden" style={{ color: "var(--pal-ivory)" }}>
          <span key={strap} className="animate-[strap-flicker_0.5s_ease]">{STRAP_LINES[strap]}</span>
        </div>
      </div>

      {/* ▸ Tier 2 — relaxed main nav bar (white) */}
      <div className="max-w-7xl mx-auto flex items-center justify-between px-5 lg:px-8 py-4">
        <Link href="/" className="flex items-center shrink-0">
          <Image src="/logo-nav-black.svg" alt="HOTELSVENDORS" width={150} height={34} className="h-8 w-auto" priority />
        </Link>

        <nav className="hidden lg:flex items-center gap-8">
          {GROUPS.map((g) => <MegaMenu key={g.label} group={g} />)}
          <Link href="/invo" className="text-sm font-medium text-[var(--pal-sage)] hover:text-[var(--pal-charcoal)] transition-colors" style={{ fontFamily: "var(--font-display), sans-serif" }}>Solution</Link>
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          <Link href="/hovin" className="inline-flex items-center transition-opacity hover:opacity-85">
            <img src="/logo-hovin.png" alt="HOVIN" className="h-8 w-auto object-contain" />
          </Link>
          <Link href="/register" className="text-sm px-5 py-2 bg-[var(--pal-sage)] text-[var(--pal-ivory)] rounded-lg font-semibold hover:bg-[var(--pal-charcoal)] transition-colors">
            Get Started
          </Link>
        </div>

        <button onClick={() => setMobileOpen(!mobileOpen)} className="lg:hidden text-[var(--ink)] p-2" aria-label="Toggle menu">
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--pal-taupe)] bg-[var(--pal-ivory)] px-5 py-4 flex flex-col gap-5">
          {GROUPS.map((g) => (
            <div key={g.label}>
              <div className="text-xs text-[var(--pal-gray)] font-semibold uppercase tracking-wider mb-1.5">{g.label}</div>
              {g.children.map((c) => (
                <Link key={c.href} href={c.href} onClick={() => setMobileOpen(false)} className="block text-sm text-[var(--ink)] hover:text-[var(--ink)] py-1.5">
                  {c.label}
                </Link>
              ))}
            </div>
          ))}
          <Link href="/register" className="text-sm text-center bg-[var(--pal-sage)] text-[var(--pal-ivory)] rounded-md py-2.5 font-semibold hover:bg-[var(--pal-charcoal)]" style={{ fontFamily: "var(--font-display), sans-serif" }}>Get Started</Link>
        </div>
      )}
    </header>
  );
}