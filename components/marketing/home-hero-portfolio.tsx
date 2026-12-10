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
  { src: "/hero-entrance.jpg", title: "Hotel entrance, arrival." },
  { src: "/hero/source/buffet-line.jpeg", title: "Buffet service, ready before guests arrive." },
  { src: "/hero/source/juice-dispensers.jpeg", title: "Juice dispensers, breakfast service." },
  { src: "/hero/source/kitchen-cold.jpeg", title: "Cold kitchen, preparation for service." },
  { src: "/hero/source/amenity-tray.jpeg", title: "Guest amenities, prepared for arrival." },
  { src: "/hero/source/poolside.jpeg", title: "Poolside service." },
  { src: "/hero/source/terrace-table.jpeg", title: "Terrace dining." },
  { src: "/hero/source/linen-store.jpeg", title: "Linen store, folded and counted." },
  { src: "/hero/source/lobby-marble.jpeg", title: "Marble lobby desk." },
] as const;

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
          <div className={styles.heroLockup} role="img" aria-label="Hotels Vendors, the market changer">
            <span className={styles.heroLockupName}>Hotels Vendors</span>
            <span className={styles.heroLockupTag}>Leaping the market</span>
          </div>
          <h1 id="home-hero-title">Control your margins. Accelerate your cash flow.</h1>
          <div className={styles.heroDual}>
            <p>
              <strong>For hotels:</strong> one requirement priced by every supplier on the same list, and every
              invoice matched to the order and the receipt before you pay.
            </p>
            <p>
              <strong>For suppliers:</strong> win the requirement at your fixed price, get paid against a verified
              record, and settle in 48 hours through embedded funding.
            </p>
          </div>
          <p className={styles.frameTitle} data-frame={frameIndex} aria-live="off">
            {HERO_FRAMES[frameIndex].title}
          </p>
          <div className={styles.heroCtas}>
            <Link className={styles.cta} href="/register?type=hotel">
              Create Hotel Account
            </Link>
            <Link className={styles.heroCtaSecondary} href="/register?type=supplier">
              Join as a Supplier
            </Link>
          </div>
        </div>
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
  return <section className={styles.join} data-section="join-network"><div className={styles.stripInner}><h2 className={styles.stripTitle}>{T("Post one requirement and see every supplier's price against the same list.", "انشر متطلبًا واحدًا وشاهد أسعار كل مورد على القائمة نفسها.")}</h2><div className={styles.joinCtas}><Link href="/register?type=hotel">{T("Create Hotel Account", "إنشاء حساب فندق")}</Link><Link href="/register?type=supplier">{T("Join as a Supplier", "انضم كمورد")}</Link></div></div></section>;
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
