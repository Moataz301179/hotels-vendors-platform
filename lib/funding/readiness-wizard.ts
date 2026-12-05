/**
 * Guided readiness wizard — published eligibility gates and verdict logic.
 *
 * This module is safe to load on both server and client: it contains no funder
 * identity, no credential and no personal data.
 *
 * ── What this wizard is ──────────────────────────────────────────────────────
 * A readiness checklist. It tells a member whether they *may meet the published
 * application criteria of a licensed funder*. It never approves, underwrites,
 * prices, guarantees or lends. HotelsVendors is the orchestration layer only.
 *
 * ── Verdict vocabulary (closed set) ──────────────────────────────────────────
 *   READY_TO_APPLY — all published gates are met on the answers given.
 *   NOT_YET        — at least one published gate is not met.
 *   NEEDS_REVIEW   — answers are incomplete or sit on a boundary case.
 *
 * Never: approved, pre-approved, guaranteed, risk-free, "our credit facility",
 * "we pay in 48h", "HV credit line".
 */

/** Bump when gate wording or thresholds change; stored on each check record. */
export const CHECKLIST_VERSION = "v1" as const;

/** Published threshold: EGP 5,000,000 or more of platform sales in 12 months. */
export const MIN_PLATFORM_SALES_EGP = 5_000_000;

/** Published threshold: more than 6 months of invoices on the platform. */
export const MIN_PLATFORM_TENURE_DAYS = 183;

export type Verdict = "READY_TO_APPLY" | "NOT_YET" | "NEEDS_REVIEW";

export type GateId = "EGYPTIAN_BUSINESS" | "ETA_ENROLLED" | "ETA_TENURE" | "ETA_SALES";

export type ReadinessAnswers = {
  /** Business registered in Egypt. */
  egyptianBusiness: boolean;
  /** Enrolled on the Egyptian Tax Authority e-invoicing platform. */
  etaEnrolled: boolean;
  /** First invoice issued on that platform. Null when the member cannot say. */
  etaFirstInvoiceAt: string | null;
  /** Sales recorded on that platform in the last 12 months, in EGP. */
  etaSalesT12M: number | null;
  /**
   * The member's own yes/no answer to the two quantitative gates, for the
   * four-tap screen. Used only when the exact value above is absent, so a tap
   * is recorded as an assertion instead of being turned into a date or amount
   * the member never gave.
   */
  etaTenureSixMonths?: boolean | null;
  etaSalesFiveMillion?: boolean | null;
};

export type GateResult = {
  id: GateId;
  met: boolean;
  /** Set when the answer is missing or on a boundary — drives NEEDS_REVIEW. */
  indeterminate: boolean;
  reason: string;
};

export type ReadinessResult = {
  verdict: Verdict;
  gates: GateResult[];
  /** Codes shown back to the member. Never contains a funder identity. */
  reasons: GateResult[];
};

/** The four published criteria, in the order the member is asked. */
export const GATES: Array<{
  id: GateId;
  question: string;
  help: string;
}> = [
  {
    id: "EGYPTIAN_BUSINESS",
    question: "Is your business registered in Egypt?",
    help: "Licensed funding partners in Egypt assess applications from Egyptian businesses.",
  },
  {
    id: "ETA_ENROLLED",
    question:
      "Is your company registered on the Egyptian Tax Authority e-invoicing platform?",
    help: "Enrolment on the e-invoicing platform is a published application requirement.",
  },
  {
    id: "ETA_TENURE",
    question:
      "When did your company first issue invoices on the e-invoicing platform?",
    help: "Published criteria require more than 6 months of invoices on that platform.",
  },
  {
    id: "ETA_SALES",
    question:
      "What was the value of sales recorded on the e-invoicing platform in the last 12 months?",
    help: "Published criteria require EGP 5 million or more of platform-recorded sales in the last 12 months. This is not your estimate of company revenue, and it is not activity on HotelsVendors.",
  },
];

/**
 * Compute the readiness verdict from the member's own answers.
 *
 * Rules:
 *  - A clearly failed gate makes the verdict NOT_YET.
 *  - A missing or boundary answer makes the verdict NEEDS_REVIEW.
 *  - READY_TO_APPLY only when every gate is affirmatively met.
 *  - Precedence: NOT_YET > NEEDS_REVIEW > READY_TO_APPLY, so a definite
 *    failure is never softened into a review state.
 */
export function evaluateReadiness(
  answers: ReadinessAnswers,
  asOf: Date = new Date(),
): ReadinessResult {
  const gates: GateResult[] = [
    gateEgyptianBusiness(answers.egyptianBusiness),
    gateEtaEnrolled(answers.etaEnrolled),
    gateEtaTenure(answers.etaFirstInvoiceAt, asOf, answers.etaTenureSixMonths ?? null),
    gateEtaSales(answers.etaSalesT12M, answers.etaSalesFiveMillion ?? null),
  ];

  const verdict: Verdict = gates.some((gate) => !gate.met && !gate.indeterminate)
    ? "NOT_YET"
    : gates.some((gate) => gate.indeterminate)
      ? "NEEDS_REVIEW"
      : "READY_TO_APPLY";

  return { verdict, gates, reasons: gates.filter((gate) => !gate.met) };
}

function gateEgyptianBusiness(met: boolean): GateResult {
  return {
    id: "EGYPTIAN_BUSINESS",
    met,
    indeterminate: false,
    reason: met
      ? "Business registered in Egypt."
      : "Published criteria require an Egyptian business.",
  };
}

function gateEtaEnrolled(met: boolean): GateResult {
  return {
    id: "ETA_ENROLLED",
    met,
    indeterminate: false,
    reason: met
      ? "Registered on the e-invoicing platform."
      : "Published criteria require registration on the Egyptian Tax Authority e-invoicing platform.",
  };
}

function gateEtaTenure(
  firstInvoiceAt: string | null,
  asOf: Date,
  asserted: boolean | null = null,
): GateResult {
  if (!firstInvoiceAt) {
    // A tap is the member's own assertion about the published threshold. It is
    // recorded as an assertion and the funder confirms the exact calculation;
    // it is never converted into a first-invoice date.
    if (asserted === true) {
      return {
        id: "ETA_TENURE",
        met: true,
        indeterminate: false,
        reason:
          "You confirmed more than 6 months of invoices on the e-invoicing platform. The licensed funder confirms the exact calculation.",
      };
    }
    if (asserted === false) {
      return {
        id: "ETA_TENURE",
        met: false,
        indeterminate: false,
        reason: "Published criteria require more than 6 months of invoices on the e-invoicing platform.",
      };
    }
    return {
      id: "ETA_TENURE",
      met: false,
      indeterminate: true,
      reason: "First invoice date on the e-invoicing platform is needed.",
    };
  }
  const first = new Date(firstInvoiceAt);
  if (Number.isNaN(first.getTime())) {
    return {
      id: "ETA_TENURE",
      met: false,
      indeterminate: true,
      reason: "First invoice date could not be read.",
    };
  }
  if (first.getTime() > asOf.getTime()) {
    return {
      id: "ETA_TENURE",
      met: false,
      indeterminate: true,
      reason: "First invoice date is in the future.",
    };
  }

  const elapsedDays = (asOf.getTime() - first.getTime()) / 86_400_000;
  if (elapsedDays < MIN_PLATFORM_TENURE_DAYS) {
    return {
      id: "ETA_TENURE",
      met: false,
      indeterminate: false,
      reason: "Published criteria require more than 6 months of invoices on the e-invoicing platform.",
    };
  }
  // Within 30 days of the boundary: the strict "more than 6 months" reading is
  // not ours to settle, so it routes to review rather than a pass.
  if (elapsedDays < MIN_PLATFORM_TENURE_DAYS + 30) {
    return {
      id: "ETA_TENURE",
      met: false,
      indeterminate: true,
      reason: "Platform history sits close to the 6-month threshold; the licensed funder confirms the exact calculation.",
    };
  }
  return {
    id: "ETA_TENURE",
    met: true,
    indeterminate: false,
    reason: "More than 6 months of invoices recorded on the platform.",
  };
}

function gateEtaSales(salesEgp: number | null, asserted: boolean | null = null): GateResult {
  if (salesEgp === null || !Number.isFinite(salesEgp) || salesEgp < 0) {
    // Same rule as the tenure gate: a tap is an assertion, not a figure.
    if (asserted === true) {
      return {
        id: "ETA_SALES",
        met: true,
        indeterminate: false,
        reason:
          "You confirmed EGP 5 million or more of platform-recorded sales in the last 12 months. The licensed funder confirms the exact figure.",
      };
    }
    if (asserted === false) {
      return {
        id: "ETA_SALES",
        met: false,
        indeterminate: false,
        reason: "Published criteria require EGP 5 million or more of platform-recorded sales in the last 12 months.",
      };
    }
    return {
      id: "ETA_SALES",
      met: false,
      indeterminate: true,
      reason: "Platform-recorded sales for the last 12 months are needed.",
    };
  }
  if (salesEgp < MIN_PLATFORM_SALES_EGP) {
    return {
      id: "ETA_SALES",
      met: false,
      indeterminate: false,
      reason: "Published criteria require EGP 5 million or more of platform-recorded sales in the last 12 months.",
    };
  }
  // Within 5% of the threshold: rounding of a self-reported figure should not
  // produce a pass on our side.
  if (salesEgp < MIN_PLATFORM_SALES_EGP * 1.05) {
    return {
      id: "ETA_SALES",
      met: false,
      indeterminate: true,
      reason: "Platform-recorded sales sit close to the EGP 5 million threshold; the licensed funder confirms the exact figure.",
    };
  }
  return {
    id: "ETA_SALES",
    met: true,
    indeterminate: false,
    reason: "Platform-recorded sales meet the published EGP 5 million threshold.",
  };
}

/** Member-facing verdict wording. Closed set — never extends to approval. */
export const VERDICT_COPY: Record<Verdict, { label: string; body: string }> = {
  READY_TO_APPLY: {
    label: "Ready to apply",
    body: "Based on what you entered, you may meet the published application criteria. The licensed funder decides whether to approve your application, what limit applies, and which invoices qualify.",
  },
  NOT_YET: {
    label: "Not yet",
    body: "Based on what you entered, you do not currently meet the published application criteria of the licensed funder. You can review an answer or close this checklist. No application has been sent.",
  },
  NEEDS_REVIEW: {
    label: "Needs review",
    body: "Some answers are incomplete or sit close to a published threshold. Review them, or continue and let the licensed funder assess your application. No application has been sent.",
  },
};

/** Referral lifecycle labels. Generic until handoff; never names the funder. */
export const STATUS_COPY: Record<string, string> = {
  CHECKLIST_STARTED: "Checklist started",
  CONSENTED: "Details ready to share",
  HANDED_OFF: "Handed off to a licensed funder",
  MEMBER_CONFIRMED_APP: "Awaiting licensed funder's assessment",
  RESULT_RECORDED: "Licensed funder decision received",
  CLOSED: "Closed",
};

/** Explicitly banned from every pre-handoff surface. */
export const BANNED_TERMS: readonly string[] = [
  "chv000",
  "hotelsvendors_global_001",
  "we lend",
  "we fund",
  "we provide credit",
  "our credit facility",
  "our loan",
  "our financing",
  "you are approved",
  "pre-approved",
  "guaranteed limit",
  "risk-free",
  "guaranteed payment",
  "instant approval",
  "instant credit approval",
  "no paperwork",
  "hv credit line",
  "we pay in 48h",
];

/**
 * Guard used before any string is written to a pre-handoff surface or returned
 * to a member. Throws in development, strips in production, so a banned phrase
 * can never reach a member by accident.
 */
export function assertMemberFacingCopy(input: string): string {
  const lower = input.toLowerCase();
  const hit = BANNED_TERMS.find((term) => lower.includes(term));
  if (!hit) return input;
  if (process.env.NODE_ENV !== "production") {
    throw new Error(`BANNED_MEMBER_FACING_COPY:${hit}`);
  }
  return "";
}
