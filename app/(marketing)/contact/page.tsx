import Link from "next/link";
import { ArrowRight, ArrowUpRight, Building2, Handshake, LineChart, Truck } from "lucide-react";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata(
  "Contact HOTELSVENDORS",
  "Contact HOTELSVENDORS about a hotel workspace, a vendor workspace, a partner enquiry, or an investor conversation.",
  "/contact",
);

const routes = [
  { title: "We buy for one hotel or a group", text: "Bring the properties, the people who approve purchases, and the questions you need answered before the first requirement goes out.", href: "/register", action: "Start a hotel workspace", icon: Building2 },
  { title: "We supply a hospitality category", text: "Bring your registered business, the categories you actually stock, and the evidence behind each listing. No public trial account is created.", href: "/suppliers/signup", action: "Start a supplier workspace", icon: Handshake },
  { title: "We move or finance hotel supply", text: "Carrier and funder access is provisioned after review. Each keeps its own operating, credit and funding authority; sending this enquiry creates neither access nor a facility.", href: "mailto:support@hotelsvendors.com", action: "Email partner enquiries", icon: Truck },
  { title: "We are reviewing the business", text: "Read the operating model and evidence boundary first. Production figures, customer results and funding commitments are not manufactured for an introduction.", href: "/investors", action: "Read the investor briefing", icon: LineChart },
];

export default function ContactPage() {
  return (
    <main className="hv-public-page">
      <section className="hv-public-hero">
        <div className="shell hv-public-hero-inner">
          <div>
            <p className="eyebrow">Contact</p>
            <h1>Start with the work your organisation already owns.</h1>
            <p>Tell us which side of a hotel purchase you are on: buying, supplying, moving, funding or reviewing. The right path depends on the organisation and the decision it is allowed to make.</p>
            <div className="hv-public-actions">
              <a className="btn btn-blue" href="mailto:support@hotelsvendors.com">support@hotelsvendors.com <ArrowRight size={16} /></a>
              <Link className="hv-public-text-link" href="/about">About the company</Link>
            </div>
          </div>
        </div>
      </section>
      <section className="hv-public-section">
        <div className="shell">
          <div className="hv-public-section-head">
            <div><h2>What are you bringing to the network?</h2></div>
            <p>A workspace request opens organisation setup. A partner or investor enquiry is reviewed by the team. Neither creates an order, an approval or a credit line.</p>
          </div>
          <div className="hv-public-actor-list">
            {routes.map(({ title, text, href, action, icon: Icon }) => {
              const inner = (
                <>
                  <span className="hv-public-actor-icon"><Icon size={20} aria-hidden="true" /></span>
                  <span className="hv-public-actor-name">{title}</span>
                  <span className="hv-public-actor-text">{text} {action}.</span>
                  <ArrowUpRight size={17} aria-hidden="true" />
                </>
              );
              return href.startsWith("mailto:")
                ? <a className="hv-public-actor" href={href} key={title}>{inner}</a>
                : <Link className="hv-public-actor" href={href} key={title}>{inner}</Link>;
            })}
          </div>
        </div>
      </section>
      <section className="hv-public-close">
        <div className="shell">
          <div>
            <h2>What happens after you write.</h2>
            <p>The team checks the organisation and the path you chose. A hotel or supplier then receives the setup route. Carrier, funder and investor conversations stay with the team until access or a commercial scope is agreed in writing.</p>
          </div>
          <Link className="btn btn-blue" href="/getting-started">See how setup works <ArrowRight size={16} /></Link>
        </div>
      </section>
    </main>
  );
}
