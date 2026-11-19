// HOTEL DASHBOARD MODULE (G6 — role-specific, redesigned per DESIGN.md)
// Real dashboard for hotel buyers / procurement teams.
// Redesigned with DESIGN.md compliance: warm paper, neutral ramps, ice blue action, plus Jakarta Sans, 1320px max, 4pt grid, Arabic support.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  PackageCheck, ClipboardCheck, FileText, WalletCards, Truck,
  ArrowRight, RefreshCw, AlertTriangle, TrendingUp,
  Clipboard, ShieldCheck
} from "lucide-react";
import { requestJson } from "@/lib/v2-http";
import { MetricTile } from "@/components/dashboards/shared/metric-tile";
import { StatusPill } from "@/components/dashboards/shared/status-pill";
import { RoleAuditWidget } from "@/components/v2/role-audit-widget";
import { EmptyState } from "@/components/dashboards/shared/empty-state";
import { LoadingPage } from "@/components/dashboards/shared/loading-card";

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

// Arabic labels for key UI elements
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

export function HotelDashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState("en"); // default English

  useEffect(() => {
    // Detect user language for UI localization
    const userLang = navigator.language || "en-US";
    setLanguage(userLang.startsWith("ar") ? "ar" : "en");

    let active = true;
    setLoading(true);
    requestJson<DashboardMetrics>("/api/v2/dashboard")
      .then((data) => { if (active) setMetrics(data); })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to load workspace metrics.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) return <LoadingPage />;
  if (error || !metrics) return (
    <div className="workspace-status role-dashboard" role="alert">
      <AlertTriangle size={16} /> {error || "No data available"}
      <button className="btn btn-ghost" onClick={() => window.location.reload()}>Retry</button>
    </div>
  );

  const fmt = (n: number) => n.toLocaleString("en-EG");
  const t = (key: keyof typeof arabicLabels) => (language === "ar" ? arabicLabels[key] : key);

  const metricItems = [
    {
      label: t("rfqs"),
      value: fmt(metrics.rfqs),
      trend: undefined,
      icon: Clipboard,
      iconBg: "bg-(--ice-100) text-(--ice-400)",
      description: language === "ar"
        ? "طلبات العروض المفتوحة في عملية الشراء المغلقة"
        : "Open sourcing requests moving through the sealed sourcing workflow."
    },
    {
      label: t("orders"),
      value: fmt(metrics.orders),
      trend: undefined,
      icon: PackageCheck,
      iconBg: "bg-(--ice-100) text-(--ice-400)",
      description: language === "ar"
        ? "سجلات المشتريات المعتمدة وحالة الاستلام"
        : "Authorized purchase records and receipt status."
    },
    {
      label: t("opportunities"),
      value: fmt(metrics.opportunities),
      trend: undefined,
      icon: WalletCards,
      iconBg: "bg-(--ice-100) text-(--ice-400)",
      description: language === "ar"
        ? "الملاحظات المسجلة التي تتطلب مراجعة قبل اتخاذ قرار تجاري"
        : "Opportunity signals that require review before commercial action."
    },
    {
      label: t("potentialSavings"),
      value: `EGP ${fmt(metrics.potentialSavings)}`,
      trend: undefined,
      icon: TrendingUp,
      iconBg: "bg-emerald-100 text-emerald-600",
      description: language === "ar"
        ? `المدخرات المحتملة · المؤكدة: EGP ${fmt(metrics.verifiedSavings)} · المحققة: EGP ${fmt(metrics.realizedSavings)}`
        : `Potential savings. Verified: EGP ${fmt(metrics.verifiedSavings)} · Realized: EGP ${fmt(metrics.realizedSavings)}`
    }
  ];

  const actionItems = [
    {
      title: language === "ar" ? "تصفح الكتالوج" : "Browse catalogue",
      description: language === "ar"
        ? "المراجع المراجعة حسب الفئة. لا يتم الكشف عن هوية البائع قبل الاعتماد."
        : "Reviewed product references by category. No Vendor identity shown before authorization.",
      href: "/workspace/marketplace",
      icon: PackageCheck
    },
    {
      title: language === "ar" ? "مراجعة الطلبات والاستلام" : "Review orders & receiving",
      description: language === "ar"
        ? "تتبع الموافقة، النقل وتسجيل البضائع."
        : "Track approval, dispatch and goods-receipt status.",
      href: "/orders",
      icon: ClipboardCheck
    },
    {
      title: language === "ar" ? "تخطيط الطلب المتكرر" : "Plan repeat demand",
      description: language === "ar"
        ? "مراجعة الطلبات المسجلة قبل دورة الشراء التالية."
        : "Review recorded portfolio demand before the next buying cycle.",
      href: "/demand-aggregation",
      icon: TrendingUp
    },
    {
      title: language === "ar" ? "تفقد الإشارات السوقية" : "Inspect market signals",
      description: language === "ar"
        ? "استخدام الإشارات المسجلة قبل اتخاذ القرار التجاري."
        : "Use recorded intelligence before making a commercial decision.",
      href: "/intelligence",
      icon: WalletCards
    }
  ];

  const journeySteps = [
    { step: 1, title: language === "ar" ? "تصفح أو تصف الحاجة" : "Browse or describe a need" },
    { step: 2, title: language === "ar" ? "إرسال طلب عرض مغلق" : "Send sealed RFQ" },
    { step: 3, title: language === "ar" ? "مراجعة الاستجابات المقارنة" : "Review comparable responses" },
    { step: 4, title: language === "ar" ? "الموافقة على أمر الشراء" : "Approve purchase order" },
    { step: 5, title: language === "ar" ? "تسجيل GRN والفواتير" : "Record GRN and invoice" }
  ];

  return (
    <div className="role-dashboard" data-role="hotel">
      <header className="role-dashboard-hero">
        <div>
          <span className="eyebrow">
            {language === "ar" ? "مجال عمل المشتريات الفندقية" : "Hotel purchasing workspace"}
          </span>
          <h1>{language === "ar" ? "ابدأ من الحاجة. حافظ على كل إمساكية متصلة." : "Start with the requirement. Keep every handoff connected."}</h1>
          <p className="muted">
            {language === "ar"
              ? "تصفح المنتجات المراجعة، جمّع طلبًا، اعتمد القرار التجاري، وتابع أدلة الاستلام دون الكشف عن هوية البائع الخاصة قبل الاعتماد."
              : "Browse reviewed products, assemble a sourcing request, approve the commercial decision, and follow receipt evidence without exposing private Vendor relationships."
            }
          </p>
        </div>
        <Link href="/workspace/marketplace" className="role-dashboard-primary">
          <PackageCheck aria-hidden="true" />
          <span>
            <small>{language === "ar" ? "ابدأ من هنا" : "Start here"}</small>
            <strong>{language === "ar" ? "المصدر الإمدادات" : "Source supplies"}</strong>
            <em>
              {language === "ar"
                ? "تصفح حسب الفئة أو أضف منتجًا معتمدًا إلى طلب الشراء."
                : "Browse by category or add an approved item to a sourcing request."
              }
            </em>
          </span>
          <ArrowRight aria-hidden="true" />
        </Link>
      </header>

      <section className="role-dashboard-metrics" aria-label={language === "ar" ? "حالة عمل الفندق" : "Hotel workspace status"}>
        {metricItems.map((item) => (
          <Link key={item.label} href="/workspace/marketplace" className="card role-dashboard-metric">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
            <small>{item.description}</small>
            <ArrowRight aria-hidden="true" />
          </Link>
        ))}
      </section>

      <section className="role-dashboard-main">
        <div className="role-dashboard-actions">
          <div className="workspace-section-heading">
            <div>
              <span className="eyebrow">
                {language === "ar" ? "إجراءاتك التالية" : "Your next actions"}
              </span>
              <h2>{language === "ar" ? "اختر مهمة واضحة واحدة" : "Choose one clear task."}</h2>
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

        <aside className="card role-dashboard-journey" aria-label={language === "ar" ? "كيف تنتقل الأعمال" : "How work moves"}>
          <span className="eyebrow">{language === "ar" ? "كيف تنتقل الأعمال" : "How work moves"}</span>
          <ol>
            {journeySteps.map((step) => (
              <li key={step.step}>
                <span>{String(step.step).padStart(2, '0')}</span>
                <strong>{step.title}</strong>
              </li>
            ))}
          </ol>
          <p>
            <Truck aria-hidden="true" />
            {language === "ar"
              ? "كل خطوة تحتفظ بسجلها الخاص بالنطاق التنظيمي."
              : " Each step keeps its own organization-scoped record."
            }
          </p>
        </aside>

        <RoleAuditWidget />
      </section>
    </div>
  );
}

export const roleConfig = { role: "hotel", tenantScope: true };
