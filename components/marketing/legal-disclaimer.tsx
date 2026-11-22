import Link from "next/link";

/**
 * Standardized financial/legal disclaimer shown beneath financing sections.
 * NO-FAKE-DATA: text describes the regulatory structure without inventing
 * guarantees or figures.
 */
export function LegalDisclaimer() {
  return (
    <div
      aria-label="Regulatory disclaimer"
      className="border-t border-[var(--hv-border)] mt-10 pt-6 text-[11px] leading-relaxed text-[var(--hv-text-secondary)] space-y-2"
    >
      <p>
        Factoring and credit facilities are subject to terms, credit approval, and
        non-recourse limits via FRA-regulated licensed partners under strategic
        facilities like the Suez Canal Bank line. Availability depends on
        underwriting, eligibility, and approved limits. Nothing on this page
        constitutes an offer, guarantee, or financial advice.
      </p>
      <p className="flex flex-wrap gap-x-4 gap-y-1">
        <Link href="/terms" className="text-[var(--status-verified)] hover:underline">Terms of Service</Link>
        <Link href="/privacy" className="text-[var(--status-verified)] hover:underline">Privacy Policy</Link>
        <Link href="/compliance" className="text-[var(--status-verified)] hover:underline">AML/KYC &amp; Compliance</Link>
      </p>
    </div>
  );
}