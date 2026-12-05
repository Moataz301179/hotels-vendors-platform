"use client";

import Link from "next/link";
import { SlideUp } from "./slide-up";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { HomeRecordFlow } from "./home-record-flow";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-hero-portfolio.module.css";
import { HovinReceivingDemo } from "./home-hovin-screens";

export type ListedSupplierPhoto = { name: string; image: string };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out = (t: number) => 1 - Math.pow(1 - t, 3);

export function HomeHeroPortfolio({ belowStage }: { belowStage?: ReactNode } = {}) {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);
  const wrap = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const phone = useRef<HTMLDivElement>(null);
  const dash = useRef<HTMLDivElement>(null);
  const [flowP, setFlowP] = useState(0);
  const [phoneOn, setPhoneOn] = useState(false);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (!phoneOn || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setFrame((f) => (f + 1) % 3), 2800);
    return () => window.clearInterval(id);
  }, [phoneOn]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPhoneOn(true);
      // Reduced motion: a short cross-fade stands in for the flip, once, when the hero is in view.
      const el = wrap.current;
      const crossFade = () => {
        if (cover.current) {
          cover.current.style.transition = "opacity 520ms ease-out";
          cover.current.style.opacity = "0";
          cover.current.style.pointerEvents = "none";
        }
        if (phone.current) {
          phone.current.style.transition = "opacity 520ms ease-out, transform 520ms ease-out";
          phone.current.style.opacity = "1";
          phone.current.style.transform = "translateY(0) scale(1)";
        }
      };
      if (!el) { crossFade(); return; }
      // Trigger the cross-fade at the point where the flip would begin, so the photo still
      // holds the top of the hero and the dashboard arrives without a blank stage.
      let done = false;
      const tick = () => {
        if (done) return;
        const r = el.getBoundingClientRect();
        const span = Math.max(1, r.height - window.innerHeight);
        if (-r.top / span > 0.25) { done = true; crossFade(); }
      };
      tick();
      window.addEventListener("scroll", tick, { passive: true });
      window.addEventListener("resize", tick);
      return () => { window.removeEventListener("scroll", tick); window.removeEventListener("resize", tick); };
    }
    const el = wrap.current;
    if (!el) return;
    let raf = 0;
    const apply = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      const p = clamp(-r.top / span);
      setFlowP(p);
      const f = inOut(clamp(p / 0.45));
      if (cover.current) {
        cover.current.style.transform = `rotateX(${(-180 * f).toFixed(2)}deg)`;
        cover.current.style.pointerEvents = p > 0.02 ? "none" : "auto";
      }
      if (dash.current) {
        dash.current.style.transform = `translateY(${((1 - f) * 3).toFixed(2)}%) scale(${(0.94 + 0.06 * f).toFixed(4)})`;
      }
      const e = out(clamp((p - 0.55) / 0.25));
      if (phone.current) {
        phone.current.style.transform = `translateY(${((1 - e) * 115).toFixed(2)}%) scale(${(0.82 + 0.18 * e).toFixed(4)})`;
        phone.current.style.opacity = String(e);
      }
      setPhoneOn(p > 0.55);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(apply); };
    apply();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); if (raf) cancelAnimationFrame(raf); };
  }, []);

  return (
    <section className={styles.hero} aria-labelledby="home-hero-title" data-hero-portfolio>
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

      <div className={styles.book} ref={wrap}>
        <div className={styles.stage}>
          <div className={styles.recordLayer}>
            <HomeRecordFlow locale={ar ? "ar" : "en"} progress={flowP} />
          </div>
          <div className={styles.cover} ref={cover}>
            <p className={styles.scrollHint} aria-hidden="true">{T("Scroll", "مرر للأسفل")}</p>
          </div>
        </div>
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
      <p className={styles.stripLabel}>{T("Listed suppliers on the HotelsVendors registry.", "موردون مدرجون في سجل HotelsVendors.")}</p>
      <div className={styles.viewport}>
        <div className={styles.track}>
          {[...listedSuppliers, ...listedSuppliers].map((sup, i) => (
            <figure key={`${sup.name}-${i}`} className={styles.tile} aria-hidden={i >= listedSuppliers.length ? true : undefined}>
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
