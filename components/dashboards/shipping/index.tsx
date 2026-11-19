// SHIPPING DASHBOARD MODULE (G6 — role-specific, redesigned per DESIGN.md)
// Real dashboard for Carrier / logistics organizations.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Truck, ArrowRight, AlertTriangle, RefreshCw, PackageCheck,
  MapPin, Clock, CheckCircle2, Clipboard, ShieldCheck
} from "lucide-react";
import { requestJson } from "@/lib/v2-http";
import { LoadingPage } from "@/components/dashboards/shared/loading-card";
import { RoleAuditWidget } from "@/components/v2/role-audit-widget";

interface ShipmentSummary {
  total: number;
  inTransit: number;
  delivered: number;
  pending: number;
}

export function ShippingDashboard() {
  const [summary, setSummary] = useState<ShipmentSummary | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    requestJson<{ shipments: any[] }>("/api/v2/shipments")
      .then((shipments) => {
        if (!active) return;
        const rows = shipments.shipments || [];
        setSummary({
          total: rows.length,
          inTransit: rows.filter((r: any) => r.status === "IN_TRANSIT" || r.status === "ASSIGNED").length,
          delivered: rows.filter((r: any) => r.status === "DELIVERED").length,
          pending: rows.filter((r: any) => r.status === "DRAFT" || r.status === "PENDING").length,
        });
      })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load shipment data."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) return <LoadingPage />;
  if (error || !summary) return (
    <div className="workspace-status" role="alert">
      <AlertTriangle size={16} /> {error || "No data available"}
      <button className="btn btn-ghost" onClick={() => window.location.reload()}>Retry</button>
    </div>
  );

  const fmt = (n: number) => n.toLocaleString("en-EG");

  const metricItems = [
    { label: "Total shipment plans", value: fmt(summary.total), icon: Truck, iconBg: "bg-(--ice-100) text-(--ice-400)", description: "Route drafts and active plans" },
    { label: "In Transit", value: fmt(summary.inTransit), icon: MapPin, iconBg: "bg-(--ice-100) text-(--ice-400)", description: "Currently moving or assigned" },
    { label: "Delivered", value: fmt(summary.delivered), icon: CheckCircle2, iconBg: "bg-emerald-100 text-emerald-600", description: "Completed with evidence" },
    { label: "Pending", value: fmt(summary.pending), icon: Clock, iconBg: "bg-(--ice-100) text-(--ice-400)", description: "Awaiting assignment" },
  ];

  const actionItems = [
    { title: "Open delivery tasks", description: "Review assigned movement, timing and delivery instructions.", href: "/carrier", icon: Truck },
    { title: "Review handoff records", description: "Open the authorized order context before recording a handoff.", href: "/orders", icon: PackageCheck },
    { title: "Organization access", description: "Manage the people allowed to record carrier activity.", href: "/security", icon: ShieldCheck },
    { title: "Escalate exceptions", description: "Flag delivery issues from the controlled shipment record.", href: "/orders", icon: Clock }
  ];

  const journeySteps = [
    { step: 1, title: "Receive assignment" },
    { step: 2, title: "Confirm pickup" },
    { step: 3, title: "Update delivery milestone" },
    { step: 4, title: "Attach evidence" },
    { step: 5, title: "Escalate any exception" }
  ];

  return (
    <div className="role-dashboard" data-role="shipping">
      <header className="role-dashboard-hero">
        <div>
          <span className="eyebrow">Carrier workspace</span>
          <h1>Run assigned handoffs with evidence at every milestone.</h1>
          <p className="muted">See only logistics activity assigned to your organization, record pickup and delivery evidence, and escalate exceptions from the controlled shipment record.</p>
        </div>
        <Link href="/carrier" className="role-dashboard-primary">
          <Truck aria-hidden="true" />
          <span>
            <small>Start here</small>
            <strong>Open delivery tasks</strong>
            <em>Review assigned movement, timing and delivery instructions.</em>
          </span>
          <ArrowRight aria-hidden="true" />
        </Link>
      </header>

      <section className="role-dashboard-metrics" aria-label="Carrier workspace status">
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
          <p><CheckCircle2 aria-hidden="true" /> Each milestone keeps its own organization-scoped record.</p>
        </aside>
        <RoleAuditWidget />
      </section>
    </div>
  );
}

export const roleConfig = { role: "shipping", tenantScope: true };
