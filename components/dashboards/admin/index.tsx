// ADMIN DASHBOARD MODULE (G6 — role-specific, redesigned per DESIGN.md)
// Real dashboard for platform administrators.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck, ArrowRight, AlertTriangle, RefreshCw,
  Users, Settings, FileText, Clock, CheckCircle2, TrendingUp, Clipboard, ShieldCheck as ShieldIcon
} from "lucide-react";
import { requestJson } from "@/lib/v2-http";
import { RoleAuditWidget } from "@/components/v2/role-audit-widget";
import { LoadingPage } from "@/components/dashboards/shared/loading-card";

interface AdminData {
  pendingRegistrations: number;
  pendingCatalogReviews: number;
  pendingDirectoryCandidates: number;
  invoiceRows: number;
  paymentRows: number;
  reviewQueues: {
    pendingRegistrations: number;
    pendingCatalogReviews: number;
    pendingDirectoryCandidates: number;
  };
}

export function AdminDashboard() {
  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    requestJson<AdminData>("/api/v2/admin/operations-summary")
      .then((d) => { if (active) setData(d); })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load admin data."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) return <LoadingPage />;
  if (error || !data) return (
    <div className="workspace-status" role="alert">
      <AlertTriangle size={16} /> {error || "No data available"}
      <button className="btn btn-ghost" onClick={() => window.location.reload()}>Retry</button>
    </div>
  );

  const fmt = (n: number) => n.toLocaleString("en-EG");

  const metricItems = [
    { label: "Pending registrations", value: fmt(data.pendingRegistrations), icon: Users, iconBg: "bg-(--ice-100) text-(--ice-400)", description: "Awaiting verification" },
    { label: "Catalogue reviews", value: fmt(data.pendingCatalogReviews), icon: Clipboard, iconBg: "bg-(--ice-100) text-(--ice-400)", description: "Products awaiting publication review" },
    { label: "Directory candidates", value: fmt(data.pendingDirectoryCandidates), icon: ShieldCheck, iconBg: "bg-(--ice-100) text-(--ice-400)", description: "Source observations awaiting permission decision" },
    { label: "Invoice rows", value: fmt(data.invoiceRows), icon: FileText, iconBg: "bg-(--ice-100) text-(--ice-400)", description: "Recorded invoice line items" },
  ];

  const actionItems = [
    { title: "Access & governance", description: "Manage organization access, source governance and verification controls.", href: "/admin", icon: Users },
    { title: "Inspect audit trail", description: "Review recorded security and lifecycle events.", href: "/audit", icon: FileText },
    { title: "Security & access", description: "Review the account and platform security surface.", href: "/admin", icon: ShieldIcon },
    { title: "Operations overview", description: "Review queues, pending work and platform health indicators.", href: "/admin?mode=health", icon: Settings }
  ];

  const journeySteps = [
    { step: 1, title: "Control access" },
    { step: 2, title: "Set governance rules" },
    { step: 3, title: "Review exceptions" },
    { step: 4, title: "Inspect auditable policy changes" }
  ];

  return (
    <div className="role-dashboard" data-role="admin">
      <header className="role-dashboard-hero">
        <div>
          <span className="eyebrow">Network controls</span>
          <h1>Govern access, policy and evidence — not commercial buying.</h1>
          <p className="muted">Admin Control keeps identities, permission rules, source rights and audit events governed. Marketplace, orders, receiving and Vendor stock stay in their operational workspaces.</p>
        </div>
        <Link href="/admin" className="role-dashboard-primary">
          <ShieldCheck aria-hidden="true" />
          <span>
            <small>Start here</small>
            <strong>Open access &amp; governance</strong>
            <em>Manage organization access, source governance and verification controls.</em>
          </span>
          <ArrowRight aria-hidden="true" />
        </Link>
      </header>

      <section className="role-dashboard-metrics" aria-label="Admin workspace status">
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
          <p><CheckCircle2 aria-hidden="true" /> Admin Control does not render marketplace intake, catalogue review, product candidate review, or requirement matching surfaces.</p>
        </aside>
        <RoleAuditWidget />
      </section>
    </div>
  );
}

export const roleConfig = { role: "admin", tenantScope: true };
