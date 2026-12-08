"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { Brand } from "@/components/v2/brand";
import styles from "./home-hero-portfolio.module.css";

export type ListedSupplierPhoto = { name: string; image: string };

/* The hero holds a set of the owner's plates and turns between them on a 3D plane.
   Only plates that pass the colour test and carry no letterbox band are here:
   hero-colour (mean saturation 0.175) and hero-colour2 (0.170). */
const HERO_FRAMES = [
  {
    src: "/hero-chess-plate.png",
    blurRight: true,
    title: "Purchasing leads get quotes on one requirement, not on different specifications.",
  },
  {
    src: "/hero-chess-plate-2.png",
    blurRight: false,
    title: "Accounting stops re-keying: one file, cost code and tax fields filled.",
  },
] as const;

export function HomeHeroPortfolio({
  belowStage,
  counters,
}: { belowStage?: ReactNode; counters?: { products: number; suppliers: number; areas: number } } = {}) {
  const { isArabic: ar } = useLanguage();
  const [frameIndex, setFrameIndex] = useState(0);
  const [outgoingIndex, setOutgoingIndex] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  /* One brand per screen: while the hero is on screen its own lockup is the only
     mark shown; the header keeps its menu, search and buttons and gets the mark
     back once the hero leaves the viewport. */
  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          document.documentElement.dataset.heroInView = entry.isIntersecting ? "1" : "0";
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      delete document.documentElement.dataset.heroInView;
    };
  }, []);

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
    let settle: ReturnType<typeof setTimeout> | undefined;
    const first = setTimeout(() => {
      const id = setInterval(() => {
        setFrameIndex((current) => {
          const next = (current + 1) % HERO_FRAMES.length;
          setOutgoingIndex(current);
          settle = setTimeout(() => setOutgoingIndex(null), 1200);
          return next;
        });
      }, 7000);
      settle = id as unknown as ReturnType<typeof setTimeout>;
    }, 4200);
    return () => {
      clearTimeout(first);
      if (settle) clearTimeout(settle);
    };
  }, [paused, reduced]);
  const T = (en: string, arText: string) => (ar ? arText : en);

  return (
    <section ref={heroRef} className={styles.hero} aria-labelledby="home-hero-title" data-hero-portfolio>
      <div className={styles.ground} aria-hidden="true">
        <Image
          key={HERO_FRAMES[frameIndex].src}
          src={HERO_FRAMES[frameIndex].src}
          alt=""
          fill
          priority
          unoptimized
          sizes="100vw"
          className={styles.frameImg}
        />
        <div className={styles.tint} />
      </div>

      <div className={styles.inner}>
        <div className={styles.brandLockup}>
          <Brand />
        </div>

        <div className={styles.base}>
          <span className={styles.rule} aria-hidden="true" />
          <h1 id="home-hero-title">Know what suppliers charge before you approve the purchase.</h1>
          <p className={styles.sub}>
            The lowest price is not the lowest cost, and you pay the difference on the invoice.
          </p>
          <p className={styles.frameTitle} data-frame={frameIndex}>
            {HERO_FRAMES[frameIndex].title}
          </p>
          <p className={styles.proof}>The order, receipt and invoice match line by line.</p>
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
          {paused ? T("Play the rotation", "شغّل التبديل") : T("Pause the rotation", "أوقف التبديل")}
        </button>
      ) : null}

      {counters ? (
        <dl className={styles.counters}>
          <div>
            <dt>{T("PRODUCTS", "منتجات")}</dt>
            <dd>{counters.products.toLocaleString("en-US")}</dd>
          </div>
          <div>
            <dt>{T("SUPPLIERS", "موردون")}</dt>
            <dd>{counters.suppliers.toLocaleString("en-US")}</dd>
          </div>
          <div>
            <dt>{T("AREAS OF SUPPLY", "مجالات التوريد")}</dt>
            <dd>{counters.areas.toLocaleString("en-US")}</dd>
          </div>
        </dl>
      ) : null}

      {belowStage}
    </section>
  );
}

export function HomeSupplierStrip({ listedSuppliers }: { listedSuppliers: ListedSupplierPhoto[] }) {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);

  return (
    <div className={styles.strip} aria-label={T("Listed suppliers", "موردون مدرجون")}>
      <p className={styles.stripLabel}>{T("Listed suppliers on the HotelsVendors registry. Photos are the suppliers' own product shots.", "موردون مدرجون في سجل HotelsVendors. الصور من منتجات الموردين.")}</p>
      <div className={styles.viewport}>
        <div className={styles.track}>
          {[...listedSuppliers, ...listedSuppliers].map((sup, i) => (
            <figure key={`${sup.name}-${i}`} className={styles.tile} aria-hidden={i >= listedSuppliers.length ? true : undefined}>
              <Image src={sup.image} alt="" width={72} height={54} sizes="72px" className={styles.tilePhoto} />
              <figcaption>{sup.name}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HomeAudience() {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);
  return (
    <div className={styles.belowFold}>
      <div className={styles.infoGrid} aria-label={T("Who HotelsVendors is for", "لمن صُممت HotelsVendors")}>
        <article className={styles.infoPanel}>
          <p>{T("FOR HOTEL TEAMS", "لفرق الفنادق")}</p>
          <h2>{T("One controlled route from need to receipt.", "مسار منضبط واحد من الاحتياج إلى الاستلام.")}</h2>
          <span>{T("Plan across properties, approve before spend and receive against the same order record.", "خطط عبر العقارات، واعتمد قبل الإنفاق، واستلم مقابل سجل الطلب نفسه.")}</span>
        </article>
        <article className={styles.infoPanel}>
          <p>{T("FOR THE SUPPLY NETWORK", "لشبكة التوريد")}</p>
          <h2>{T("Clear requirements. Traceable fulfilment.", "متطلبات واضحة. تنفيذ قابل للتتبع.")}</h2>
          <span>{T("Suppliers, carriers and funders work from the purchase record without replacing hotel authority.", "يعمل الموردون والناقلون والممولون من سجل الشراء دون استبدال صلاحيات الفندق.")}</span>
        </article>
      </div>
    </div>
  );
}
