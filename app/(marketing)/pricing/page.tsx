import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata(
  "Commercial terms | HOTELSVENDORS",
  "Understand what HotelsVendors provides, what stays with the organisation and the licensed funder, and what must be agreed in writing before activation.",
  "/pricing",
);

const boundaries = [
  ["The platform records and orchestrates the purchase", "Requirements, supplier responses, approvals, orders, receiving and invoice status stay on one permissioned record. The work remains attributable to the organisation and the person who acted."],
  ["Each organisation keeps its decision rights", "A hotel keeps approval authority. A supplier sets its own commercial response. A carrier records the movement assigned to it. A licensed funder owns its credit, pricing and disbursement decisions."],
  ["HotelsVendors does not lend or provide credit", "The platform does not approve a credit line, set financing risk or move funds. Those decisions remain with the licensed funder, and a referral creates no entitlement to financing."],
  ["The commercial scope is issued in writing", "The activated workspaces, operating responsibilities, delivery arrangements and agreed commercial terms are documented for the organisation before activation. This page publishes no unapproved rate."],
] as const;

const scope = [
  ["Organisation", "Which legal entities, properties or supply categories the workspace covers."],
  ["People and authority", "Who can prepare, approve, order, receive and review, and the limits attached to each role."],
  ["Operating scope", "The modules and handoffs being activated, including any controlled partner or data-sharing grants."],
  ["Commercial terms", "The agreed basis for use of the service and the responsibilities of each party, stated in the signed scope."],
  ["Funding boundary", "Any referral process is separate from the platform agreement. The licensed funder's own terms govern its decision."],
] as const;

export default function PricingPage() {
  return (
    <main className="hv-public-page">
      <section className="hv-public-hero">
        <div className="shell hv-public-hero-inner">
          <div>
            <p className="eyebrow">Commercial terms</p>
            <h1>Know what you are activating before you sign.</h1>
            <p>Commercial terms are organisation-specific. HotelsVendors confirms the workspace, operating responsibilities and commercial scope in writing; it does not publish a rate that has not been agreed.</p>
            <div className="hv-public-actions">
              <Link className="btn btn-blue" href="/contact">Request a written scope <ArrowRight size={16} /></Link>
              <Link className="hv-public-text-link" href="/platform">See what the platform records</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="hv-public-section">
        <div className="shell">
          <div className="hv-public-section-head">
            <div><h2>Where the platform stops.</h2></div>
            <p>A purchase only works when every party understands what it controls. These are the boundaries the written scope must preserve.</p>
          </div>
          <div className="hv-solution-ledger">
            {boundaries.map(([title, body], index) => (
              <div className="hv-solution-row" key={title}>
                <span className="hv-public-actor-icon" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <div className="hv-solution-main"><h3>{title}</h3><p>{body}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="hv-public-section">
        <div className="shell">
          <div className="hv-public-section-head">
            <div><h2>What the written scope covers.</h2></div>
            <p>Request this before a workspace goes live. If an item is not agreed, it is not presented as activated.</p>
          </div>
          <div className="hv-public-actor-list">
            {scope.map(([title, body]) => (
              <div className="hv-public-actor" key={title}>
                <span className="hv-public-actor-icon" aria-hidden="true"><ArrowRight size={16} /></span>
                <span className="hv-public-actor-name">{title}</span>
                <span className="hv-public-actor-text">{body}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="hv-public-close">
        <div className="shell">
          <div>
            <h2>Put the commercial questions in writing.</h2>
            <p>Tell us the organisation, the properties or categories involved, and the decision you need the workspace to support. The team will confirm the appropriate next step.</p>
          </div>
          <Link className="btn btn-blue" href="/contact">Talk to the team <ArrowRight size={16} /></Link>
        </div>
      </section>
    </main>
  );
}
