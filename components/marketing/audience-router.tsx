"use client";

/* AudienceRouter — smart intent routing below the hero.
   Zero-refresh persona toggle (Hotel / Supplier / Funder), driven by
   ?role=hotel|supplier|funder URL param (or ?ref → supplier persona).
   Each persona surfaces role-specific moats + primary CTAs. */

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Hotel, Store, Landmark, Truck, ArrowRight, CheckCircle2 } from "lucide-react";

type Audience = "hotel" | "supplier" | "funder" | "carrier";

const AUDIENCES: { id: Audience; label: string; icon: React.ElementType; tag: string }[] = [
  { id: "hotel", label: "HOTELS", icon: Hotel, tag: "BUYERS" },
  { id: "supplier", label: "SUPPLIERS", icon: Store, tag: "FULFILLMENT" },
  { id: "funder", label: "FUNDERS", icon: Landmark, tag: "LIQUIDITY" },
  { id: "carrier", label: "CARRIERS", icon: Truck, tag: "LOGISTICS" },
];

const PERSONAS: Record<Audience, { heading: string; points: string[]; ctaPrimary: React.ReactNode; }> = {
  hotel: {
    heading: "Enterprise-grade procurement, purpose-built for multi-property hotel groups.",
    points: [
      "Multi-tier approval matrix — Chef → F&B → Procurement → Finance, routed by dollar threshold",
      "Departmental budget locks & spend guardrails with AI forecasting",
      "Native ETA e-invoicing & e-Waybill compliance, submission-ready",
      "Web dashboard sandbox — run your procurement live before you commit",
    ],
    ctaPrimary: (
      <Link href="/register?type=hotel" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--pal-sage)] var(--pal-ivory) text-sm font-semibold rounded-md hover:bg-[var(--pal-charcoal)]">
        Request Enterprise Demo <ArrowRight size={15} />
      </Link>
    ),
  },
  supplier: {
    heading: "List free, reach every hotel asking for it.",
    points: [
      "Keep more of every order",
      "Early payout through the licensed funder's published target",
      "HOVIN scan-to-fulfill — accept orders, scan, ship from your phone",
      "3× profile verification boost for faster buyer trust",
    ],
    ctaPrimary: (
      <Link href="/register?type=supplier" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--pal-sage)] var(--pal-ivory) text-sm font-semibold rounded-md hover:bg-[var(--pal-charcoal)]">
        Join Free as Vendor <ArrowRight size={15} />
      </Link>
    ),
  },
  funder: {
    heading: "FRA-compliant factoring pool with institutional-grade risk controls.",
    points: [
      "FRA-compliant e-factoring registry with single-instance invoice locks",
      "Licensed funder facility for pooled liquidity",
      "Automated credit-risk scoring on verified GRN-backed invoices",
      "Funder reverse-factoring pool across Egyptian hospitality suppliers",
    ],
    ctaPrimary: (
      <Link href="/funders" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--pal-sage)] var(--pal-ivory) text-sm font-semibold rounded-md hover:bg-[var(--pal-charcoal)]">
        Access Liquidity Portal <ArrowRight size={15} />
      </Link>
    ),
  },
  carrier: {
    heading: "Route freight, dock slots, and deliveries across Egypt's corridors.",
    points: [
      "Accept trip jobs & dock-slot bookings from the field",
      "Live GPS tracking and e-waybill QR verification",
      "Shared freight pooling across resort corridors",
      "Dispatch, proof-of-delivery, and instant credit notes",
    ],
    ctaPrimary: (
      <Link href="/register?type=carrier" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--pal-sage)] var(--pal-ivory) text-sm font-semibold rounded-md hover:bg-[var(--pal-charcoal)]">
        Join as Carrier <ArrowRight size={15} />
      </Link>
    ),
  },
};

export function AudienceRouter() {
  const searchParams = useSearchParams();
  const ref = searchParams.get("ref");
  const paramRole = searchParams.get("role");
  // ?ref is a supplier attribution tie-in; explicit ?role wins.
  const initial: Audience =
    (paramRole as Audience) || (ref ? "supplier" : "hotel") || "hotel";
  const [active, setActive] = useState<Audience>(initial);

  useEffect(() => {
    const r = searchParams.get("role") as Audience | null;
    if (r && ["hotel", "supplier", "funder", "carrier"].includes(r)) setActive(r);
    else if (ref && !r) setActive("supplier");
  }, [searchParams, ref]);

  const persona = PERSONAS[active];

  return (
    <section className="border-b border-[var(--pal-taupe)] bg-[var(--pal-ivory)]">
      <div className="max-w-7xl mx-auto px-5 lg:px-8 py-12">
        {/* Role toggle bar */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          {AUDIENCES.map((a) => {
            const Icon = a.icon;
            const selected = active === a.id;
            return (
              <button
                key={a.id}
                onClick={() => setActive(a.id)}
                className={`flex items-center gap-3 px-4 py-3.5 rounded-lg border text-sm font-semibold transition-all ${
                  selected
                    ? "bg-[var(--pal-sage)] var(--pal-ivory) border-[var(--ink)]"
                    : "bg-[var(--pal-ivory)] text-[var(--pal-gray)] border-[var(--pal-taupe)] hover:border-slate-400"
                }`}
              >
                <Icon size={17} />
                {a.label}
              </button>
            );
          })}
        </div>

        {/* Persona panel */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center" key={active}>
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded border border-[var(--pal-taupe)] bg-[var(--pal-ivory)]/20 text-[var(--pal-gray)] text-[10px] font-semibold uppercase tracking-widest mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-stone-500" /> {AUDIENCES.find((a) => a.id === active)?.tag}
            </div>
            <h3 className="text-2xl font-bold text-[var(--ink)] tracking-tight leading-snug">{persona.heading}</h3>
            <ul className="mt-5 space-y-2.5">
              {persona.points.map((p) => (
                <li key={p} className="flex items-start gap-2.5 text-sm text-[var(--pal-gray)]">
                  <CheckCircle2 size={16} className="text-stone-600 mt-0.5 shrink-0" />
                  {p}
                </li>
              ))}
            </ul>
            <div className="mt-6">{persona.ctaPrimary}</div>
          </div>

          <div className="bg-[var(--pal-ivory)]/20 border border-[var(--pal-taupe)] rounded-xl p-5">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-[var(--pal-gray)] mb-3">
              {active === "hotel" ? "HOTELSVENDORS Web · Hotel"
                : active === "supplier" ? "HOVIN App · Supplier"
                : active === "funder" ? "HOTELSVENDORS Web · Funder"
                : "HOVIN App · Carrier"}
            </div>
            <div className="space-y-2 text-sm text-[var(--pal-gray)]">
              {active === "hotel" && (
                <>
                  <p className="flex justify-between"><span className="text-[var(--pal-gray)]">Approval chain</span><span className="font-medium text-[var(--ink)]">4-tier · auto-routed</span></p>
                  <p className="flex justify-between"><span className="text-[var(--pal-gray)]">Spend forecast</span><span className="font-medium text-stone-700">↓ 8% MoM</span></p>
                  <p className="flex justify-between"><span className="text-[var(--pal-gray)]">ETA invoices</span><span className="font-medium text-stone-700">All submitted</span></p>
                  <p className="flex justify-between"><span className="text-[var(--pal-gray)]">Properties</span><span className="font-medium text-[var(--ink)]">3 managed</span></p>
                </>
              )}
              {active === "supplier" && (
                <>
                  <p className="flex justify-between"><span className="text-[var(--pal-gray)]">Platform + listing fees</span><span className="font-medium text-stone-700">0%</span></p>
                  <p className="flex justify-between"><span className="text-[var(--pal-gray)]">Cash-out</span><span className="font-medium text-[var(--ink)]">Funder target, funder-decided</span></p>
                  <p className="flex justify-between"><span className="text-[var(--pal-gray)]">Profile verification</span><span className="font-medium text-stone-700">3× boost</span></p>
                </>
              )}
              {active === "funder" && (
                <>
                  <p className="flex justify-between"><span className="text-[var(--pal-gray)]">Registry</span><span className="font-medium text-[var(--ink)]">FRA-compliant</span></p>
                  <p className="flex justify-between"><span className="text-[var(--pal-gray)]">Facility</span><span className="font-medium text-[var(--ink)]">Suez Canal Bank</span></p>
                  <p className="flex justify-between"><span className="text-[var(--pal-gray)]">Credit scoring</span><span className="font-medium text-stone-700">Automated</span></p>
                  <p className="flex justify-between"><span className="text-[var(--pal-gray)]">Invoice locks</span><span className="font-medium text-stone-700">Single-instance</span></p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}