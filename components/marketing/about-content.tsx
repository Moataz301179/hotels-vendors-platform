"use client";

import Image from "next/image";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./about-content.module.css";

const pillars = [
  ["01", "Sealed Demand & Commercial Integrity", "Hotels lock specifications, quantities, and receiving criteria upfront while vendor identities and private terms stay protected until the right commercial stage."],
  ["02", "Supplier Access", "Suppliers listed in the registry across Restaurants & Bars, Housekeeping & Laundry, Guest Rooms & Amenities, Engineering & Maintenance, Furniture, Fixtures & Outdoor, Hotel Technology, and Hotel Services receive qualified, structured demand—not noisy public price threads."],
  ["03", "Handoffs & Dock Evidence", "Carriers and receiving teams record real movement and dock-receipt milestones on one shared operational trail, without exposing another organisation’s private pricing."],
  ["04", "Accountable Settlement & Financing Evidence", "Verified dock and invoice records, aligned with 48h settlement workflows and ETA e-invoicing readiness, give independent funders cleaner evidence while credit decisions, pricing, and disbursements remain strictly with the funder."],
] as const;

const captures = [
  {
    src: "/home-visuals/platform.hero1.webp",
    alt: "Screenshot of the HotelsVendors platform workspace",
    label: "Platform workspace",
  },
  {
    src: "/home-visuals/walkthrough.img7.png",
    alt: "Screenshot of the HotelsVendors walkthrough workspace",
    label: "Walkthrough workspace",
  },
  {
    src: "/home-visuals/hovin-delivery-verification.png",
    alt: "Screenshot of the HOVIN delivery verification screen",
    label: "HOVIN delivery verification",
  },
  {
    src: "/user-screenshot.png",
    alt: "Screenshot of a HotelsVendors product view",
    label: "Product view",
  },
] as const;

export function AboutContent() {
  const { tx, t } = useLanguage();

  return (
    <main className={styles.page} data-i18n-skip>
      <section className={styles.hero} aria-labelledby="about-hero-title">
        <div className={styles.container}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>{tx("ABOUT HOTELSVENDORS · EGYPT HOSPITALITY PROCUREMENT")}</p>
            <h1 id="about-hero-title">{tx("Hospitality Procurement, Fintech Reimagined.")}</h1>
            <p className={styles.lead}>{tx("One protected commercial record connecting Egyptian hotels, suppliers, carriers, and independent funders—from sealed requirement to dock receipt and accountable settlement.")}</p>
            <div className={styles.actions}>
              <Link href="/register" className={styles.primary}>{tx("Open a Workspace")}</Link>
              <Link href="/catalog" className={styles.secondary}>{tx("Explore Catalogue")}</Link>
            </div>
          </div>
          <figure className={styles.heroShot}>
            <div className={styles.browserBar} aria-hidden="true"><i /><i /><i /><span>HOTELSVENDORS workspace</span></div>
            <div className={styles.heroFrame}>
              <Image
                src="/user-screenshot2.png"
                alt="Screenshot of the built HotelsVendors procurement workspace"
                fill
                sizes="(max-width: 900px) 100vw, 52vw"
                priority
              />
            </div>
            <figcaption>Real product capture. Supplier identity and commercial data shown in previews are sample data.</figcaption>
          </figure>
        </div>
      </section>

      <section className={styles.proof} aria-labelledby="proof-title">
        <div className={styles.container}>
          <div className={styles.sectionLead}>
            <p className={styles.eyebrowDark}>{tx("HOW THE WORK MOVES")}</p>
            <h2 id="proof-title">{tx("Where legacy procurement breaks, accountable proof takes over.")}</h2>
          </div>

          <div className={styles.storyGrid}>
            <div className={styles.pillarList}>
              {pillars.map(([number, title, body]) => (
                <article key={number} className={styles.pillar}>
                  <span>{number}</span>
                  <div>
                    <h3>{tx(title)}</h3>
                    <p>{tx(body)}</p>
                  </div>
                </article>
              ))}
            </div>

            <div className={styles.shotStack}>
              <figure className={styles.shotWide}>
                <div className={styles.shotFrame}>
                  <Image src={captures[0].src} alt={captures[0].alt} fill sizes="(max-width: 900px) 100vw, 46vw" />
                </div>
                <figcaption>{captures[0].label}</figcaption>
              </figure>
              <div className={styles.shotPair}>
                {captures.slice(1).map((capture) => (
                  <figure key={capture.src}>
                    <div className={styles.shotFrame}>
                      <Image src={capture.src} alt={capture.alt} fill sizes="(max-width: 640px) 100vw, 23vw" />
                    </div>
                    <figcaption>{capture.label}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.founder} aria-labelledby="founder-title">
        <div className={`${styles.container} ${styles.founderInner}`}>
          <div className={styles.founderIntro}>
            <p className={styles.eyebrow}>{t("about.founder.eyebrow")}</p>
            <h2 id="founder-title">{t("about.founder.title")}</h2>
            <p>{t("about.founder.experience")}</p>
            <p>{t("about.founder.origin")}</p>
            <p>{t("about.founder.today")}</p>
            <Link href="/founder" className={styles.founderLink}>{tx("View the founder page")}</Link>
          </div>
          <figure className={styles.founderShot}>
            <div className={styles.shotFrame}>
              <Image
                src="/brand/hovin/product-trio.jpg"
                alt="Screenshot of the HOVIN product screens"
                fill
                sizes="(max-width: 900px) 100vw, 40vw"
              />
            </div>
            <figcaption>HOVIN product screens</figcaption>
          </figure>
        </div>
      </section>

      <section className={styles.closing} aria-labelledby="closing-title">
        <div className={`${styles.container} ${styles.closingInner}`}>
          <div>
            <h2 id="closing-title">{tx("Work Inside an Accountable Supply Network")}</h2>
            <p>{tx("Hotels and suppliers can register directly. Carriers and funders connect through controlled onboarding so each workspace is clear about who can act, what is verified, and what remains private.")}</p>
          </div>
          <Link href="/contact" className={styles.primary}>{tx("Contact the team")}</Link>
        </div>
      </section>
    </main>
  );
}
