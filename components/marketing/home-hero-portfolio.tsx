"use client";

import Image from "next/image";
import Link from "next/link";

import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-hero-portfolio.module.css";

export type ListedSupplierPhoto = { name: string; image: string };

const ACTIVITY: [string, string][][] = [
  [["PO-1048", "Bath towels · 240"], ["approved", "اعتُمد"]],
  [["RFQ-212", "3 quotes received"], ["compare", "قارن"]],
  [["GRN-98", "2 pcs short at dock"], ["flagged", "مُعلَّم"]],
  [["STOCK", "Olive oil reordered"], ["auto-draft", "مسودة"]],
];

export function HomeHeroPortfolio() {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);

  return (
    <section className={styles.hero} aria-labelledby="home-hero-title" data-hero-portfolio>
      <div className={styles.head}>
        <p className={styles.eyebrow}>{T("HOTEL PURCHASING, CONSIDERED.", "المشتريات الفندقية، بعناية.")}</p>
        <h1 id="home-hero-title">
          {ar ? (<>اعتمد طلباتك بلمسة واحدة <em>من تطبيق الموبايل.</em></>) : (<>Approve your orders in one tap <em>from your mobile app.</em></>)}
        </h1>
        <p className={styles.tagline}>{T("Integrated with your ERP.", "متكامل مع نظام الـ ERP لديك.")}</p>
        <p className={styles.lead}>
          {T(
            "A procurement operating layer for Egyptian hotel groups—connecting planning, ordering, receiving and the financial record without taking control away from the team.",
            "طبقة تشغيل للمشتريات لمجموعات الفنادق المصرية، تربط التخطيط والطلب والاستلام والسجل المالي دون سحب القرار من الفريق.",
          )}
        </p>
        <div className={styles.ctas}>
          <Link href="/platform" className={styles.ctaPrimary}>{T("See the platform", "شاهد المنصة")}</Link>
          <Link href="/catalog" className={styles.ctaSecondary}>{T("Browse catalogue", "تصفح الكتالوج")}</Link>
        </div>
      </div>

      <div className={styles.infoGrid} aria-label={T("Who HotelsVendors is for", "لمن صُممت HotelsVendors")}>
        <article className={styles.infoPanel}>
          <p>{T("FOR HOTEL TEAMS", "لفرق الفنادق")}</p>
          <h2>{T("One controlled route from need to receipt.", "مسار منضبط واحد من الاحتياج إلى الاستلام.")}</h2>
          <span>{T("Plan across properties, approve before spend and receive against the same order record.", "خطط عبر العقارات، واعتمد قبل الإنفاق، واستلم مقابل سجل الطلب نفسه.")}</span>
          <Link href="/solutions/hotels">{T("Explore hotel workflows", "استكشف مسارات الفنادق")}</Link>
        </article>
        <article className={styles.infoPanel}>
          <p>{T("FOR THE SUPPLY NETWORK", "لشبكة التوريد")}</p>
          <h2>{T("Clear requirements. Traceable fulfilment.", "متطلبات واضحة. تنفيذ قابل للتتبع.")}</h2>
          <span>{T("Suppliers, carriers and funders work from the purchase record without replacing hotel authority.", "يعمل الموردون والناقلون والممولون من سجل الشراء دون استبدال صلاحيات الفندق.")}</span>
          <Link href="/solutions/suppliers">{T("Explore supplier workflows", "استكشف مسارات الموردين")}</Link>
        </article>
      </div>

      <div className={styles.etaTrust}>
        <img src="/eta-seal.png" width={26} height={26} alt={T("Built for Egyptian e-invoicing (ETA)", "مبني للفاتورة الإلكترونية المصرية (ETA)")} />
        <span aria-hidden="true">{T("Built for Egyptian e-invoicing (ETA)", "مبني للفاتورة الإلكترونية المصرية (ETA)")}</span>
      </div>

      <div className={styles.productStage} aria-label={T("HotelsVendors web dashboard and HOVIN mobile app. Sample data.", "لوحة تحكم HotelsVendors على الويب وتطبيق HOVIN للهاتف. بيانات توضيحية.")}>
        <span className={styles.sampleTag}>{T("Sample data", "بيانات توضيحية")}</span>

        <div className={styles.dashFrame}>
          <div className={styles.dashBar}><i /><i /><i /><span>app.hotelsvendors.com</span></div>
          <div className={styles.dashBody}>
            <div className={styles.kpis}>
              <div className={styles.kpi}><small>{T("Open purchase orders", "أوامر شراء مفتوحة")}</small><b>24</b><em className={styles.up}>+3 {T("today", "اليوم")}</em></div>
              <div className={styles.kpi}><small>{T("Live RFQs", "طلبات عروض نشطة")}</small><b>7</b><em className={styles.up}>2 {T("new quotes", "عرضان جديدان")}</em></div>
              <div className={styles.kpi}><small>{T("Items below par", "أصناف تحت المستوى")}</small><b>3</b><em className={styles.down}>-1 {T("this week", "هذا الأسبوع")}</em></div>
            </div>
            <div className={styles.chartCard}>
              <div className={styles.chartHead}><span>{T("Spend vs budget · this week", "الإنفاق مقابل الميزانية · هذا الأسبوع")}</span><i>{T("Live", "مباشر")}</i></div>
              <svg className={styles.chart} viewBox="0 0 560 160" preserveAspectRatio="none" aria-hidden="true">
                <line x1="0" y1="40" x2="560" y2="40" className={styles.grid} />
                <line x1="0" y1="80" x2="560" y2="80" className={styles.grid} />
                <line x1="0" y1="120" x2="560" y2="120" className={styles.grid} />
                <path className={styles.budgetLine} d="M0 70 H560" />
                <path className={styles.spendLine} d="M0 130 C60 122 90 96 150 100 C210 104 240 60 300 66 C360 72 400 44 460 50 C510 55 540 34 560 30" />
                <circle className={styles.dotEnd} cx="560" cy="30" r="5" />
              </svg>
              <div className={styles.stockBars}>
                <div><span>{T("Linen", "المفروشات")}</span><div className={styles.track}><b style={{ ["--w" as string]: "82%" }} /></div></div>
                <div><span>{T("F&B dry goods", "الأغذية الجافة")}</span><div className={styles.track}><b style={{ ["--w" as string]: "64%" }} /></div></div>
                <div><span>{T("Amenities", "لوازم الضيافة")}</span><div className={styles.track}><b style={{ ["--w" as string]: "47%" }} /></div></div>
              </div>
            </div>
            <div className={styles.rowsCard}>
              <div className={styles.chartHead}><span>{T("Latest activity", "أحدث الحركات")}</span><i>{T("Live", "مباشر")}</i></div>
              {ACTIVITY.map((row, k) => (
                <div key={row[0][0]} className={styles.actRow} style={{ ["--k" as string]: k }}>
                  <b>{row[0][0]}</b><span>{ar ? (k === 0 ? "مناشف حمام · 240" : k === 1 ? "3 عروض أسعار واردة" : k === 2 ? "نقص قطعتين عند الاستلام" : "أعيد طلب زيت الزيتون") : row[0][1]}</span><em>{ar ? row[1][1] : row[1][0]}</em>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.phoneFrame} aria-label={T("HOVIN mobile receiving screen. Sample data.", "شاشة الاستلام في تطبيق HOVIN. بيانات توضيحية.")}>
          <div className={styles.phoneNotch} />
          <div className={styles.phoneScreen}>
            <div className={styles.phoneHead}><b>HOVIN</b><span>{T("Receiving", "الاستلام")}</span></div>
            <div className={styles.phonePo}>PO-1042</div>
            <div className={styles.phoneItem} style={{ ["--k" as string]: 0 }}><i /><span>{T("Bath towels", "مناشف حمام")}</span><em>240/240</em></div>
            <div className={styles.phoneItem} style={{ ["--k" as string]: 1 }}><i /><span>{T("Pillow covers", "أغطية وسائد")}</span><em>118/120</em></div>
            <div className={styles.phoneItem} style={{ ["--k" as string]: 2 }}><i /><span>{T("Shampoo 30 ml", "شامبو 30 مل")}</span><em>96/96</em></div>
            <div className={styles.scanBtn}><span className={styles.scanLine} />{T("Scan items", "امسح الأصناف")}</div>
            <div className={styles.phoneNote}>{T("2 pcs short · flagged to buyer", "نقص قطعتين · أُبلغ المشتري")}</div>
          </div>
        </div>
      </div>
      <p className={styles.imageCaption}>{T("One record from request to receiving — web dashboard for the office, HOVIN for the dock.", "سجل واحد من الطلب إلى الاستلام — لوحة الويب للمكتب، وHOVIN عند الرصيف.")}</p>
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
