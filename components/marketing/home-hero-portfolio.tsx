"use client";

import Link from "next/link";
import { SlideUp } from "./slide-up";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-hero-portfolio.module.css";
import { HovinReceivingDemo } from "./home-hovin-screens";
import { HomeHeroShell } from "./home-hero-shell";

export type ListedSupplierPhoto = { name: string; image: string };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out = (t: number) => 1 - Math.pow(1 - t, 3);

export function HomeHeroPortfolio({ belowStage }: { belowStage?: ReactNode } = {}) {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);
  const wrap = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const dash = useRef<HTMLDivElement>(null);
  const phone = useRef<HTMLDivElement>(null);
  const [phoneOn, setPhoneOn] = useState(false);
  const [frame, setFrame] = useState(0);

  // The hero subject is a named slot, not a committed image: whatever the visuals
  // lane assigns lands in public/hero/hero-slot.json and appears without a rebuild.
  // A photograph only renders when the assignment carries both alt strings.
  const [slot, setSlot] = useState<{ src: string; alt_en: string; alt_ar: string } | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/hero/hero-slot.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d && typeof d.src === "string" && typeof d.alt_en === "string" && typeof d.alt_ar === "string") {
          setSlot(d);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Preview-only treatment switch: ?hero=a|b|c|d picks a composition. No param = the live look.
  const [variant, setVariant] = useState<string | null>(null);
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("hero");
    if (v) setVariant(v.toLowerCase());
  }, []);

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

  if (variant === "shell") {
    return <HomeHeroShell />;
  }

  if (variant) {
    const titleNode = ar ? (
      <>{T("نظام المشتريات الكامل المبني للفنادق المصرية.", "نظام المشتريات الكامل المبني للفنادق المصرية.")}</>
    ) : (
      <>
        The full procurement system <em>built for Egyptian hotels.</em>
      </>
    );
    return (
      <section className={styles.hero} aria-labelledby="home-hero-title" data-hero-portfolio data-hero-variant={variant}>
        <div className={styles.vstage} data-hero-subject-slot>
          {slot ? (
            // The assigned photograph drops in from public/hero/hero-slot.json:
            // it goes in whole, at its own aspect ratio, never cropped.
            <img src={slot.src} alt={ar ? slot.alt_ar : slot.alt_en} className={styles.vphoto} />
          ) : (
            <div className={styles.vslot} aria-hidden="true">
              <span>subject slot</span>
            </div>
          )}
        </div>
        <div className={styles.vhead}>
          <h1 id="home-hero-title">{titleNode}</h1>
          <p className={styles.vlead}>
            {T("Approve your orders in one tap from your mobile app.", "اعتمد طلباتك بلمسة واحدة من تطبيق الموبايل.")}
          </p>
          <div className={styles.vctas}>
            <Link href="/solutions/hotels" className={styles.vbtn}>{T("Hotels", "الفنادق")}</Link>
            <Link href="/solutions/suppliers" className={styles.vlink}>{T("Suppliers", "الموردون")}</Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.hero} aria-labelledby="home-hero-title" data-hero-portfolio data-hero-variant={variant ?? undefined}>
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
          <div className={styles.dashLayer}>
            <div className={styles.dash} ref={dash} data-frame={frame}>
              <aside className={styles.appSide} aria-hidden="true">
                <b>HotelsVendors</b>
                <span>{T("Orders", "الطلبات")}</span><span data-on="1">{T("Approvals", "الموافقات")}</span><span>{T("Receiving", "الاستلام")}</span><span>{T("Invoices", "الفواتير")}</span><span>{T("Marketplace", "السوق")}</span>
              </aside>
              <div className={styles.dashMain}>
                <div className={styles.webCard} role="img" aria-label={T("HotelsVendors web app portfolio, demo data", "لوحة تطبيق الويب HotelsVendors، بيانات تجريبية")}>
                  <div className={styles.webBar}>
                    <strong>{T("Portfolio", "المحفظة")}</strong>
                    <span className={styles.pill}>{T("All hotels", "كل الفنادق")}</span>
                    <span className={styles.pill}>{T("This month", "هذا الشهر")}</span>
                    <span className={styles.spacer} />
                    
                    <span className={styles.appTag}>{T("HotelsVendors web app", "تطبيق الويب HotelsVendors")}</span>
                  </div>

                  <div className={styles.kpis}>
                    <div><span>{T("Awaiting approval", "بانتظار الموافقة")}</span><b>EGP 75,800</b><i className={styles.kpiBar} /></div>
                    <div><span>{T("Cost", "التكلفة")}</span><b>EGP 412k <small>{T("this month", "هذا الشهر")}</small></b></div>
                    <div><span>{T("Wastage", "الهدر")}</span><b>2.1% <small>{T("from counts", "من الجرد")}</small></b></div>
                  </div>

                  <div className={styles.chartCard} aria-hidden="true">
                    <span>{T("Monthly spend by hotel", "الإنفاق الشهري حسب الفندق")}</span>
                    <svg viewBox="0 0 300 40" preserveAspectRatio="none">
                      <line className={styles.g} x1="0" x2="300" y1="10" y2="10" /><line className={styles.g} x1="0" x2="300" y1="20" y2="20" /><line className={styles.g} x1="0" x2="300" y1="30" y2="30" />
                      <polyline className={`${styles.l} ${styles.l1}`} points="5,30 65,20 125,24 185,10 245,14 295,3" />
                      <polyline className={`${styles.l} ${styles.l2}`} points="5,34 65,31 125,20 185,25 245,17 295,15" />
                      <polyline className={`${styles.l} ${styles.l3}`} points="5,38 65,35 125,36 185,31 245,32 295,26" />
                    </svg>
                  </div>

                  <div className={styles.panels}>
                    <div className={styles.panel}>
                      <h3>{T("Invoice scan", "مسح الفاتورة")}</h3>
                      <ul className={styles.rows}>
                        <li><span>INV-8830 · PO-2411</span><b data-tone="warn">{T("ETA ID pending", "المعرّف الضريبي معلق")}</b></li>
                        <li><span>INV-8821 · PO-2398</span><b data-ok="1" data-tone="ok">{T("Matched · ETA ID accepted", "مطابقة · المعرّف مقبول")}</b></li>
                        <li><span>INV-8826 · PO-2407</span><b data-tone="bad">{T("Short received: 48 of 60", "استلام ناقص: 48 من 60")}</b></li>
                      </ul>
                      <div className={styles.scanZone}>
                        <span>{T("Scan a paper invoice", "مسح فاتورة ورقية")}</span>
                       
                      </div>
                    </div>

                    <div className={styles.panelStack}>
                      <div className={styles.panel}>
                        <h3>{T("Cost & wastage", "التكلفة والهدر")}</h3>
                        <ul className={styles.watch}>
                          <li data-tone="warn">{T("Cleaning chemicals spend up 12%", "إنفاق مواد التنظيف ارتفع 12%")}</li>
                          <li data-tone="mid">{T("Count variance: olive oil, 3 L short", "فرق جرد: زيت الزيتون ناقص 3 لتر")}</li>
                          <li data-tone="ok">{T("Linen cost within last month's range", "تكلفة الكتان ضمن نطاق الشهر الماضي")}</li>
                        </ul>
                      </div>
                      <div className={styles.panel}>
                        <h3>{T("Predictive cost", "التكلفة التنبؤية")}</h3>
                        <ul className={styles.rows}>
                          <li><span>{T("Bath towels 70x140", "مناشف حمام 70x140")}</span><b>200 {T("pcs", "قطعة")}</b></li>
                          <li><span>{T("Rice 25kg", "أرز 25 كجم")}</span><b>30 {T("bags", "كيس")}</b></li>
                          <li><span>{T("Shampoo 30ml", "شامبو 30 مل")}</span><b>2,000</b></li>
                        </ul>
                        <p className={styles.foot}>{T("Suggested from your delivery history. You approve every order.", "اقتراحات من سجل توريدك. أنت توافق على كل طلب.")}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className={styles.phoneSlot} ref={phone}>
              <HovinReceivingDemo play={phoneOn} set="final" />
              <p className={styles.phoneCap}>{T("HOVIN receiving screen", "شاشة الاستلام في HOVIN")}</p>
            </div>
          </div>
          <div className={styles.cover} ref={cover}>
            <Image src="/atelier-lobby.jpg" alt={T("Lounge seating and chandeliers inside a hotel", "مقاعد وثريات داخل فندق")} fill priority sizes="100vw" className={styles.coverPhoto} />
            <div className={styles.coverScrim} />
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
