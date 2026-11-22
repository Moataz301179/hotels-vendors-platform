"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@/lib/i18n/language-context";
import type { ReactNode } from "react";
import styles from "./about-content.module.css";

function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: reduceMotion ? 0 : 0.55, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

const principles = [
  {
    code: "01",
    title: "Evidence before disclosure",
    body: "Specification, authority and receiving records stay intact. Supplier identity and private terms move only when the buyer authorizes them.",
  },
  {
    code: "02",
    title: "One accountable record",
    body: "Requirement, approval, delivery and receipt belong to the same operating trail instead of scattered chat threads and spreadsheets.",
  },
  {
    code: "03",
    title: "Clear institutional boundaries",
    body: "Hotels, vendors, carriers and funders keep their own authority. The platform records evidence; it does not lend, hold funds or make underwriting decisions.",
  },
] as const;

const career = [
  {
    year: "Foundation",
    title: "Audit and accounting discipline",
    body: "Accounting at Alexandria University, followed by external audit at Deloitte — the origin of the evidence-first control model behind the platform.",
  },
  {
    year: "2014–2019",
    title: "Hospitality finance leadership",
    body: "Financial Controller at Better Homes Qatar, overseeing finance and internal audit for a regional property brand.",
  },
  {
    year: "2019–present",
    title: "Commercial and digital transformation",
    body: "Business development and advisory work across digital transformation and commercial optimization with Al Manna Group.",
  },
  {
    year: "Today",
    title: "Founder, HotelsVendors",
    body: "Building a procurement network for Egyptian hospitality and a renewable-energy venture, MozixWatt, around the same operating principle: accountable infrastructure, not another disconnected tool.",
  },
] as const;

export function AboutContent() {
  const { tx } = useLanguage();

  return (
    <div className={styles["hv-about-page"]} data-i18n-skip>
      <section className={styles["hv-about-hero"]} aria-labelledby="about-hero-title">
        <div className={styles["hv-container"]}>
          <p className={styles["hv-eyebrow"]}>{tx("ABOUT HOTELSVENDORS · BUILT IN EGYPT")}</p>
          <h1 id="about-hero-title" className={styles["hv-hero-title"]}>
            {tx("A procurement network shaped by the way hotels actually operate.")}
          </h1>
          <p className={[styles["hv-hero-lead"], styles["hv-prose"]].join(" ")}>
            {tx("HotelsVendors connects Egyptian properties with the vendors, carriers and independent funders who serve them. It replaces fragmented messages, informal quotes and missing receiving evidence with one protected commercial record.")}
          </p>
          <div className={styles["hv-hero-actions"]}>
            <Link href="/register" className={[styles["hv-btn"], styles["hv-btn-primary"]].join(" ")}>
              {tx("Open a workspace")}
            </Link>
            <Link href="/marketplace" className={[styles["hv-btn"], styles["hv-btn-secondary"]].join(" ")}>
              {tx("Review the catalogue")}
            </Link>
          </div>
        </div>
      </section>

      <section className={styles["hv-story-section"]} aria-labelledby="story-title">
        <div className={styles["hv-story-grid"]}>
          <Reveal>
            <p className={styles["hv-eyebrow"]}>{tx("THE OPERATING PROBLEM")}</p>
            <h2 id="story-title" className={styles["hv-section-title"]}>
              {tx("Procurement fails in the gaps between people and records.")}
            </h2>
          </Reveal>
          <Reveal delay={0.06}>
            <p className={styles["hv-prose"]}>
              {tx("A specification lives in chat. A vendor is named before authority is settled. A delivery never becomes a receipt. Each gap creates friction for hotel teams already managing high-velocity supply across food, housekeeping, engineering and guest amenities.")}
            </p>
            <p className={styles["hv-prose"]}>
              {tx("HotelsVendors closes those gaps with a structured operating record. Commercial identity stays protected until the authorized stage, and every handoff carries the evidence the next party needs.")}
            </p>
          </Reveal>
        </div>
      </section>

      <section className={styles["hv-principles-section"]} aria-labelledby="principles-title">
        <div className={styles["hv-container"]}>
          <Reveal className={styles["hv-section-head"]}>
            <p className={styles["hv-eyebrow"]}>{tx("HOW THE NETWORK WORKS")}</p>
            <h2 id="principles-title" className={styles["hv-section-title"]}>
              {tx("Structure where it matters, restraint where it does not.")}
            </h2>
          </Reveal>
          <div className={styles["hv-principle-list"]}>
            {principles.map((principle, index) => (
              <Reveal key={principle.code} delay={index * 0.05} className={styles["hv-principle-row"]}>
                <span>{principle.code}</span>
                <h3>{tx(principle.title)}</h3>
                <p>{tx(principle.body)}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className={styles["hv-founder-section"]} aria-labelledby="founder-heading">
        <div className={styles["hv-container"]}>
          <div className={styles["hv-founder-grid"]}>
            <Reveal className={styles["hv-founder-bio"]}>
              <p className={styles["hv-eyebrow"]}>{tx("FOUNDER · LEADERSHIP")}</p>
              <h2 id="founder-heading" className={styles["hv-section-title"]}>
                {tx("Moataz Mohamed Abdel Ghani")}
              </h2>
              <p className={styles["hv-founder-role"]}>
                {tx("Founder & CEO, HotelsVendors")}
              </p>
              <p className={styles["hv-prose"]}>
                {tx("Moataz is an audit-trained hospitality finance operator who has spent more than seventeen years close to the commercial and control problems hotels face every day. His work spans external audit, property-level financial control and digital commercial transformation across Egypt and the Gulf.")}
              </p>
              <p className={styles["hv-prose"]}>
                {tx("He founded HotelsVendors around a simple conviction: a hotel should be able to specify what it needs, assign authority and prove what arrived without handing its operating data to a fragmented stack of tools. The company is not a lender and does not publish binding public offers; it builds the evidence layer that responsible sourcing and financing depend on.")}
              </p>
              <a
                href="https://www.linkedin.com/in/moatazabdelghani"
                className={styles["hv-inline-link"]}
                target="_blank"
                rel="noopener noreferrer"
              >
                {tx("View founder profile on LinkedIn →")}
              </a>
            </Reveal>

            <Reveal delay={0.08} className={styles["hv-career"]}>
              <p className={styles["hv-eyebrow"]}>{tx("CAREER HIGHLIGHTS")}</p>
              <div className={styles["hv-career-list"]}>
                {career.map((item) => (
                  <article key={item.year} className={styles["hv-career-item"]}>
                    <span>{tx(item.year)}</span>
                    <div>
                      <h3>{tx(item.title)}</h3>
                      <p>{tx(item.body)}</p>
                    </div>
                  </article>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className={styles["hv-closing-cta"]} aria-labelledby="closing-cta-title">
        <div className={[styles["hv-container"], styles["hv-closing-box"]].join(" ")}>
          <div>
            <h2 id="closing-cta-title">{tx("Work inside the network.")}</h2>
            <p className={styles["hv-prose"]}>
              {tx("Hotels and vendors can register directly. Logistics and finance partners join through a controlled review so every workspace stays honest about what is live today.")}
            </p>
          </div>
          <Link href="/contact" className={[styles["hv-btn"], styles["hv-btn-primary"]].join(" ")}>
            {tx("Talk to the team")}
          </Link>
        </div>
      </section>
    </div>
  );
}
