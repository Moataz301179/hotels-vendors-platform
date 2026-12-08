"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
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

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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
  }, []);
  const T = (en: string, arText: string) => (ar ? arText : en);

  return (
    <section className={styles.hero} aria-labelledby="home-hero-title" data-hero-portfolio>
      <div className={styles.ground} aria-hidden="true">
        {HERO_FRAMES.map((frame, index) => (
          <div
            key={frame.src}
            className={styles.frame}
            data-active={index === frameIndex ? "true" : "false"}
            data-out={index === outgoingIndex ? "true" : "false"}
          >
            <Image
              src={frame.src}
              alt=""
              fill
              priority={index === 0}
              unoptimized
              sizes="100vw"
              className={styles.frameImg}
            />
            {frame.blurRight ? (
              <div className={styles.frameBlur} style={{ backgroundImage: `url(${frame.src})` }} />
            ) : null}
          </div>
        ))}
        <div className={styles.tint} />
      </div>

      <div className={styles.inner}>
        <div className={styles.base}>
          <span className={styles.rule} aria-hidden="true" />
          <h1 id="home-hero-title">Know what suppliers charge before you approve the purchase.</h1>
          <p className={styles.sub}>
            Quotes arrive on different specifications, so the lowest price is not the lowest cost, and you pay the
            difference on the invoice.
          </p>
          <p className={styles.frameTitle} aria-live="polite" data-frame={frameIndex}>
            {HERO_FRAMES[frameIndex].title}
          </p>
          <p className={styles.proof}>The order, receipt and invoice match line by line.</p>
          <Link className={styles.cta} href="/register?type=hotel">
            Create your hotel account
          </Link>
          <p className={styles.micro}>
            You add one line with the quantity and the delivery date. The quotes come back to your workspace.
          </p>
        </div>
      </div>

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
