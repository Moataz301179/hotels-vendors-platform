"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Hotel,
  Store,
  Landmark,
  Truck,
  Loader2,
  Phone,
  FileText,
  Building,
  Package,
  CreditCard,
  MapPin,
  Upload,
  ShoppingCart,
  ExternalLink,
} from "lucide-react";

type PlatformRole = "HOTEL" | "SUPPLIER" | "SHIPPING" | "FACTORING" | "ADMIN";

interface OnboardingStep {
  stepKey: string;
  label: string;
  description: string;
  completed: boolean;
  required: boolean;
  icon: React.ElementType;
  action?: string;
  actionHref?: string;
}

const ROLE_CONFIG: Record<string, { steps: Omit<OnboardingStep, "completed">[]; color: string; icon: React.ElementType }> = {
  HOTEL: {
    color: "var(--accent-base)",
    icon: Hotel,
    steps: [
      { stepKey: "profile_complete", label: "Complete Your Profile", description: "Add your company name, address, and contact details", required: true, icon: Building },
      { stepKey: "phone_verified", label: "Verify Phone Number", description: "We've sent a verification code to your phone", required: true, icon: Phone },
      { stepKey: "kyc_level1", label: "Submit KYC Documents", description: "Upload your Commercial Registry and Tax ID for verification", required: true, icon: FileText },
      { stepKey: "property_added", label: "Add Your First Property", description: "Add your hotel or property details to start ordering", required: true, icon: Hotel },
      { stepKey: "authority_signoff", label: "Review & Sign Authority", description: "Review and sign the platform authority receipt to become eligible", required: true, icon: FileText },
      { stepKey: "eta_setup", label: "Connect ETA Credentials", description: "Connect your Egyptian Tax Authority token for compliant invoicing", required: false, icon: CreditCard, action: "Connect ETA", actionHref: "/hotel/settings" },
      { stepKey: "first_order", label: "Place Your First Order", description: "Browse the catalog and place your first procurement order", required: false, icon: ShoppingCart, action: "Browse Catalog", actionHref: "/hotel/catalog" },
    ],
  },
  SUPPLIER: {
    color: "var(--orange-base)",
    icon: Store,
    steps: [
      { stepKey: "profile_complete", label: "Complete Your Profile", description: "Add your company name, address, and contact details", required: true, icon: Building },
      { stepKey: "phone_verified", label: "Verify Phone Number", description: "We've sent a verification code to your phone", required: true, icon: Phone },
      { stepKey: "kyc_level1", label: "Submit KYC Documents", description: "Upload your Commercial Registry and Tax ID for verification", required: true, icon: FileText },
      { stepKey: "product_listed", label: "List Your First Product", description: "Add your first product to the marketplace catalog", required: true, icon: Package, action: "Add Product", actionHref: "/supplier/catalog" },
      { stepKey: "authority_signoff", label: "Review & Sign Authority", description: "Review and sign the platform authority receipt to become eligible", required: true, icon: FileText },
      { stepKey: "oliv_activated", label: "Activate Financing", description: "Activate financing to get paid in 48 hours", required: false, icon: CreditCard, action: "Activate", actionHref: "/supplier/finance" },
    ],
  },
  SHIPPING: {
    color: "var(--info)",
    icon: Truck,
    steps: [
      { stepKey: "profile_complete", label: "Complete Your Profile", description: "Add your company name, address, and contact details", required: true, icon: Building },
      { stepKey: "phone_verified", label: "Verify Phone Number", description: "We've sent a verification code to your phone", required: true, icon: Phone },
      { stepKey: "zones_selected", label: "Select Delivery Zones", description: "Choose the governorates you deliver to", required: true, icon: MapPin },
      { stepKey: "documents_uploaded", label: "Upload Fleet Documents", description: "Upload vehicle registration and insurance documents", required: false, icon: Upload },
      { stepKey: "authority_signoff", label: "Review & Sign Authority", description: "Review and sign the platform authority receipt to become eligible", required: true, icon: FileText },
    ],
  },
  FACTORING: {
    color: "var(--purple-base)",
    icon: Landmark,
    steps: [
      { stepKey: "profile_complete", label: "Complete Your Profile", description: "Add your company name, address, and contact details", required: true, icon: Building },
      { stepKey: "phone_verified", label: "Verify Phone Number", description: "We've sent a verification code to your phone", required: true, icon: Phone },
      { stepKey: "kyc_level2", label: "Submit Financial Documents", description: "Upload bank statements and financial documents", required: true, icon: FileText },
      { stepKey: "authority_signoff", label: "Review & Sign Authority", description: "Review and sign the platform authority receipt to become eligible", required: true, icon: FileText },
    ],
  },
};

export default function OnboardingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [role, setRole] = useState<PlatformRole | null>(null);
  const [steps, setSteps] = useState<OnboardingStep[]>([]);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [eligibilityStatus, setEligibilityStatus] = useState<string | null>(null);
  const [authorityReceiptId, setAuthorityReceiptId] = useState<string | null>(null);
  const [signName, setSignName] = useState("");
  const [signing, setSigning] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receipt, setReceipt] = useState<Record<string, unknown> | null>(null);

  const fetchProgress = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/onboarding/progress");
      const data = await res.json();

      if (data.success && data.data) {
        const { platformRole, steps: apiSteps, eligibilityStatus: elig, authorityReceiptId: receiptId } = data.data;
        setRole(platformRole);
        setEligibilityStatus(elig ?? null);
        setAuthorityReceiptId(receiptId ?? null);

        const config = ROLE_CONFIG[platformRole];
        if (config) {
          const mergedSteps = config.steps.map((step) => {
            const apiStep = apiSteps?.find((s: { stepKey: string; completed?: boolean }) => s.stepKey === step.stepKey);
            return {
              ...step,
              completed: apiStep?.completed || false,
            };
          });
          setSteps(mergedSteps);

          // Find first incomplete step
          const firstIncomplete = mergedSteps.findIndex((s) => !s.completed);
          setCurrentStep(firstIncomplete >= 0 ? firstIncomplete : 0);
        }
      }
    } catch (err) {
      console.error("Failed to fetch onboarding progress:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { void fetchProgress(); }, 0);
    return () => clearTimeout(t);
  }, [fetchProgress]);

  const handleMarkComplete = async (stepKey: string) => {
    setCompleting(true);
    try {
      await fetch("/api/v1/onboarding/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stepKey, completed: true }),
      });
      await fetchProgress();
    } catch (err) {
      console.error("Failed to mark step complete:", err);
    } finally {
      setCompleting(false);
    }
  };

  const handleAuthoritySignoff = async () => {
    if (!signName.trim()) return;
    setSigning(true);
    try {
      const res = await fetch("/api/v1/onboarding/authority-signoff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accepted: true, signedByName: signName.trim(), documentVersion: "v1" }),
      });
      const data = await res.json();
      if (data?.success) await fetchProgress();
    } catch (err) {
      console.error("Failed to sign authority receipt:", err);
    } finally {
      setSigning(false);
    }
  };

  const openReceipt = async () => {
    try {
      const res = await fetch("/api/v1/onboarding/receipt");
      const data = await res.json();
      setReceipt(data?.data?.receipt ?? null);
      setReceiptOpen(true);
    } catch (err) {
      console.error("Failed to load receipt:", err);
    }
  };

  const handleSkipToDashboard = () => {
    if (!role) return;
    const dashboardPath = role === "ADMIN" ? "/admin" : `/${role.toLowerCase()}`;
    router.push(dashboardPath);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "var(--bg)" }}>
        <Loader2 size={32} className="animate-spin" style={{ color: "var(--accent-base)" }} />
      </div>
    );
  }

  if (!role || !ROLE_CONFIG[role]) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "var(--bg)" }}>
        <div className="text-center space-y-4">
          <p className="text-foreground-secondary">Unable to load onboarding progress.</p>
          <Link href="/login" className="text-accent-base hover:opacity-80 text-sm font-medium">
            Sign in again
          </Link>
        </div>
      </div>
    );
  }

  const config = ROLE_CONFIG[role];
  const RoleIcon = config.icon;
  const completedCount = steps.filter((s) => s.completed).length;
  const requiredCount = steps.filter((s) => s.required).length;
  const requiredCompleted = steps.filter((s) => s.required && s.completed).length;
  const allRequiredComplete = requiredCompleted === requiredCount;
  const progressPercent = requiredCount > 0 ? Math.round((requiredCompleted / requiredCount) * 100) : 0;

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--bg)" }}>
      <div className="max-w-2xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-10">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ backgroundColor: config.color, opacity: 0.9 }}
          >
            <RoleIcon size={28} color="#fff" />
          </div>
          <h1 className="text-[28px] font-semibold text-foreground tracking-tight">
            Welcome to HOVIN
          </h1>
          <p className="mt-2 text-[14px] text-foreground-secondary">
            Complete these steps to unlock the full platform experience
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12px] text-foreground-muted">
              {completedCount} of {steps.length} steps completed
            </span>
            <span className="text-[12px] font-medium" style={{ color: config.color }}>
              {progressPercent}% {eligibilityStatus ? `• ${eligibilityStatus}` : ""}
            </span>
          </div>
          <div className="h-2 rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.06)" }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%`, backgroundColor: config.color }}
            />
          </div>
        </div>

        {/* Steps */}
        <div className="space-y-3">
          {steps.map((step, index) => {
            const StepIcon = step.icon;
            const isCurrent = index === currentStep;
            const isActive = isCurrent && !step.completed;

            return (
              <div
                key={step.stepKey}
                className={`rounded-xl border p-4 transition-all ${
                  step.completed
                    ? "border-green-500/20 bg-green-500/5"
                    : isActive
                    ? "border-accent-base/30 bg-accent-base/5"
                    : "border-white/[0.06] bg-white/[0.02]"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{
                      backgroundColor: step.completed
                        ? "rgba(34,197,94,0.1)"
                        : isActive
                        ? `${config.color}15`
                        : "rgba(255,255,255,0.03)",
                    }}
                  >
                    {step.completed ? (
                      <CheckCircle2 size={20} className="text-green-500" />
                    ) : (
                      <StepIcon size={18} style={{ color: isActive ? config.color : "rgba(255,255,255,0.3)" }} />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className={`text-[14px] font-medium ${step.completed ? "text-green-400" : "text-foreground"}`}>
                        {step.label}
                      </h3>
                      {step.required && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/[0.06] text-foreground-muted">
                          Required
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-foreground-muted mt-0.5">{step.description}</p>

                    {step.completed && (
                      <div className="flex items-center gap-1.5 mt-2 text-[11px] text-green-400">
                        <CheckCircle2 size={12} />
                        <span>Completed</span>
                      </div>
                    )}

                    {!step.completed && step.action && (
                      <div className="flex items-center gap-2 mt-3">
                        <Link
                          href={step.actionHref || "#"}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all"
                          style={{
                            backgroundColor: `${config.color}15`,
                            color: config.color,
                          }}
                        >
                          {step.action}
                          <ExternalLink size={11} />
                        </Link>
                        <button
                          onClick={() => handleMarkComplete(step.stepKey)}
                          disabled={completing}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-white/[0.04] text-foreground-muted hover:text-foreground hover:bg-white/[0.06] transition-all disabled:opacity-50"
                        >
                          {completing ? <Loader2 size={11} className="animate-spin" /> : <CheckCircle2 size={11} />}
                          Mark Complete
                        </button>
                      </div>
                    )}

                    {!step.completed && step.stepKey === "authority_signoff" && (
                      <div className="mt-3 space-y-2 rounded-lg border border-white/[0.08] bg-black/20 p-3">
                        <p className="text-[12px] text-foreground-muted">
                          Review & Sign: I confirm I am authorized to act for this tenant and accept the platform authority/compliance terms. A signed receipt is required before ACTIVE_ELIGIBLE status.
                        </p>
                        <input
                          value={signName}
                          onChange={(e) => setSignName(e.target.value)}
                          placeholder="Type your full legal name"
                          className="w-full rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[12px] text-foreground"
                        />
                        <button
                          onClick={handleAuthoritySignoff}
                          disabled={signing || !signName.trim()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-white disabled:opacity-50"
                          style={{ backgroundColor: config.color }}
                        >
                          {signing ? <Loader2 size={11} className="animate-spin" /> : <FileText size={11} />}
                          Sign Authority Receipt
                        </button>
                        {authorityReceiptId && <button onClick={openReceipt} className="text-[11px] text-green-400 underline">View/Download Receipt: {authorityReceiptId}</button>}
                      </div>
                    )}

                    {!step.completed && !step.action && step.stepKey !== "authority_signoff" && (
                      <button
                        onClick={() => handleMarkComplete(step.stepKey)}
                        disabled={completing}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-white/[0.04] text-foreground-muted hover:text-foreground hover:bg-white/[0.06] transition-all mt-3 disabled:opacity-50"
                      >
                        {completing ? <Loader2 size={11} className="animate-spin" /> : <CheckCircle2 size={11} />}
                        Mark Complete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Actions */}
        <div className="mt-8 space-y-3">
          {allRequiredComplete ? (
            <button
              onClick={handleSkipToDashboard}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-[14px] font-semibold text-white transition-all hover:shadow-lg"
              style={{ backgroundColor: config.color }}
            >
              Go to Dashboard
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              onClick={handleSkipToDashboard}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-[13px] font-medium bg-white/[0.04] text-foreground-muted hover:text-foreground hover:bg-white/[0.06] transition-all border border-white/[0.06]"
            >
              Skip for now — complete later
            </button>
          )}
        </div>

        {/* Help */}
        <div className="mt-6 text-center">
          <p className="text-[12px] text-foreground-muted">
            Need help?{" "}
            <Link href="/help" className="text-accent-base hover:opacity-80">
              Contact support
            </Link>
          </p>
        </div>
      </div>
      {receiptOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setReceiptOpen(false)}>
          <div className="max-w-2xl w-full rounded-xl border border-white/[0.08] bg-background p-5" onClick={(e)=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-foreground">Authority Receipt</h3>
              <div className="flex gap-2">
                <button onClick={() => { const blob=new Blob([JSON.stringify(receipt,null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`authority-receipt-${String(receipt?.id||'receipt')}.json`; a.click(); }} className="text-[11px] px-2 py-1 rounded bg-white/[0.06]">Download JSON</button>
                <button onClick={() => setReceiptOpen(false)} className="text-[11px] px-2 py-1 rounded bg-white/[0.06]">Close</button>
              </div>
            </div>
            <pre className="text-[11px] overflow-auto max-h-[60vh] text-foreground-muted">{JSON.stringify(receipt, null, 2)}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
