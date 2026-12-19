import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata(
  "Support | HOTELSVENDORS",
  "How to open a HotelsVendors workspace, finish organisation setup, and get help with access.",
  "/support",
);

const paths = [
  ["A vendor quoted a price that does not match the contract rate", "The approval screen shows each line against the contract rate and the last price paid before anyone approves. If a line is higher, it is flagged, not silently accepted. Check the order drawer, not a chat thread.", "See the approval controls", "/platform"],
  ["The delivery arrived short and the invoice is for the full amount", "Receiving is recorded against the goods receipt, line by line. Anything short is held from payment until it is resolved. The invoice cannot be marked delivered without that receipt.", "See the receiving record", "/walkthrough"],
  ["The funder is slow and the supplier is waiting to be paid", "The hotel selects a licensed funder after the supplier accepts. The funder records its own decision; the platform does not approve, advance or guarantee funds. That funder is not the hotel's credit officer, and the record shows the current state.", "See the funding flow", "/solutions/funders"],
  ["I need to fix access or finish setting up the organisation", "Sign in with the same email you used at sign-up. If the browser already has a session, choose Open workspace. A second sign-up does not repair an account that already exists.", "Sign in to the workspace", "/login?redirect_url=%2Fauth%2Fcontinue"],
  ["I cannot remember whether we already have an account", "Check with the email your organisation used at sign-up before creating a new one. If the email is correct and the account exists, sign in; the account belongs to the organisation, not to the individual who created it.", "Contact the team", "/contact"],
];

export default function SupportPage() {
  return (
    <main className="hv-public-page">
      <section className="hv-public-hero">
        <div className="shell hv-public-hero-inner">
          <div>
            <p className="eyebrow">Support</p>
            <h1>When something goes wrong in a purchase, where do you look?</h1>
            <p>Procurement breaks between systems: a price in a chat, a receipt on paper, an invoice in an inbox. This is the short path to where each question is answered inside HotelsVendors.</p>
            <div className="hv-public-actions">
              <Link className="btn btn-blue" href="/login?redirect_url=%2Fauth%2Fcontinue">Open workspace <ArrowRight size={16} /></Link>
              <a className="hv-public-text-link" href="mailto:support@hotelsvendors.com">Email support@hotelsvendors.com</a>
            </div>
          </div>
        </div>
      </section>
      <section className="hv-public-section">
        <div className="shell">
          <div className="hv-public-section-head">
            <div><h2>The problems buyers actually bring.</h2></div>
            <p>Start with the question, not the setup step. Each answer points to the exact screen where the record is visible.</p>
          </div>
          <div className="hv-solution-ledger">
            {paths.map(([title, body, action, href]) => (
              <article className="hv-solution-row" key={title}>
                <span className="hv-public-actor-icon" aria-hidden="true">→</span>
                <div className="hv-solution-main"><h3>{title}</h3><p>{body}</p></div>
                <div><Link className="hv-public-text-link" href={href}>{action} <ArrowRight size={15} aria-hidden="true" /></Link></div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="hv-public-close">
        <div className="shell">
          <div>
            <h2>If your question is not here.</h2>
            <p>Send the workspace email, whether the organisation is a hotel or a vendor, and the page you were on. Do not send passwords, payment credentials, or another company&apos;s commercial terms.</p>
          </div>
          <Link className="btn btn-blue" href="/contact">Contact the team <ArrowRight size={16} /></Link>
        </div>
      </section>
    </main>
  );
}
