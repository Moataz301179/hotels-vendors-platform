"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { CinemaPlate } from "./cinema-plate";
import styles from "./home-hero-portfolio.module.css";

export type ListedSupplierPhoto = { name: string; image: string };

/* The hero group: the hotel entrance first, then the remaining owner
   photographs in supplied order. The frame fills the content column so the
   sides are never empty (owner instruction, 2026-12-10); the camera moves
   inside each image while the frame and page stay still. */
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
  const pinRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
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

  /* Scroll cinema: progress through the tall hero track drives a camera
     inside each image (dolly scale plus gentle pan/tilt on the image itself,
     never on the slide or frame), crossfading to the next; the last frame
     rests, then the page releases into the pans below. Pausing freezes the
     camera where it is; reduced motion never starts it. */
  useEffect(() => {
    if (typeof window === "undefined" || reduced) return;
    let raf = 0;
    let frozen = -1;
    const apply = () => {
      const track = pinRef.current;
      if (!track) return;
      const span = track.offsetHeight - window.innerHeight;
      let p = span > 0 ? -track.getBoundingClientRect().top / span : 0;
      p = Math.min(1, Math.max(0, p));
      if (paused) {
        if (frozen < 0) frozen = p;
        p = frozen;
      } else {
        frozen = -1;
      }
      const count = HERO_FRAMES.length;
      const pos = p * (count - 1);
      slideRefs.current.forEach((slide, i) => {
        if (!slide) return;
        const local = Math.min(1, Math.max(0, pos - i + 0.5));
        const opacity = Math.min(1, Math.max(0, 1 - Math.abs(pos - i)));
        slide.style.opacity = opacity.toFixed(3);
        slide.style.transform = "";
        const img = slide.querySelector("img");
        if (!img) return;
        const zoomIn = i % 2 === 0;
        const scale = zoomIn ? 1.18 - 0.18 * local : 1 + 0.18 * local;
        const tx = (0.5 - local) * 4;
        const ty = (0.5 - local) * 2;
        const rot = (local - 0.5) * 2;
        img.style.transform = `scale(${scale.toFixed(4)}) translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%) rotate(${rot.toFixed(2)}deg)`;
      });
      const active = Math.round(pos);
      setFrameIndex((current) => (current === active ? current : active));
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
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
      <div ref={pinRef} className={styles.heroPin}>
        <div className={styles.heroSticky}>
      <div ref={groundRef} className={styles.ground} aria-hidden="true">
        {HERO_FRAMES.map((frame, index) => (
          <div key={frame.src} ref={(el) => { slideRefs.current[index] = el; }} className={styles.frameSlide} data-on={index === frameIndex ? "1" : "0"}>
            <CinemaPlate
              src={frame.src}
              priority={index === 0}
              sizes="100vw"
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
