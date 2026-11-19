// FACTORING DASHBOARD MODULE (G6 — role-specific, redesigned per DESIGN.md)
// Real dashboard for Funder / factoring organizations.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  WalletCards, ArrowRight, AlertTriangle, RefreshCw,
  ShieldCheck, TrendingUp, Clock, CheckCircle2, FileText, Clipboard, Receipt
} from "lucide-react";
import { requestJson } from "@/lib/v2-http";
import { LoadingPage } from "@/components/dashboards/shared/loading-card";
import { RoleAuditWidget } from "@/components/v2/role-audit-widget";

interface FundingData {
  fundingRequests: number;
  orders: number;
  pendingInvoices: number;
  totalValue: number;
}

export function FactoringDashboard() {
  const [data, setData] = useState<FundingData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      requestJson<{ metrics: any }>("/api/v2/dashboard"),
      requestJson<{ fundingRequests: any[] }>("/api/v2/funding"),
    ]).then(([dashboard, funding]) => {
      if (!active) return;
      const reqs = funding.fundingRequests || [];
      setData({
        fundingRequests: reqs.length,
        orders: dashboard.metrics?.orders || 0,
        pendingInvoices: reqs.filter((r: any) => r.status === "PENDING" || r.status === "UNDER_REVIEW").length,
        totalValue: reqs.reduce((s: number, r: any) => s + (r.amount || 0), 0),
      });
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load funding data."); })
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
    { label: "Funding requests", value: fmt(data.fundingRequests), icon: WalletCards, iconBg: "bg-(--ice-100) text-(--ice-400)", description: "Records released for your review" },
    { label: "Authorized orders", value: fmt(data.orders), icon: Clipboard, iconBg: "bg-(--ice-100) text-(--ice-400)", description: "Commercial evidence available" },
    { label: "Pending review", value: fmt(data.pendingInvoices), icon: Clock, iconBg: "bg-(--ice-100) text-(--ice-400)", description: "Awaiting funding decision" },
    { label: "Total under review", value: `EGP ${fmt(data.totalValue)}`, icon: TrendingUp, iconBg: "bg-emerald-100 text-emerald-600", description: "Aggregate value of released receivables" },
  ];

  const actionItems = [
    { title: "Review funding records", description: "Open authorized receivable and invoice evidence for assessment.", href: "/funding", icon: WalletCards },
    { title: "Inspect order evidence", description: "Review the authorized purchase and receipt context.", href: "/orders", icon: FileText },
    { title: "Organization access", description: "Manage your organization's controlled access.", href: "/security", icon: ShieldCheck },
    { title: "Settlement tracking", description: "Follow settlement evidence across funded receivables.", href: "/audit", icon: Clock }
  ];

  const journeySteps = [
    { step: 1, title: "Receive authorized referral" },
    { step: 2, title: "Review evidence packet" },
    { step: 3, title: "Record independent decision" },
    { step: 4, title: "Record reconciliation status" }
  ];

  return (
    <div className="role-dashboard" data-role="factoring">
      <header className="role-dashboard-hero">
        <div>
          <span className="eyebrow">Funder workspace</span>
          <h1>Review authorized receivables. Keep decisions independent.</h1>
          <p className="muted">Evaluate only records released to your organization, make independent funding decisions, and follow settlement evidence without changing commercial source records.</p>
        </div>
        <Link href="/funding" className="role-dashboard-primary">
          <WalletCards aria-hidden="true" />
          <span>
            <small>Start here</small>
            <strong>Review funding records</strong>
            <em>Open authorized receivable and invoice evidence for assessment.</em>
          </span>
          <ArrowRight aria-hidden="true" />
        </Link>
      </header>

      <section className="role-dashboard-metrics" aria-label="Funder workspace status">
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
          <p><TrendingUp aria-hidden="true" /> The platform must not represent this as automatic underwriting, credit approval or funder disbursement.</p>
        </aside>
        <RoleAuditWidget />
      </section>
    </div>
  );
}

export const roleConfig = { role: "factoring", tenantScope: true };
