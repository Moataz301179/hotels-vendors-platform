"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-hero-portfolio.module.css";

export type ListedSupplierPhoto = { name: string; image: string };

export function HomeHeroPortfolio({
  belowStage,
  counters,
}: { belowStage?: ReactNode; counters?: { products: number; suppliers: number; areas: number } } = {}) {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);

  const steps = [
    { n: "01", title: T("ONE REQUIREMENT", "طلب واحد"), body: T("Every supplier prices the same line.", "كل مورد يسعّر السطر نفسه.") },
    { n: "02", title: T("TWO SIGNATURES", "توقيعان"), body: T("Before an order is issued.", "قبل إصدار أي أمر شراء.") },
    { n: "03", title: T("RECEIPT AGAINST INVOICE", "استلام مقابل فاتورة"), body: T("Line by line, before settlement.", "سطرا بسطر، قبل السداد.") },
    { n: "04", title: T("ETA CHECK", "فحص الضرائب"), body: T("UUID and both tax numbers, before payment.", "المعرّف والرقمان الضريبيان، قبل الدفع.") },
  ];

  return (
    <section className={styles.hero} aria-labelledby="home-hero-title" data-hero-portfolio>
      <div className={styles.ground} aria-hidden="true">
        <Image
          src="/lobby-marble.jpg"
          alt=""
          fill
          priority
          unoptimized
          sizes="100vw"
          className={styles.groundImg}
        />
        <div className={styles.tint} />
      </div>

      <div className={styles.inner}>
        <p className={styles.eyebrow}>{T("ONE RECORD · REQUEST TO SETTLEMENT", "سجل واحد · من الطلب إلى السداد")}</p>

        <ol className={styles.steps}>
          {steps.map((step) => (
            <li key={step.n} className={styles.step}>
              <span className={styles.num}>{step.n}</span>
              <span className={styles.stepText}>
                <b>{step.title}</b>
                <span>{step.body}</span>
              </span>
            </li>
          ))}
        </ol>

        <div className={styles.base}>
          <span className={styles.rule} aria-hidden="true" />
          <h1 id="home-hero-title">{T("The full procurement system built for hotels.", "نظام المشتريات الكامل المبني للفنادق.")}</h1>
          <p className={styles.sub}>{T("Know what you are spending before you spend it.", "اعرف ما تنفقه قبل أن تنفقه.")}</p>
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
