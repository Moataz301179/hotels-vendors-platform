"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { CinemaPlate } from "./cinema-plate";
import styles from "./home-hero-portfolio.module.css";

export type ListedSupplierPhoto = { name: string; image: string };

/* One plate, the owner's: hero-entrance.jpg, portrait. The stylesheet caps it at
   736px so it can never stretch across the band, and the type sits on a charcoal
   plate that meets it. No scrim, no second plate. */
const HERO_FRAMES = [
  {
    src: "/hero-entrance.jpg",
    blurRight: false,
    title: "Accounting stops re-keying: one file, cost code and tax fields filled.",
  },
] as const;

/* A 32x20 stand-in for the first plate, inlined in the page, so a cold load paints
   the room straight away instead of a black frame while the full plate decodes. */
const HERO_POSTER = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABIMDRANCxIQDhAUExIVGywdGxgYGzYnKSAsQDlEQz85Pj1HUGZXR0thTT0+WXlaYWltcnNyRVV9hnxvhWZwcm7/2wBDARMUFBsXGzQdHTRuST5Jbm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm7/wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDOkZorcOSHOcZB4NLEzNGJMdBnGaSZlFkqc7iS3TtuFXIIQtvglfu461JRSszJczxS7VGJVVQeM963X2tbISqFvKToee9YKiWOzkBC7hLgHscL1HtV62nMmiQzLsMgAyemADg+tNEsqRjzAA5JB7VbLlY/8aKKQypG23nAI3gbSOMVJpt2V05yIoxiLd37seOtFFNAz//Z";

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
      <div className={styles.ground} aria-hidden="true">
        <CinemaPlate
          key={HERO_FRAMES[frameIndex].src}
          src={HERO_FRAMES[frameIndex].src}
          priority
          unoptimized
          sizes="100vw"
          style={{ height: "100%" }}
        />
      </div>

      <div className={styles.heroStage}>
        <div className={styles.brandBlock}>
          <Image src="/logo-icon.svg" alt="" width={48} height={48} className={styles.brandMark} />
          <span className={styles.brandName}>HOTELS VENDORS</span>
          <span className={styles.brandTag}>THE MARKET CHANGER</span>
        </div>

        <div className={styles.titleStrip}>
          <span className={styles.rule} aria-hidden="true" />
          <h1 id="home-hero-title">Know what suppliers charge before you approve the purchase.</h1>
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
          {counters ? (
            <dl className={styles.counters}>
              <div>
                <dt>{T("Products", "منتجات")}</dt>
                <dd>{counters.products.toLocaleString("en-US")}</dd>
              </div>
              <div>
                <dt>{T("Suppliers", "موردون")}</dt>
                <dd>{counters.suppliers.toLocaleString("en-US")}</dd>
              </div>
              <div>
                <dt>{T("Areas of supply", "مجالات التوريد")}</dt>
                <dd>{counters.areas.toLocaleString("en-US")}</dd>
              </div>
            </dl>
          ) : null}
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
        <h2 id="supplier-strip-title" className={styles.stripTitle}>{T("Listed suppliers in the HV registry", "موردون مدرجون في سجل HV")}</h2>
        <div className={styles.viewport}>
          <div className={styles.track}>
            {listedSuppliers.map((sup) => (
              <figure key={sup.name} className={styles.tile} title={sup.name}>
                <Image src={sup.image} alt={sup.name} width={150} height={40} sizes="150px" className={styles.tilePhoto} />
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
  return <section className={styles.join} data-section="join-network"><div className={styles.stripInner}><h2 className={styles.stripTitle}>{T("Join the biggest supplier network for the hospitality sector in Egypt", "انضم إلى أكبر شبكة موردين لقطاع الضيافة في مصر")}</h2><Link href="/register">{T("Create account", "إنشاء حساب")}</Link></div></section>;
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
