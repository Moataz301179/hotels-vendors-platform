"use client";

import { BrandPlate } from "./brand-plate";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n/language-context";
import type { ReactNode } from "react";
import styles from "./about-content.module.css";

function Reveal({ children, className }: { children: ReactNode; className?: string; delay?: number }) {
  // Keep the complete page available when JavaScript or motion preferences disable animation.
  return <div className={className}>{children}</div>;
}

const pillars = [
  ["01", "Sealed Demand & Commercial Integrity", "Hotels lock specifications, quantities, and receiving criteria upfront while vendor identities and private terms stay protected until the right commercial stage."],
  ["02", "Supplier Access", "Suppliers listed in the registry across Restaurants & Bars, Housekeeping & Laundry, Guest Rooms & Amenities, Engineering & Maintenance, Furniture, Fixtures & Outdoor, Hotel Technology, and Hotel Services receive qualified, structured demand—not noisy public price threads."],
  ["03", "Handoffs & Dock Evidence", "Carriers and receiving teams record real movement and dock-receipt milestones on one shared operational trail, without exposing another organisation’s private pricing."],
  ["04", "Accountable Settlement & Financing Evidence", "Verified dock and invoice records, aligned with 48h settlement workflows and ETA e-invoicing readiness, give independent funders cleaner evidence while credit decisions, pricing, and disbursements remain strictly with the funder."],
] as const;

export function AboutContent() {
  const { tx, t } = useLanguage();
  return <main className={styles.page} data-i18n-skip>
    <section className={styles.hero} aria-labelledby="about-hero-title"><div className={styles.container}><Reveal>
      <p className={styles.eyebrow}>{tx("ABOUT HOTELSVENDORS · EGYPT HOSPITALITY PROCUREMENT")}</p>
      <h1 id="about-hero-title">{tx("Connect hotel purchasing with accountable records.")}</h1>
      <p className={styles.lead}>{tx("One protected commercial record connecting Egyptian hotels, suppliers, carriers, and independent funders—from sealed requirement to dock receipt and accountable settlement.")}</p>
      <div className={styles.actions}><Link href="/register" className={styles.primary}>{tx("Open a Workspace")}</Link><Link href="/catalog" className={styles.secondary}>{tx("Explore Catalogue")}</Link></div>
    </Reveal><BrandPlate plate="lobby" /></div></section>

    <section className={styles.impact} aria-labelledby="impact-title"><div className={styles.container}>
      <div className={styles.sectionLead}><Reveal><h2 id="impact-title">{tx("Keep evidence with every purchase.")}</h2></Reveal><Reveal delay={.05}><p>{tx("HotelsVendors replaces fragmented chats, informal quotes, and missing dock evidence with a controlled record that moves cleanly between the parties who need it.")}</p></Reveal></div>
      <div className={styles.pillarGrid}>{pillars.map(([number, title, body], index) => <Reveal key={number} delay={index * .04} className={styles.pillar}><span>{number}</span><h3>{tx(title)}</h3><p>{tx(body)}</p></Reveal>)}</div>
    </div></section>

    <section className={styles.founder} aria-labelledby="founder-title"><div className={styles.container}><Reveal><div className={styles.founderIntro}>
      <p className={styles.eyebrow}>{t("about.founder.eyebrow")}</p>
      <h2 id="founder-title">{t("about.founder.title")}</h2>
      <p>{t("about.founder.experience")}</p>
      <p>{t("about.founder.origin")}</p>
      <p>{t("about.founder.today")}</p>
    </div></Reveal></div></section>

    <section className={styles.closing} aria-labelledby="closing-title"><div className={[styles.container, styles.closingInner].join(" ")}><Reveal><h2 id="closing-title">{tx("Join an accountable supply network.")}</h2><p>{tx("Hotels and suppliers can register directly. Carriers and funders connect through controlled onboarding so each workspace is clear about who can act, what is verified, and what remains private.")}</p></Reveal><Link href="/contact" className={styles.primary}>{tx("Contact the team")}</Link></div></section>
  </main>;
}
