import { prisma } from "@/lib/prisma";

/**
 * Supplier verification tools.
 *
 * Verification is a machine check against evidence, not a person clicking
 * approve. Each tool returns PASS / FAIL / UNKNOWN with the evidence it saw,
 * and the suite derives one outcome:
 *
 *   VERIFIED  — every identity and presence check passed
 *   REJECTED  — an identity identifier is malformed or missing; nothing a
 *               reviewer decides can fix a wrong tax number
 *   ESCALATE  — the tool could not reach a conclusion (website unreachable,
 *               no documents, contact does not match the domain)
 *
 * The administrator does not verify by hand. The administrator keeps authority
 * over the account: suspend, reinstate, or remove. That is a separate action.
 *
 * Nothing here trusts the supplier's own submission: the domain check fetches
 * the recorded website over the network, and the document check reads audit
 * records rather than a self-declared flag.
 */

const EGYPT_TAX_ID = /^\d{9}$/;
const COMMERCIAL_REG = /^[A-Za-z0-9][A-Za-z0-9\-/]{3,}$/;
const FETCH_TIMEOUT_MS = 6000;
const MAX_BYTES = 200_000;

export type CheckState = "PASS" | "FAIL" | "UNKNOWN";

export type VerificationCheck = {
  id: "tax_id" | "commercial_reg" | "legal_name" | "website" | "contact" | "documents";
  label: string;
  state: CheckState;
  evidence: string;
};

export type VerificationOutcome = {
  decision: "VERIFIED" | "REJECTED" | "ESCALATE";
  checks: VerificationCheck[];
  summary: string;
};

const tokens = (value: string | null | undefined) =>
  (value ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 4);

const hostOf = (value: string | null | undefined): string | null => {
  if (!value) return null;
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    return new URL(withScheme).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
};

/** Bounded, redirect-following read of a supplier's recorded site. */
async function readSite(url: string): Promise<{ status: number | null; text: string; error: string | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { "user-agent": "HOTELSVENDORS verification (+https://www.hotelsvendors.com)" },
    });
    const text = (await response.text()).slice(0, MAX_BYTES);
    return { status: response.status, text, error: null };
  } catch (error) {
    return { status: null, text: "", error: error instanceof Error ? error.message : "fetch failed" };
  } finally {
    clearTimeout(timer);
  }
}

export async function runVerificationTools(supplier: {
  id: string;
  name: string;
  legalName: string | null;
  taxId: string;
  commercialReg: string | null;
  email: string;
  phone: string | null;
  website: string | null;
}): Promise<VerificationOutcome> {
  const checks: VerificationCheck[] = [];

  // 1. Tax identity — the Egyptian taxpayer number is nine digits.
  checks.push({
    id: "tax_id",
    label: "Tax identity",
    state: EGYPT_TAX_ID.test(supplier.taxId.trim()) ? "PASS" : "FAIL",
    evidence: EGYPT_TAX_ID.test(supplier.taxId.trim())
      ? `Tax number ${supplier.taxId.trim()} has the nine-digit Egyptian form.`
      : `Tax number "${supplier.taxId}" is not a nine-digit Egyptian taxpayer number.`,
  });

  // 2. Commercial registration.
  checks.push({
    id: "commercial_reg",
    label: "Commercial registration",
    state: supplier.commercialReg && COMMERCIAL_REG.test(supplier.commercialReg.trim()) ? "PASS" : "FAIL",
    evidence: supplier.commercialReg
      ? `Registration ${supplier.commercialReg} is recorded.`
      : "No commercial registration number is recorded.",
  });

  // 3. Legal identity — the trading name must relate to the registered name.
  const nameTokens = new Set([...tokens(supplier.name), ...tokens(supplier.legalName)]);
  const shared = [...tokens(supplier.legalName)].filter((token) => tokens(supplier.name).includes(token));
  checks.push({
    id: "legal_name",
    label: "Legal identity",
    state: !supplier.legalName ? "FAIL" : nameTokens.size > 0 && shared.length > 0 ? "PASS" : "UNKNOWN",
    evidence: !supplier.legalName
      ? "No legal name is recorded."
      : shared.length > 0
        ? `Legal name "${supplier.legalName}" shares "${shared[0]}" with the trading name.`
        : `Legal name "${supplier.legalName}" does not share a meaningful word with "${supplier.name}".`,
  });

  // 4. Website — reachable, and the page actually names the supplier.
  const host = hostOf(supplier.website);
  if (!host) {
    checks.push({ id: "website", label: "Website", state: "FAIL", evidence: "No valid website is recorded." });
  } else {
    const site = await readSite(`https://${host}`);
    const lowered = site.text.toLowerCase();
    const mentioned = [...nameTokens].some((token) => lowered.includes(token)) || lowered.includes(supplier.taxId.trim());
    checks.push({
      id: "website",
      label: "Website",
      state: site.status === null ? "UNKNOWN" : site.status >= 200 && site.status < 400 && mentioned ? "PASS" : site.status >= 200 && site.status < 400 ? "UNKNOWN" : "FAIL",
      evidence:
        site.status === null
          ? `${host} could not be reached (${site.error ?? "no response"}).`
          : !mentioned
            ? `${host} responded ${site.status} but the page does not name the supplier or its tax number.`
            : `${host} responded ${site.status} and names the supplier.`,
    });
  }

  // 5. Contact — the email should sit on the supplier's own domain.
  const emailDomain = supplier.email.split("@")[1]?.toLowerCase() ?? "";
  const sameDomain = Boolean(host) && emailDomain.replace(/^www\./, "") === host;
  checks.push({
    id: "contact",
    label: "Contact",
    state: sameDomain ? "PASS" : supplier.phone ? "UNKNOWN" : "FAIL",
    evidence: sameDomain
      ? `Email is on ${emailDomain}, matching the website.`
      : `Email is on ${emailDomain || "an unrecorded domain"}, which does not match ${host ?? "no recorded website"}.`,
  });

  // 6. Documents — at least one audit record on file.
  const documents = await prisma.supplierAudit.count({ where: { supplierId: supplier.id, deletedAt: null } });
  checks.push({
    id: "documents",
    label: "Supporting documents",
    state: documents > 0 ? "PASS" : "UNKNOWN",
    evidence: documents > 0 ? `${documents} audit record(s) on file.` : "No supporting document is on file.",
  });

  return { checks, ...decideVerification(checks) };
}

/**
 * The outcome follows from the checks alone, so it is decided in one place and
 * can be tested without touching the network.
 *
 * A malformed identifier is REJECTED: no reviewer can correct a wrong tax
 * number by deciding differently. Anything the tools could not confirm is
 * ESCALATE, never a silent pass.
 */
export function decideVerification(checks: VerificationCheck[]): Pick<VerificationOutcome, "decision" | "summary"> {
  const failed = checks.filter((check) => check.state === "FAIL");
  const unknown = checks.filter((check) => check.state === "UNKNOWN");
  const identityFailed = failed.some((check) => check.id === "tax_id" || check.id === "commercial_reg" || check.id === "legal_name");

  if (identityFailed) {
    return {
      decision: "REJECTED",
      summary: `An identity identifier is invalid: ${failed.map((check) => check.label.toLowerCase()).join(", ")}.`,
    };
  }
  if (failed.length > 0 || unknown.length > 0) {
    return {
      decision: "ESCALATE",
      summary: `The tools could not conclude: ${[...failed, ...unknown].map((check) => `${check.label.toLowerCase()} ${check.state.toLowerCase()}`).join(", ")}.`,
    };
  }
  return {
    decision: "VERIFIED",
    summary: "Every check passed: tax identity, registration, legal identity, website, contact and documents.",
  };
}
