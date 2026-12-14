"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { CinemaPlate } from "./cinema-plate";
import styles from "./home-hero-portfolio.module.css";

export type ListedSupplierPhoto = { name: string; image: string };

/* The hero group: the hotel entrance first, then the remaining owner
   photographs in supplied order. Calm crossfade rotation at fixed cover
   framing: no zoom, pan, tilt, or pinned scroll track (owner instruction,
   2026-12-10). The text panel sits beside the photograph panel inside a
   1240px cap, so every image displays near its native width and its pixels
   stay proportional. */
const HERO_FRAMES = [
  { src: "/hero-entrance.jpg", caption: "Hotel entrance. Deliveries are checked against the order at the door." },
  { src: "/hero/source/buffet-line.jpeg", caption: "Hotels: Compare every supplier side by side — and award the best total value before you commit." },
  { src: "/hero/source/kitchen-cold.jpeg", caption: "Suppliers: Compete on clear hotel specifications — no back-door undercutting, no wasted sales chases." },
  { src: "/hero/source/linen-store.jpeg", caption: "Hotels: Pay only for what arrives at your dock — shortages and ETA mismatches hold automatically." },
  { src: "/hero/source/amenity-tray.jpeg", caption: "Suppliers: Turn verified hotel deliveries into cash in 48 hours instead of waiting 90 days (subject to funder underwriting)." },
  { src: "/hero/source/lobby-marble.jpeg", caption: "Leaping the market — one protected commercial record connecting hotels, suppliers, carriers, and funders." },
] as const;

const HERO_BADGES = ["Contract Rate Match", "ETA E-Invoice Sync", "HOVIN Dock Lock"] as const;

export function HomeHeroPortfolio({
  belowStage,
}: { belowStage?: ReactNode } = {}) {
  const { isArabic: ar } = useLanguage();
  const [frameIndex, setFrameIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const groundRef = useRef<HTMLDivElement>(null);
  /* The rotation is a moving thing on the page, so it can be paused (WCAG 2.2.2) and it
     never starts when the reader asks for reduced motion. */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  /* Calm rotation: one plate every 6 seconds, crossfading over 1.5 seconds,
     so each photograph is fully settled and readable for 4.5 seconds. The
     pause control holds the current plate; reduced motion never starts the
     rotation. The page scrolls normally past the hero. */
  useEffect(() => {
    if (typeof window === "undefined" || reduced || paused || HERO_FRAMES.length < 2) return;
    const id = setInterval(() => {
      setFrameIndex((current) => (current + 1) % HERO_FRAMES.length);
    }, 6000);
    return () => clearInterval(id);
  }, [paused, reduced]);
  const T = (en: string, arText: string) => (ar ? arText : en);

  return (
    <section
      ref={heroRef}
      className={styles.hero}
      aria-labelledby="home-hero-title"
      data-hero-portfolio
    >
      <link rel="preload" as="image" href={HERO_FRAMES[0].src} />
      <div className={styles.heroSplit}>
        <div className={styles.heroCopy}>
          <h1 id="home-hero-title">Control your margins. Accelerate your cash flow.</h1>
          <p className={styles.heroSub}>
            Protected spend for hotels. Faster cash for suppliers. One sealed commercial record from request
            to settlement.
          </p>
          <div className={styles.heroCtas}>
            <Link className={styles.cta} href="/register?type=hotel">
              Create Hotel Account
            </Link>
            <Link className={styles.heroCtaSecondary} href="/register?type=supplier">
              Join as a Supplier
            </Link>
          </div>
          <ul className={styles.heroBadges} aria-label={T("Platform controls", "ضوابط المنصة")}>
            {HERO_BADGES.map((badge) => (
              <li key={badge}>{badge}</li>
            ))}
          </ul>
        </div>
        <div className={styles.heroPhotoCol}>
          <div ref={groundRef} className={styles.ground} aria-hidden="true">
            {HERO_FRAMES.map((frame, index) => (
              <div key={frame.src} className={styles.frameSlide} data-on={index === frameIndex ? "1" : "0"}>
                <CinemaPlate
                  src={frame.src}
                  priority={index === 0}
                  sizes="(max-width: 900px) 100vw, 720px"
                  style={{ height: "100%" }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={styles.captionBar}>
        <p className={styles.frameTitle} data-frame={frameIndex} aria-live="off">
          {HERO_FRAMES[frameIndex].caption}
        </p>
        <span className={styles.captionIndex} aria-hidden="true">
          {String(frameIndex + 1).padStart(2, "0")} / {String(HERO_FRAMES.length).padStart(2, "0")}
        </span>
      </div>
      {!reduced && HERO_FRAMES.length > 1 ? (
        <button
          type="button"
          className={styles.pauseToggle}
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? T("Play rotation", "شغّل التبديل") : T("Pause rotation", "أوقف التبديل")}
        </button>
      ) : null}

      {belowStage}
    </section>
  );
}

export function HomeFitStrip() {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);
  /* Systems alignment, not an integration claim. What the product actually
     does is export an approved order as CSV/XLSX and issue the ETA e-invoice
     against that same record (app/api/v2/orders/export, lib/eta). The ERP
     names are the ledgers those files land in, so the line says so. */
  const NAMES = ["SunSystems", "Oracle / Materials Control", "SAP", "Odoo", "ETA e-invoicing"];
  return (
    <aside className={styles.fitStrip} aria-label={T("Systems alignment", "التوافق مع الأنظمة")}>
      <div className={styles.fitInner}>
        <p className={styles.fitLabel}>{T("Sits beside what you already run", "يعمل إلى جانب ما تستخدمونه بالفعل")}</p>
        <ul className={styles.fitNames}>
          {NAMES.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
        <p className={styles.fitNote}>
          {T(
            "Approved orders leave as CSV/XLSX for your ledger; the ETA e-invoice is issued from the same record.",
            "تخرج الطلبات المعتمدة بصيغة CSV/XLSX إلى دفتركم، وتصدر فاتورة ETA الإلكترونية من السجل نفسه.",
          )}
        </p>
      </div>
    </aside>
  );
}

export function HomeSupplierStrip({ listedSuppliers }: { listedSuppliers: ListedSupplierPhoto[] }) {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);

  return (
    <section className={styles.strip} data-section="supplier-strip" data-empty={listedSuppliers.length === 0 ? "true" : "false"} aria-labelledby="supplier-strip-title">
      <div className={styles.stripInner}>
        <h3 id="supplier-strip-title" className={styles.stripTitle}>{T("Listed suppliers in the HV registry.", "موردون مدرجون في سجل HV")}</h3>
        <div className={styles.viewport}>
          <div className={styles.track}>
            {[...listedSuppliers, ...listedSuppliers].map((sup, index) => (
              <figure key={`${sup.name}-${index}`} className={styles.tile} title={sup.name} aria-hidden={index >= listedSuppliers.length || undefined}>
                <Image src={sup.image} alt={sup.name} width={150} height={40} sizes="105px" className={styles.tilePhoto} />
              </figure>
            ))}
          </div>
        </div>
      </div>
      <HomeAudience />
    </section>
  );
}

export function HomeJoinNetwork() {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => ar ? arText : en;
  return <section className={styles.join} data-section="join-network"><div className={styles.stripInner}><h2 className={styles.stripTitle}>{T("One requirement. Every supplier priced against the same specification.", "متطلب واحد. كل مورد يُسعّر مقابل المواصفة نفسها.")}</h2><div className={styles.joinCtas}><Link href="/register?type=hotel">{T("Open a hotel account", "افتح حساب فندق")}</Link><Link href="/register?type=supplier">{T("Join the supplier network", "انضم إلى شبكة الموردين")}</Link></div></div></section>;
}

export function HomeAudience() {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);
  return (
    <div className={styles.belowFold}>
      <div className={styles.infoGrid} aria-label={T("Who HotelsVendors is for", "لمن صُممت HotelsVendors")}>
        <article className={styles.infoPanel}>
          <h2>{T("One controlled route from need to receipt.", "مسار منضبط واحد من الاحتياج إلى الاستلام.")}</h2>
          <span>{T("Plan across properties, approve before spend and receive against the same order record.", "خطط عبر العقارات، واعتمد قبل الإنفاق، واستلم مقابل سجل الطلب نفسه.")}</span>
        </article>
        <article className={styles.infoPanel}>
          <h2>{T("Clear requirements. Traceable fulfilment.", "متطلبات واضحة. تنفيذ قابل للتتبع.")}</h2>
          <span>{T("Suppliers, carriers and funders work from the purchase record without replacing hotel authority.", "يعمل الموردون والناقلون والممولون من سجل الشراء دون استبدال صلاحيات الفندق.")}</span>
        </article>
      </div>
    </div>
  );
}
