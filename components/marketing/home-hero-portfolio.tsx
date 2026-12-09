"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { CinemaPlate } from "./cinema-plate";
import styles from "./home-hero-portfolio.module.css";

export type ListedSupplierPhoto = { name: string; image: string };

/* The hero group: nine owner photographs in the order supplied, chess floor
   first. One plate is drawn at a time inside a frame sized to the smallest
   file (600px), so nothing is ever upscaled and no subject is cropped out. */
const HERO_FRAMES = [
  { src: "/hero/source/chess-floor.jpeg", title: "Hotel lobby, at the door." },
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
  const [outgoingIndex, setOutgoingIndex] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const groundRef = useRef<HTMLDivElement>(null);
  /* The plate settles as the page scrolls away: a small translate on the
     ground wrapper, transform only, off under reduced motion. */
  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = groundRef.current;
        if (!el) return;
        const y = Math.min(window.scrollY * 0.06, 48);
        el.style.transform = `translateY(${y.toFixed(1)}px)`;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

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

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (reduced || paused || HERO_FRAMES.length < 2) return;
    let interval: ReturnType<typeof setInterval> | undefined;
    let settle: ReturnType<typeof setTimeout> | undefined;
    const first = setTimeout(() => {
      interval = setInterval(() => {
        setFrameIndex((current) => {
          const next = (current + 1) % HERO_FRAMES.length;
          setOutgoingIndex(current);
          if (settle) clearTimeout(settle);
          settle = setTimeout(() => setOutgoingIndex(null), 1800);
          return next;
        });
      }, 7000);
    }, 4200);
    return () => {
      /* Both handles are cleared here. The old version overwrote the interval id
         with the settle timeout, so pausing stopped nothing after the first swap. */
      clearTimeout(first);
      if (interval) clearInterval(interval);
      if (settle) clearTimeout(settle);
    };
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
      <div ref={groundRef} className={styles.ground} aria-hidden="true">
        {HERO_FRAMES.map((frame, index) => (
          <div key={frame.src} className={styles.frameSlide} data-on={index === frameIndex ? "1" : "0"}>
            <CinemaPlate
              src={frame.src}
              priority={index === 0}
              sizes="(max-width: 720px) 100vw, 600px"
              style={{ height: "100%" }}
            />
          </div>
        ))}
      </div>

      <div className={styles.heroStage}>
        <div className={styles.titleStrip}>
          <span className={styles.rule} aria-hidden="true" />
          <h1 id="home-hero-title">One requirement, priced by every supplier, before you commit.</h1>
        </div>
      </div>

      <div className={styles.panRow}>
        <div className={styles.panCopy}>
          <p className={styles.sub}>
            The lowest price is not the lowest cost, and you pay the difference on the invoice.
          </p>
          <p className={styles.frameTitle} data-frame={frameIndex} aria-live="off">
            {HERO_FRAMES[frameIndex].title}
          </p>
          <p className={styles.proof}>The order, receipt and invoice match line by line.</p>
        </div>
        <div className={styles.panAccount}>
          <Link className={styles.cta} href="/register?type=hotel">
            Create account
          </Link>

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
            {listedSuppliers.map((sup) => (
              <figure key={sup.name} className={styles.tile} title={sup.name}>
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
  return <section className={styles.join} data-section="join-network"><div className={styles.stripInner}><h2 className={styles.stripTitle}>{T("Post one requirement and see every supplier's price against the same list.", "انشر متطلبًا واحدًا وشاهد أسعار كل مورد على القائمة نفسها.")}</h2><Link href="/register">{T("Create account", "إنشاء حساب")}</Link></div></section>;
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
