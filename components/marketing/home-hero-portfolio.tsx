"use client";

import Link from "next/link";
import { SlideUp } from "./slide-up";
import Image from "next/image";
import type { ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-hero-portfolio.module.css";

export type ListedSupplierPhoto = { name: string; image: string };

export function HomeHeroPortfolio({ belowStage }: { belowStage?: ReactNode } = {}) {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);

  return (
    <section className={styles.hero} aria-labelledby="home-hero-title" data-hero-portfolio>
      <div className={styles.top}>
        <SlideUp className={styles.head}>
        <h1 id="home-hero-title">
          {T("The full procurement system built for Egyptian hotels.", "نظام المشتريات الكامل المبني للفنادق المصرية.")}
        </h1>
        <p className={styles.leadLine}>
          {T("Approve your orders in one tap from your mobile app.", "اعتمد طلباتك بلمسة واحدة من تطبيق الموبايل.")}
        </p>
        <p className={styles.tagline}>{T("Integrated with your ERP.", "متكامل مع نظام الـ ERP لديك.")}</p>
        <div className={styles.ctas}>
          <Link href="/solutions/hotels" className={styles.ctaPrimary}>{T("Hotels", "الفنادق")}</Link>
          <Link href="/solutions/suppliers" className={styles.ctaSecondary}>{T("Suppliers", "الموردون")}</Link>
        </div>
        </SlideUp>
        <figure className={styles.portrait}>
          <Image
            src="/hero-entrance.jpg"
            width={720}
            height={900}
            priority
            sizes="(max-width: 900px) 100vw, 520px"
            className={styles.portraitImg}
            alt={T("Lit hotel entrance at night, glass doors and warm stone walls", "مدخل فندق مضاء ليلا، أبواب زجاجية وجدران حجرية دافئة")}
          />
        </figure>
      </div>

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
          <SlideUp as="article" className={styles.infoPanel}>
            <p>{T("FOR HOTEL TEAMS", "لفرق الفنادق")}</p>
            <h2>{T("One controlled route from need to receipt.", "مسار منضبط واحد من الاحتياج إلى الاستلام.")}</h2>
            <span>{T("Plan across properties, approve before spend and receive against the same order record.", "خطط عبر العقارات، واعتمد قبل الإنفاق، واستلم مقابل سجل الطلب نفسه.")}</span>
            <Link href="/solutions/hotels">{T("Explore hotel workflows", "استكشف مسارات الفنادق")}</Link>
          </SlideUp>
          <SlideUp as="article" className={styles.infoPanel}>
            <p>{T("FOR THE SUPPLY NETWORK", "لشبكة التوريد")}</p>
            <h2>{T("Clear requirements. Traceable fulfilment.", "متطلبات واضحة. تنفيذ قابل للتتبع.")}</h2>
            <span>{T("Suppliers, carriers and funders work from the purchase record without replacing hotel authority.", "يعمل الموردون والناقلون والممولون من سجل الشراء دون استبدال صلاحيات الفندق.")}</span>
            <Link href="/solutions/suppliers">{T("Explore supplier workflows", "استكشف مسارات الموردين")}</Link>
          </SlideUp>
        </div>

        <SlideUp className={styles.etaTrust}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/eta-seal.png" width={26} height={26} alt={T("Built for Egyptian e-invoicing (ETA)", "مبني للفاتورة الإلكترونية المصرية (ETA)")} />
          <span aria-hidden="true">{T("Built for Egyptian e-invoicing (ETA)", "مبني للفاتورة الإلكترونية المصرية (ETA)")}</span>
        </SlideUp>
      </div>
  );
}
