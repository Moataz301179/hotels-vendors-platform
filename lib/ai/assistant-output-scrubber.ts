/**
 * Assistant output guardrail.
 *
 * Model output is untrusted. Even in authenticated workspace mode it must not
 * echo internal tool names, Prisma CUIDs, raw JSON, or backend field names into
 * user-facing chat. Public mode is isolated separately, but this is the final
 * defence-in-depth boundary before text is shown or persisted.
 */

const CUID_REGEX = /\bc[0-9a-z]{24}\b/gi;

const INTERNAL_TOKENS: Array<[RegExp, string]> = [
  [/\bspend_snapshot\b/gi, "spend summary"],
  [/\brfq_pipeline\b/gi, "RFQ status"],
  [/\binventory_alerts\b/gi, "stock alerts"],
  [/\bopportunity_snapshot\b/gi, "opportunity summary"],
  [/\bcashflow_alerts\b/gi, "cash-flow alerts"],
  [/\bcatalog_snapshot\b/gi, "catalog summary"],
  [/\bfee_calculation\b/gi, "fee estimate"],
  [/\bbyStatus\b/gi, "by status"],
  [/\bobservedAt\b/gi, "when observed"],
  [/\borderCount\b/gi, "order count"],
  [/\borderTotal\b/gi, "order total"],
  [/\bactiveVerifiedProducts\b/gi, "verified products"],
  [/\bverifiedActiveSuppliers\b/gi, "verified suppliers"],
  [/\bopenProductIntelligenceOpportunities\b/gi, "open opportunities"],
  [/\boverdueInvoiceCount\b/gi, "overdue invoice count"],
  [/\boverdueAmount\b/gi, "overdue amount"],
  [/\binvoiceNumber\b/gi, "invoice number"],
  [/\bclaimedRateTotal\b/gi, "estimated total"],
  [/\bhypotheticalTotal\b/gi, "hypothetical total"],
  [/\billustrativeTotal\b/gi, "illustrative total"],
  [/\bamountSource\b/gi, "amount source"],
  [/\bparsed_from_question\b/gi, "from your question"],
  [/\bsource\s*=\s*prisma\b/gi, "from the system"],
  [/\bscope\s*=\s*tenant\s*:/gi, "scope: your organization"],
];

export function scrubAssistantOutput(text: string): { text: string; internalLeakScrubbed: boolean } {
  let result = text;

  // Remove JSON/record dumps first, including nested objects.
  for (let pass = 0; pass < 4; pass += 1) {
    const next = result.replace(/\{[^{}]{0,6000}?\}/g, " ");
    if (next === result) break;
    result = next;
  }

  for (const [pattern, replacement] of INTERNAL_TOKENS) {
    result = result.replace(pattern, replacement);
  }
  result = result.replace(CUID_REGEX, "your organization");

  // Normalise whitespace left by removed braces/tokens.
  result = result.replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();

  return {
    text: result,
    internalLeakScrubbed: result !== text.trim(),
  };
}
