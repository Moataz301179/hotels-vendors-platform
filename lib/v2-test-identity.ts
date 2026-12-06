/**
 * Test-lane guard for onboarding.
 *
 * A test walk must never write through a real person's account: on 2026-12-06 a
 * test run renamed a real workspace, set a tax ID on it and promoted its owner,
 * because nothing checked who was signed in. A submission that is itself marked
 * as test data is now refused unless the signed-in identity is explicitly a test
 * account. It fails loudly instead of guessing.
 */

/** Domains reserved for test identities. */
const TEST_EMAIL_DOMAINS = ["mail.instinct.com", "example.test", "test.hotelsvendors.com"];

/** Company names and tax IDs that mark a submission as test data. */
const TEST_SUBMISSION_PATTERNS = [/\bzz test\b/i, /instinct lane/i, /delete me/i, /^test-/i, /-test-/i];

export function isTestIdentity(email: string | null | undefined): boolean {
  const value = (email ?? "").trim().toLowerCase();
  if (!value.includes("@")) return false;
  const domain = value.split("@").pop() ?? "";
  return TEST_EMAIL_DOMAINS.some((allowed) => domain === allowed || domain.endsWith(`.${allowed}`));
}

export function looksLikeTestSubmission(input: { name?: string | null; taxId?: string | null }): boolean {
  const fields = [input.name ?? "", input.taxId ?? ""];
  return fields.some((field) => TEST_SUBMISSION_PATTERNS.some((pattern) => pattern.test(field.trim())));
}

export const TEST_LANE_REFUSED = {
  error: "TEST_LANE_REFUSED",
  detail:
    "This submission is marked as test data, but the signed-in account is not a recognised test identity. Sign in with a test account (mail.instinct.com, example.test or test.hotelsvendors.com) before running a test onboarding.",
} as const;
