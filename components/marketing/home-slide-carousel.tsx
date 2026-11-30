"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-slide-carousel.module.css";

type Slide = {
  id: string;
  titleEn: string;
  titleAr: string;
  captionEn: string;
  captionAr: string;
  dev?: boolean;
  sample?: boolean;
  visual: (ar: boolean) => ReactNode;
};

const T = (en: string, ar: string, isAr: boolean) => (isAr ? ar : en);

function DevBadge({ ar }: { ar: boolean }) {
  return <span className={styles.devBadge}>{ar ? "قيد التطوير" : "In development"}</span>;
}

/* Slide 1: three offer cards for the same request */
function OffersVisual(ar: boolean) {
  const offers = [
    { img: "/catalog-approved/p003.webp", alt: "Folded white cotton towels", supplier: ar ? "العرض أ" : "Offer A", unit: "EGP 96", del: ar ? "الخميس" : "Thu", total: "EGP 9,600", best: true },
    { img: "/catalog-approved/p025.webp", alt: "Towels Opal", supplier: ar ? "العرض ب" : "Offer B", unit: "EGP 99", del: ar ? "السبت" : "Sat", total: "EGP 9,900", best: false },
    { img: "/catalog-approved/p008.webp", alt: "Guest Towel 100% Cotton", supplier: ar ? "العرض ج" : "Offer C", unit: "EGP 104", del: ar ? "الأحد" : "Sun", total: "EGP 10,400", best: false },
  ];
  return (
    <div className={styles.offers}>
      <p className={styles.requestLine}>{ar ? "الطلب: 100 منشفة حمام فندقية" : "Request: 100 hotel bath towels"}</p>
      <div className={styles.offerRow}>
        {offers.map((o) => (
          <div key={o.supplier} className={`${styles.offerCard} ${o.best ? styles.offerBest : ""}`}>
            {o.best ? <span className={styles.bestTag}>{ar ? "أفضل إجمالي" : "Best total"}</span> : null}
            <img src={o.img} alt={o.alt} loading="lazy" />
            <b>{o.supplier}</b>
            <div className={styles.offerMeta}><span>{ar ? "سعر القطعة" : "Unit price"}</span><span>{o.unit}</span></div>
            <div className={styles.offerMeta}><span>{ar ? "التسليم" : "Delivery"}</span><span>{o.del}</span></div>
            <div className={`${styles.offerMeta} ${styles.offerTotal}`}><span>{ar ? "الإجمالي" : "Total"}</span><span>{o.total}</span></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Slide 2: HOVIN phone approval */
function PhoneVisual(ar: boolean) {
  return (
    <div className={styles.phoneWrap}>
      <div className={styles.phone}>
        <div className={styles.phoneNotch} />
        <div className={styles.phoneScreen}>
          <div className={styles.phoneHead}><span className={styles.phoneLogo}>V</span><span>HOVIN</span></div>
          <p className={styles.phoneKicker}>{ar ? "بانتظار اعتمادك" : "Waiting for your approval"}</p>
          <b className={styles.phonePo}>PO-2481</b>
          <p className={styles.phoneSub} dir="ltr">Hurghada Resort · Nile Linen Co.</p>
          <p className={styles.phoneValue}>EGP 84,320</p>
          <p className={styles.phoneLines}>{ar ? "صنفان · التسليم الخميس" : "2 lines · delivery Thursday"}</p>
          <button type="button" className={styles.phoneApprove} tabIndex={-1}>{ar ? "اعتماد الطلب" : "Approve order"}</button>
          <button type="button" className={styles.phoneBack} tabIndex={-1}>{ar ? "إرجاع" : "Send back"}</button>
        </div>
      </div>
    </div>
  );
}

/* Slide 3: ETA e-invoice and export to payables */
function InvoiceVisual(ar: boolean) {
  return (
    <div className={styles.invoiceWrap}>
      <div className={styles.invoice}>
        <div className={styles.invoiceHead}>
          <b>{ar ? "فاتورة إلكترونية" : "E-invoice"}</b>
          <span className={styles.etaPill}>ETA</span>
        </div>
        <p className={styles.invoiceMeta}>INV-2481 · Nile Linen Co. → Hurghada Resort</p>
        <div className={styles.invoiceRow}><span>{ar ? "منشفة حمام 70×140 (200)" : "Bath towel 70x140 (200)"}</span><span>EGP 33,600</span></div>
        <div className={styles.invoiceRow}><span>{ar ? "طقم ملاية 300TC (120)" : "Bed linen set 300TC (120)"}</span><span>EGP 40,365</span></div>
        <div className={styles.invoiceRow}><span>{ar ? "مطابقة مع الطلب والاستلام" : "Matched to order and receipt"}</span><span className={styles.okMark}>{ar ? "✓ متطابقة" : "✓ Matched"}</span></div>
        <div className={styles.invoiceRow}><span>{ar ? "الإجمالي قبل الضريبة" : "Subtotal"}</span><span>EGP 73,965</span></div>
        <div className={styles.invoiceRow}><span>{ar ? "ضريبة القيمة المضافة 14%" : "VAT 14%"}</span><span>EGP 10,355</span></div>
        <div className={`${styles.invoiceRow} ${styles.invoiceTotal}`}><span>{ar ? "الإجمالي شامل الضريبة" : "Total incl. VAT"}</span><span>EGP 84,320</span></div>
      </div>
      <div className={styles.exportStep}>
        <span>{ar ? "تصدير إلى الحسابات المستحقة" : "Export to accounts payable"}</span>
        <DevBadge ar={ar} />
      </div>
    </div>
  );
}

/* Slide 4: financing options */
function FinancingVisual(ar: boolean) {
  const opts = ar
    ? ["سداد 30-60 يومًا عبر شريك تمويل", "شركة خصم الفواتير", "ممول للمشتريات الموسمية"]
    : ["Pay in 30-60 days via a financing partner", "Invoice factoring company", "Funder for seasonal purchasing"];
  return (
    <div className={styles.cardsCol}>
      {opts.map((o) => (
        <div key={o} className={styles.optionCard}><span>{o}</span><DevBadge ar={ar} /></div>
      ))}
      <div className={styles.optionCard}><span>{ar ? "وكيل التدفق النقدي يراقب الالتزامات القادمة" : "Cash-flow agent watches upcoming obligations"}</span><DevBadge ar={ar} /></div>
    </div>
  );
}

/* Slide 5: autopilot + inventory */
function AutopilotVisual(ar: boolean) {
  const rows = ar
    ? [["زيت زيتون 5 لتر", "المخزون 6 · الحد 12", "مسودة طلب 12"] as const, ["مناديل ورقية", "المخزون 20 · الحد 30", "مسودة طلب 40"] as const, ["منظف غسيل 20 لتر", "المخزون 2 · الحد 8", "مسودة طلب 8"] as const]
    : [["Olive oil 5L", "Stock 6 · Par 12", "Draft order 12"] as const, ["Paper napkins", "Stock 20 · Par 30", "Draft order 40"] as const, ["Laundry chemical 20L", "Stock 2 · Par 8", "Draft order 8"] as const];
  return (
    <div className={styles.cardsCol}>
      {rows.map(([item, lvl, draft]) => (
        <div key={item} className={styles.optionCard}>
          <span><b>{item}</b><small className={styles.smallNote}>{lvl}</small></span>
          <span className={styles.draftPill}>{draft}</span>
        </div>
      ))}
      <p className={styles.tinyNote}>{ar ? "كل مسودة تنتظر اعتمادك" : "Every draft waits for your approval"}</p>
    </div>
  );
}

/* Slide 6: cost reduction + wastage */
function CostVisual(ar: boolean) {
  return (
    <div className={styles.statGrid}>
      <div className={styles.statCard}>
        <small>{ar ? "تكلفة التوريد هذا الربع" : "Purchasing cost this quarter"}</small>
        <b>{ar ? "أقل بنسبة 8%" : "8% lower"}</b>
        <span className={styles.smallNote}>{ar ? "مقارنة بعروض الموردين السابقة" : "Compared with previous supplier offers"}</span>
      </div>
      <div className={styles.statCard}>
        <small>{ar ? "هدر مُعلَّم" : "Wastage flagged"}</small>
        <b>{ar ? "3 أصناف" : "3 items"}</b>
        <span className={styles.smallNote}>{ar ? "فروق استلام وفاقد مخازن" : "Receiving differences and store losses"}</span>
      </div>
    </div>
  );
}

/* Slide 7: system integration */
function IntegrationsVisual(ar: boolean) {
  const items = ar
    ? ["أنظمة ERP (SAP, Odoo)", "أنظمة الحسابات", "واجهة API مفتوحة"]
    : ["ERP systems (SAP, Odoo)", "Accounting systems", "Open API"];
  return (
    <div className={styles.cardsCol}>
      {items.map((o) => (
        <div key={o} className={styles.optionCard}><span>{o}</span><DevBadge ar={ar} /></div>
      ))}
    </div>
  );
}

const SLIDES: readonly Slide[] = [
  {
    id: "compare",
    sample: true,
    titleEn: "Compare offers, pick the best",
    titleAr: "قارن العروض واختر الأفضل",
    captionEn: "Suppliers answer the same request, and you see every offer side by side and choose.",
    captionAr: "الموردون يردون على الطلب نفسه، وترى كل العروض جنبًا إلى جنب وتختار.",
    visual: OffersVisual,
  },
  {
    id: "hovin",
    titleEn: "Approve from your phone",
    titleAr: "اعتمد من موبايلك",
    captionEn: "The same approval you saw on the web arrives on your phone as one tap.",
    captionAr: "نفس الاعتماد الذي رأيته على الويب يصل إلى هاتفك بلمسة واحدة.",
    visual: PhoneVisual,
  },
  {
    id: "eta",
    sample: true,
    titleEn: "ETA invoice to payables",
    titleAr: "فاتورة ETA إلى الحسابات",
    captionEn: "Order, receipt and ETA invoice match on one record, ready for your accounts payable.",
    captionAr: "الطلب والاستلام وفاتورة ETA متطابقة في سجل واحد، جاهزة لحساباتك المستحقة.",
    visual: InvoiceVisual,
  },
  {
    id: "financing",
    titleEn: "Financing, when you need it",
    titleAr: "تمويل عندما تحتاجه",
    captionEn: "Payment options through financing partners are in development.",
    captionAr: "خيارات الدفع عبر شركاء التمويل قيد التطوير.",
    dev: true,
    visual: FinancingVisual,
  },
  {
    id: "autopilot",
    sample: true,
    titleEn: "Autopilot keeps stock full",
    titleAr: "الطيار الآلي يحافظ على المخزون",
    captionEn: "When stock drops below par, a draft order is prepared for your approval.",
    captionAr: "عندما ينخفض المخزون عن الحد، تُجهَّز مسودة طلب لاعتمادك.",
    dev: true,
    visual: AutopilotVisual,
  },
  {
    id: "cost",
    sample: true,
    titleEn: "Less cost, less waste",
    titleAr: "تكلفة وهدر أقل",
    captionEn: "See where money and stock leak, per property.",
    captionAr: "شاهد أين يتسرب المال والمخزون، لكل عقار.",
    dev: true,
    visual: CostVisual,
  },
  {
    id: "integration",
    titleEn: "Connects to your systems",
    titleAr: "يتكامل مع أنظمتك",
    captionEn: "Connectors to ERP and accounting systems are in development, with an open API.",
    captionAr: "الموصلات مع أنظمة ERP والحسابات قيد التطوير، مع واجهة API مفتوحة.",
    dev: true,
    visual: IntegrationsVisual,
  },
];
export function HomeSlideCarousel() {
  const { isArabic: ar } = useLanguage();
  const trackRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.("change", onChange);
    const el = trackRef.current;
    let raf = 0;
    const measure = () => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      setProgress(total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0);
    };
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      mq.removeEventListener?.("change", onChange);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const N = SLIDES.length;
  const seg = 1 / N;

  return (
    <section className={styles.section} aria-labelledby="home-slides-title">
      <div className={styles.shell}>
        <div className={styles.head}>
          <p className={styles.kicker}>{ar ? "المنصة في سبع شرائح" : "THE PLATFORM IN SEVEN SLIDES"}</p>
          <h2 id="home-slides-title">{ar ? "ماذا تفعل المنصة." : "What the platform does."}</h2>
        </div>
      </div>
      <div ref={trackRef} className={styles.track} style={reduced ? undefined : { height: `${(N + 1) * 100}vh` }}>
        <div className={styles.sticky}>
          <div className={styles.stack}>
            {SLIDES.map((s, i) => {
              const local = reduced ? 1 : Math.min(1, Math.max(0, (progress - i * seg) / seg));
              const ty = i === 0 ? 0 : (1 - local) * 100;
              return (
                <article
                  key={s.id}
                  className={styles.slide}
                  style={{ transform: reduced ? "none" : `translateY(${ty}%)`, zIndex: i + 1 }}
                  aria-hidden={!reduced && i > 0 && local <= 0 ? true : undefined}
                >
                  <div className={styles.slideInner}>
                    <div className={styles.slideText}>
                      <p className={styles.slideIndex}>{i + 1} / {N}</p>
                      <h3 className={styles.slideTitle}>{ar ? s.titleAr : s.titleEn}</h3>
                      {s.dev ? <DevBadge ar={ar} /> : null}
                      <p className={styles.caption}>{ar ? s.captionAr : s.captionEn}</p>
                    </div>
                    <div className={styles.frame}>
                      <div className={styles.bar}>
                        <i /><i /><i />
                        <span>hotelsvendors.com / {s.id}</span>
                      </div>
                      {s.sample ? <span className={styles.sampleTag}>{ar ? "بيانات توضيحية · ليست شاشة مباشرة" : "Sample data · not a live screen"}</span> : null}
                      <div className={styles.body}>
                        <div className={styles.visual}>{s.visual(ar)}</div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
