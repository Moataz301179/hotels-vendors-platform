"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n/language-context";
import Image from "next/image";
import styles from "./home-hero-portfolio.module.css";
import { HERO_STATUS as S, type HeroStatus as Status } from "./home-hero-status";

export type ListedSupplierPhoto = { name: string; image: string };

function Chip({ status, ar }: { status: Status; ar: boolean }) {
  const label = ar ? { Live: "فعال", Partial: "جزئي", Planned: "مخطط" }[status] : status;
  return <em className={styles.chip} data-status={status}>{label}</em>;
}

export function HomeHeroPortfolio({ listedSuppliers }: { listedSuppliers: ListedSupplierPhoto[] }) {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);

  return (
    <section className={styles.hero} aria-labelledby="home-hero-title" data-hero-portfolio>
      <div className={styles.head}>
        <p className={styles.eyebrow}>{T("HOTEL PURCHASING, CONSIDERED.", "المشتريات الفندقية، بعناية.")}</p>
        <h1 id="home-hero-title">
          {ar ? (<>ضيافة جيدة.<br /><em>توريد مدروس.</em></>) : (<>Good hospitality.<br /><em>Considered purchasing.</em></>)}
        </h1>
        <p className={styles.lead}>
          {T(
            "One purchase order brings hotel purchasing, supply and funding into the same conversation.",
            "طلب شراء واحد يجمع توريد الفندق والإمداد والتمويل في حوار واحد.",
          )}
        </p>
        <div className={styles.ctas}>
          <Link href="/solutions/hotels" className={styles.ctaPrimary}>{T("Hotels", "الفنادق")}</Link>
          <Link href="/solutions/suppliers" className={styles.ctaSecondary}>{T("Suppliers", "الموردون")}</Link>
        </div>
      </div>

      <div className={styles.stage}>
        <div className={styles.webCard} role="img" aria-label={T("HotelsVendors web app portfolio, demo data", "لوحة تطبيق الويب HotelsVendors، بيانات تجريبية")}>
          <div className={styles.webBar}>
            <strong>{T("Portfolio", "المحفظة")}</strong>
            <span className={styles.pill}>{T("All hotels", "كل الفنادق")}</span>
            <span className={styles.pill}>{T("This month", "هذا الشهر")}</span>
            <span className={styles.spacer} />
            <span className={styles.demo}>{T("Demo data", "بيانات تجريبية")}</span>
            <span className={styles.appTag}>{T("HotelsVendors web app", "تطبيق الويب HotelsVendors")}</span>
          </div>

          <div className={styles.kpis}>
            <div><span>{T("Awaiting approval", "بانتظار الموافقة")} <Chip status={S.approval} ar={ar} /></span><b>EGP 75,800</b><i className={styles.kpiBar} /></div>
            <div><span>{T("Cost", "التكلفة")} <Chip status={S.cost} ar={ar} /></span><b>EGP 412k <small>{T("this month", "هذا الشهر")}</small></b></div>
            <div><span>{T("Wastage", "الهدر")} <Chip status={S.wastage} ar={ar} /></span><b>2.1% <small>{T("from counts", "من الجرد")}</small></b></div>
          </div>

          <div className={styles.panels}>
            <div className={styles.panel}>
              <h3>{T("Invoice scan", "مسح الفاتورة")} <Chip status={S.invoiceLink} ar={ar} /></h3>
              <ul className={styles.rows}>
                <li><span>INV-8830 · PO-2411</span><b>{T("ETA ID pending", "المعرّف الضريبي معلق")}</b></li>
                <li><span>INV-8821 · PO-2398</span><b data-ok="1">{T("Matched · ETA ID accepted", "مطابقة · المعرّف مقبول")}</b></li>
                <li><span>INV-8826 · PO-2407</span><b>{T("Short received: 48 of 60", "استلام ناقص: 48 من 60")}</b></li>
              </ul>
              <div className={styles.scanZone}>
                <span>{T("Scan a paper invoice", "مسح فاتورة ورقية")}</span>
                <Chip status={S.invoiceScan} ar={ar} />
              </div>
            </div>

            <div className={styles.panelStack}>
              <div className={styles.panel}>
                <h3>{T("Cost and wastage", "التكلفة والهدر")} <Chip status={S.costWastage} ar={ar} /></h3>
                <ul className={styles.watch}>
                  <li data-tone="warn">{T("Cleaning chemicals spend up 12%", "إنفاق مواد التنظيف ارتفع 12%")}</li>
                  <li data-tone="mid">{T("Count variance: olive oil, 3 L short", "فرق جرد: زيت الزيتون ناقص 3 لتر")}</li>
                  <li data-tone="ok">{T("Linen cost within last month's range", "تكلفة الكتان ضمن نطاق الشهر الماضي")}</li>
                </ul>
              </div>
              <div className={styles.panel}>
                <h3>{T("Predictive order", "الطلب التنبؤي")} <Chip status={S.predictive} ar={ar} /></h3>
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

        <div className={styles.phone} role="img" aria-label={T("HOVIN mobile app, invoice matched to a purchase order, demo data", "تطبيق HOVIN، فاتورة مطابقة لأمر شراء، بيانات تجريبية")}>
          <div className={styles.phoneTop}><span>9:41</span><i className={styles.notch} /><span /></div>
          <div className={styles.phoneApp}>HOVIN <Chip status={S.phoneMatch} ar={ar} /></div>
          <div className={styles.paper} aria-hidden="true">
            <b>{T("INVOICE", "فاتورة")} INV-8830</b>
            <i /><i /><i /><i className={styles.short} />
          </div>
          <div className={styles.sheet}>
            <div className={styles.matched}>{T("Matched to PO", "مطابقة لأمر الشراء")}</div>
            <strong>PO-2411</strong>
            <span>{T("10 of 10 lines · EGP 48,500", "10 من 10 بنود · 48,500 جنيه")}</span>
            <span className={styles.eta}>{T("ETA ID", "المعرّف الضريبي")}: 7K2X…N0C</span>
            <span className={styles.scanNote}>{T("Camera scan", "المسح بالكاميرا")} <Chip status={S.cameraScan} ar={ar} /></span>
          </div>
        </div>
      </div>

      <p className={styles.legend}>
        {T(
          "Demo data. Live: in use today. Partial: works with limits. Planned: not built yet.",
          "بيانات تجريبية. فعال: قيد الاستخدام اليوم. جزئي: يعمل بحدود. مخطط: لم يُبنَ بعد.",
        )}
      </p>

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
    </section>
  );
}
