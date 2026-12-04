// SUPPLIER DASHBOARD MODULE (G6 — role-specific, redesigned per DESIGN.md)
// Real dashboard for Vendor / supplier organizations.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  PackageCheck, ClipboardCheck, FileText, ShieldCheck, ArrowRight,
  AlertTriangle, TrendingUp, RefreshCw, Clipboard, Receipt
} from "lucide-react";
import { requestJson } from "@/lib/v2-http";
import { LoadingPage } from "@/components/dashboards/shared/loading-card";
import { RoleAuditWidget } from "@/components/v2/role-audit-widget";

interface DashboardMetrics {
  orders: number;
  rfqs: number;
  shipments: number;
  fundingRequests: number;
  opportunities: number;
  activeProducts: number;
  activeSuppliers: number;
  realizedSavings: number;
  verifiedSavings: number;
  potentialSavings: number;
}

const arabicLabels = {
  orders: "الطلبات",
  rfqs: "طلبات العروض",
  shipments: "الشحنات",
  fundingRequests: "طلبات التمويل",
  opportunities: "الفرص",
  activeProducts: "المنتجات النشطة",
  activeSuppliers: "الموردين النشطين",
  realizedSavings: "المدخرات المحققة",
  verifiedSavings: "المدخرات المؤكدة",
  potentialSavings: "المدخرات المحتملة",
} as const;

export function SupplierDashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    requestJson<DashboardMetrics>("/api/v2/dashboard")
      .then((data) => { if (active) setMetrics(data); })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load workspace metrics."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) return <LoadingPage />;
  if (error || !metrics) return (
    <div className="workspace-status" role="alert">
      <AlertTriangle size={16} /> {error || "No data available"}
      <button className="btn btn-ghost" onClick={() => window.location.reload()}>Retry</button>
    </div>
  );

  const fmt = (n: number) => n.toLocaleString("en-EG");
  const t = (key: keyof typeof arabicLabels) => (key === "orders" ? "الطلبات" : key);

  const metricItems = [
    { label: "Open assigned RFQs", value: fmt(metrics.rfqs), icon: Clipboard, iconBg: "bg-(--ice-100) text-(--ice-400)", description: "Allocated to your organization and still open. Includes ones you have already answered." },
    { label: "Active catalogue records", value: fmt(metrics.activeProducts), icon: PackageCheck, iconBg: "bg-(--ice-100) text-(--ice-400)", description: "Vendor-owned records with their own publication status." },
    { label: "Orders to fulfil", value: fmt(metrics.orders), icon: ClipboardCheck, iconBg: "bg-(--ice-100) text-(--ice-400)", description: "Confirmed work requiring a controlled handoff." },
    { label: "Active suppliers", value: fmt(metrics.activeSuppliers), icon: ShieldCheck, iconBg: "bg-(--ice-100) text-(--ice-400)", description: "Verified supplier identities in the network." },
  ];

  const actionItems = [
    { title: "Manage catalogue & stock", description: "Add or update your own product evidence, availability and commercial data.", href: "/suppliers", icon: PackageCheck },
    { title: "Upload stock", description: "Upload a stock file, check it, then save it.", href: "/suppliers/stock", icon: FileText },
    { title: "Respond to assigned RFQs", description: "Prepare complete terms only for sourcing events allocated to your organization.", href: "/suppliers#vendor-rfq-title", icon: ClipboardCheck },
    { title: "Confirm fulfilment", description: "Follow confirmed purchase orders and handoff requirements.", href: "/orders", icon: FileText },
    { title: "Prepare ETA records", description: "Review the regulated invoice-record workflow.", href: "/eta-compliance", icon: ShieldCheck }
  ];

  const journeySteps = [
    { step: 1, title: "Maintain catalogue" },
    { step: 2, title: "Receive allocated RFQ" },
    { step: 3, title: "Submit protected commercial terms" },
    { step: 4, title: "Confirm awarded order" },
    { step: 5, title: "Dispatch and resolve exceptions" }
  ];

  return (
    <div className="role-dashboard" data-role="supplier">
      <header className="role-dashboard-hero">
        <div>
          <span className="eyebrow">Vendor workspace</span>
          <h1>Keep your catalogue current. Respond only when work is assigned.</h1>
          <p className="muted">Manage Vendor-owned product data, respond to allocated RFQs, confirm awarded orders, and keep delivery and invoice records connected.</p>
        </div>
        <Link href="/suppliers" className="role-dashboard-primary">
          <PackageCheck aria-hidden="true" />
          <span>
            <small>Start here</small>
            <strong>Manage catalogue &amp; stock</strong>
            <em>Add or update your own product evidence, availability and commercial data.</em>
          </span>
          <ArrowRight aria-hidden="true" />
        </Link>
      </header>

      <section className="role-dashboard-metrics" aria-label="Supplier workspace status">
        {metricItems.map((item) => (
          <div key={item.label} className="card role-dashboard-metric">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
            <small>{item.description}</small>
            <item.icon aria-hidden="true" />
          </div>
        ))}
      </section>

      <section className="role-dashboard-main">
        <div className="role-dashboard-actions">
          <div className="workspace-section-heading">
            <div>
              <span className="eyebrow">Your next actions</span>
              <h2>Choose one clear task.</h2>
            </div>
          </div>
          <div className="role-dashboard-action-grid">
            {actionItems.map((item) => (
              <Link key={item.title} href={item.href} className="card role-dashboard-action">
                <item.icon aria-hidden="true" />
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <span>Open <ArrowRight aria-hidden="true" /></span>
              </Link>
            ))}
          </div>
        </div>
        <aside className="card role-dashboard-journey" aria-label="How work moves">
          <span className="eyebrow">How work moves</span>
          <ol>
            {journeySteps.map((step) => (
              <li key={step.step}>
                <span>{String(step.step).padStart(2, '0')}</span>
                <strong>{step.title}</strong>
              </li>
            ))}
          </ol>
          <p><TrendingUp aria-hidden="true" /> Each commercial response is recorded against the authorised buyer organisation and audited.</p>
        </aside>
        <RoleAuditWidget />
      </section>
    </div>
  );
}

export const roleConfig = { role: "supplier", tenantScope: true };
