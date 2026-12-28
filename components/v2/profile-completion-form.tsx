"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";

export type ProfileCompletionState = {
  orgName: string;
  commercialReg: string;
  taxId: string | null;
  taxStatus: string;
};

const COPY = {
  en: {
    title: "Profile completion",
    lead: "Commercial registration is required before RFQ, purchase orders or funding. Tax-ID verification is granted separately by HotelsVendors. ETA document UUIDs are issued per invoice by the ETA bridge and are not entered here.",
    cr: "Commercial Registration (CR)",
    save: "Save commercial registration",
    saved: "Commercial registration saved.",
    failed: "The commercial registration could not be saved. Try again.",
    recorded: "Recorded",
    missing: "Missing",
    tax: "Tax-ID verification",
    taxId: "Tax ID recorded at onboarding",
    taxStatus: { VERIFIED: "Verified", PENDING: "Pending", REJECTED: "Rejected", UNVERIFIED: "Not submitted" } as Record<string, string>,
    org: "Organisation",
  },
  ar: {
    title: "استكمال الملف",
    lead: "السجل التجاري مطلوب قبل طلب عروض الأسعار أو أوامر الشراء أو التمويل. يتم التحقق من الرقم الضريبي بشكل منفصل، ويُصدر معرّف الضريبة الإلكتروني لكل فاتورة عبر جسر مصلحة الضرائب ولا يُدخل هنا.",
    cr: "السجل التجاري",
    save: "حفظ السجل التجاري",
    saved: "تم حفظ السجل التجاري.",
    failed: "تعذر حفظ السجل التجاري. حاول مرة أخرى.",
    recorded: "مسجّل",
    missing: "غير مسجّل",
    tax: "التحقق من الرقم الضريبي",
    taxId: "الرقم الضريبي المسجّل عند الإعداد",
    taxStatus: { VERIFIED: "موثّق", PENDING: "قيد الانتظار", REJECTED: "مرفوض", UNVERIFIED: "لم يُرسل" } as Record<string, string>,
    org: "المؤسسة",
  },
} as const;

/** Post-approval profile completion form (commercial registration) shown on /account. */
export function ProfileCompletionForm({ initial }: { initial: ProfileCompletionState }) {
  const router = useRouter();
  const { locale } = useLanguage();
  const copy = COPY[locale === "ar" ? "ar" : "en"];
  const [cr, setCr] = useState(initial.commercialReg);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(null);
    if (cr.trim().length < 2) {
      setError("Enter the commercial registration.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/v2/profile/completion", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ commercialReg: cr.trim() }),
      });
      const body = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) {
        setError(body?.error === "PROFILE_NOT_FOUND" ? "The organisation profile is not linked to this account yet." : body?.error ?? copy.failed);
        return;
      }
      setSaved(copy.saved);
      router.refresh();
    } catch {
      setError(copy.failed);
    } finally {
      setBusy(false);
    }
  }

  const taxLabel = copy.taxStatus[initial.taxStatus] ?? initial.taxStatus.toLowerCase();

  return (
    <div className="ops-form" dir={locale === "ar" ? "rtl" : "ltr"}>
      <strong>{copy.title}</strong>
      <p className="ops-lead">{copy.lead}</p>
      <ul className="ops-lead" style={{ margin: 0, paddingInlineStart: 20 }}>
        <li>{copy.org}: {initial.orgName}</li>
        <li>{copy.cr}: {cr.trim().length > 0 ? copy.recorded : copy.missing}</li>
        <li>{copy.tax}: {taxLabel}{initial.taxId ? ` (${initial.taxId})` : ""}</li>
      </ul>
      <form className="ops-form" onSubmit={submit} noValidate>
        <div className="ops-form-grid">
          <label className="ops-field">{copy.cr}
            <input type="text" value={cr} maxLength={100} onChange={(event) => { setCr(event.target.value); setSaved(null); }} required />
          </label>
        </div>
        <div className="ops-actions">
          <button type="submit" className="btn btn-blue" disabled={busy}>{busy ? "…" : copy.save}</button>
        </div>
        {error ? <p role="alert" className="workspace-status">{error}</p> : null}
        {saved ? <p role="status" className="workspace-status">{saved}</p> : null}
      </form>
    </div>
  );
}
