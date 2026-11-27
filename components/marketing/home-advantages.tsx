"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-advantages.module.css";

type Copy = [string, string];
type Status = "Live" | "Planned";
type Slide = {
  id: string;
  audience: Copy;
  status: Status;
  title: Copy;
  line: Copy;
  points: Copy[];
  cta: { label: Copy; href: string };
  rail: [Copy, Copy, Copy];
  demo: (ar: boolean) => ReactNode;
  caption: Copy;
};

const t = (c: Copy, ar: boolean) => (ar ? c[1] : c[0]);
const d = (i: number): CSSProperties => ({ ["--i" as string]: i });

/* ---------- demos: one per slide ---------- */

function TermsDemo({ ar }: { ar: boolean }) {
  const rows: [string, string, boolean][] = ar
    ? [["المورد أ", "30 يومًا", true], ["المورد ب", "مسبق الدفع", false], ["المورد ج", "45 يومًا", false]]
    : [["Supplier A", "30 days", true], ["Supplier B", "Prepaid", false], ["Supplier C", "45 days", false]];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "اختيار المورد عند الطلب" : "Choose a supplier at order time"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        {rows.map(([name, days, on], k) => (
          <div key={name} className={styles.uiRow} data-on={on ? "1" : "0"} style={d(1 + k)}>
            <span>{name}</span><em>{days}</em>
          </div>
        ))}
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(5)}>
        <span className={styles.dot} />{ar ? "شروط الدفع: 30 يومًا من الاستلام" : "Payment terms: 30 days from receiving"}
      </div>
    </div>
  );
}

function SavingsDemo({ ar }: { ar: boolean }) {
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "بند طلب واحد" : "One order line"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <div className={styles.uiTitle}>{ar ? "شراشف سرير، كينغ · 120 قطعة" : "Bed linen, king · 120 pcs"}</div>
        <div className={styles.bars}>
          <div style={d(1)}><span>{ar ? "سعر العقد" : "Contract rate"}</span><div className={styles.track}><b style={{ width: "74%" }} /></div><em>100</em></div>
          <div style={d(2)}><span>{ar ? "آخر سعر مدفوع" : "Last paid price"}</span><div className={styles.track}><b data-alt="1" style={{ width: "80%" }} /></div><em>108</em></div>
        </div>
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(4)}>
        <span className={styles.dot} />{ar ? "السعر أعلى من العقد. أرقام مؤشرية توضيحية." : "Price is above contract. Index numbers, illustrative."}
      </div>
    </div>
  );
}

function TrackingDemo({ ar }: { ar: boolean }) {
  const stops = ar ? ["مستودع المورد", "مركز التوزيع", "الفندق"] : ["Supplier warehouse", "Distribution hub", "Hotel receiving"];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "مسار الصنف" : "Item route"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <div className={styles.uiTitle}>{ar ? "أغطية وسائد · أمر PO-1042" : "Pillow covers · PO-1042"}</div>
        <ol className={styles.route}>
          {stops.map((s, k) => <li key={s} data-on={k < 2 ? "1" : "0"} style={d(1 + k)}><i /><span>{s}</span></li>)}
        </ol>
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(5)}>
        <span className={styles.dot} />{ar ? "التاريخ المتوقع: الخميس" : "Expected: Thursday"}
      </div>
    </div>
  );
}

function MatchDemo({ ar }: { ar: boolean }) {
  const docs: [string, string][] = ar
    ? [["أمر الشراء", "120 قطعة"], ["إشعار الاستلام", "120 قطعة"], ["الفاتورة", "120 قطعة"]]
    : [["Purchase order", "120 pcs"], ["Goods receipt", "120 pcs"], ["Invoice", "120 pcs"]];
  return (
    <div className={styles.stack}>
      <div className={styles.docs}>
        {docs.map(([n, q], k) => (
          <div key={n} className={styles.ui} style={d(k)}><small>{n}</small><strong>{q}</strong><span className={styles.bar} /></div>
        ))}
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} data-ok="1" style={d(4)}>
        <span className={styles.dot} />{ar ? "الوثائق الثلاث متطابقة. توضيحي." : "All three line up. Illustrative."}
      </div>
    </div>
  );
}

function AccountingDemo({ ar }: { ar: boolean }) {
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "تصدير للمحاسبة" : "Export for accounting"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <div className={styles.uiRow} style={d(1)}><span>{ar ? "الطلبات المعتمدة هذا الشهر" : "Approved orders this month"}</span><em>CSV</em></div>
        <div className={styles.uiRow} style={d(2)}><span>{ar ? "رمز التكلفة والمركز" : "Cost code and department"}</span><em>{ar ? "مضمن" : "Included"}</em></div>
      </div>
      <div className={`${styles.ui} ${styles.connect}`} style={d(4)}>
        <span>{ar ? "ربط نظام المحاسبة" : "Connect your accounting system"}</span><em>{ar ? "مخطط" : "Planned"}</em>
      </div>
    </div>
  );
}

function AlertDemo({ ar }: { ar: boolean }) {
  return (
    <div className={styles.stack}>
      <div className={styles.ui} data-alert="1" style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "تنبيه: تأخر التسليم" : "Alert: delivery late"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <div className={styles.uiTitle}>{ar ? "PO-1042 · أغطية وسائد" : "PO-1042 · Pillow covers"}</div>
        <div className={styles.uiRow} style={d(1)}><span>{ar ? "كان متوقعًا" : "Was expected"}</span><em>{ar ? "الخميس" : "Thursday"}</em></div>
        <div className={styles.uiRow} style={d(2)}><span>{ar ? "الآن" : "Now"}</span><em>{ar ? "السبت" : "Saturday"}</em></div>
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(4)}>
        <span className={styles.dot} />{ar ? "المشتري والاستقبال يتلقيان التنبيه" : "Buyer and receiving are told"}
      </div>
    </div>
  );
}

function RecordDemo({ ar }: { ar: boolean }) {
  const steps = ar ? ["الموافقة", "الاستلام", "الإنفاق"] : ["Approval", "Receiving", "Spend"];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>PO-1042</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        {steps.map((s, k) => (
          <div key={s} className={styles.uiRow} data-on="1" style={d(1 + k)}><span>{s}</span><em>✓</em></div>
        ))}
      </div>
    </div>
  );
}

function SupplierDemo({ ar }: { ar: boolean }) {
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "طلب وارد" : "Incoming request"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <div className={styles.uiRow} style={d(1)}><span>{ar ? "شراشف سرير، كينغ" : "Bed linen, king"}</span><em>120</em></div>
        <div className={styles.uiRow} style={d(2)}><span>{ar ? "منطقة التسليم" : "Delivery area"}</span><em>{ar ? "الغردقة" : "Hurghada"}</em></div>
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(4)}>
        <span className={styles.dot} />{ar ? "ردّك: أسعارك وشروطك" : "Your reply: your prices, your terms"}
      </div>
    </div>
  );
}

function FunderDemo({ ar }: { ar: boolean }) {
  const steps: [string, boolean][] = ar
    ? [["أمر الشراء", true], ["طلب التمويل", true], ["قرار الممول", false]]
    : [["Purchase order", true], ["Funding request", true], ["Funder decision", false]];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "سجل واحد للممول" : "One record for the funder"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <ol className={styles.route}>
          {steps.map(([s, on], k) => <li key={s} data-on={on ? "1" : "0"} style={d(1 + k)}><i /><span>{s}</span></li>)}
        </ol>
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(5)}>
        <span className={styles.dot} />{ar ? "القرار للممول. التمويل غير مضمون." : "The funder decides. Funding is never guaranteed."}
      </div>
    </div>
  );
}

function CarrierDemo({ ar }: { ar: boolean }) {
  const rows: [string, string][] = ar
    ? [["تكليف من الفندق", "فعال"], ["قبول الرحلة", "فعال"], ["رمز التسليم", "مخطط"]]
    : [["Assignment from the hotel", "Live"], ["Trip accepted", "Live"], ["Delivery code", "Planned"]];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "رحلة" : "Trip"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        {rows.map(([n, s], k) => (
          <div key={n} className={styles.uiRow} data-on={s === "Live" || s === "فعال" ? "1" : "0"} style={d(1 + k)}><span>{n}</span><em>{s}</em></div>
        ))}
      </div>
    </div>
  );
}

/* ---------- slides, hotel first, ordered by what gets a hotel to start ordering ---------- */

const HOTELS: Copy = ["Hotels", "الفنادق"];
const SLIDES: Slide[] = [
  {
    id: "terms", audience: HOTELS, status: "Planned",
    title: ["See each supplier's credit days before you order", "أيام الائتمان لكل مورد قبل أن تطلب"],
    line: ["Payment terms sit next to the supplier at order time, so the cheaper offer is not the only thing you compare.", "شروط الدفع بجانب المورد وقت الطلب، فلا يقتصر الفرق بين العروض على السعر."],
    points: [["Credit days per supplier", "أيام الائتمان لكل مورد"], ["Terms shown on the order", "الشروط ظاهرة على الطلب"], ["Prepaid offers marked clearly", "العروض المدفوعة مسبقًا واضحة"]],
    cta: { label: ["For hotels", "للفنادق"], href: "/hotels" },
    rail: [["Compare", "قارن"], ["Choose", "اختر"], ["Order", "اطلب"]],
    demo: (ar) => <TermsDemo ar={ar} />, caption: ["Planned. Illustrative demo.", "مخطط. عرض توضيحي."],
  },
  {
    id: "savings", audience: HOTELS, status: "Planned",
    title: ["Check every line against your contract rate", "راجع كل بند مقابل سعر العقد"],
    line: ["One order line shows the agreed rate beside the last price paid, so a price that moved is visible.", "بند الطلب يعرض السعر المتفق عليه بجانب آخر سعر مدفوع، فيظهر أي تحرك في السعر."],
    points: [["Contract rate on the line", "سعر العقد على البند"], ["Last paid price beside it", "آخر سعر مدفوع بجانبه"], ["Differences flagged for review", "الفروق تُعلَّم للمراجعة"]],
    cta: { label: ["For hotels", "للفنادق"], href: "/hotels" },
    rail: [["Rate", "السعر"], ["Compare", "قارن"], ["Review", "راجع"]],
    demo: (ar) => <SavingsDemo ar={ar} />, caption: ["Planned. Index numbers, illustrative.", "مخطط. أرقام مؤشرية توضيحية."],
  },
  {
    id: "tracking", audience: HOTELS, status: "Planned",
    title: ["Know where an order is and when it arrives", "اعرف أين الطلب ومتى يصل"],
    line: ["Each item shows its route and an expected date, so receiving can plan the day.", "يعرض كل صنف مساره وتاريخ وصوله المتوقع، فيخطط الاستقبال ليومه."],
    points: [["Route per item", "مسار لكل صنف"], ["Expected date on the order", "التاريخ المتوقع على الطلب"], ["Receiving sees it first", "الاستقبال يراه أولًا"]],
    cta: { label: ["For hotels", "للفنادق"], href: "/hotels" },
    rail: [["Dispatch", "الإرسال"], ["Route", "المسار"], ["Arrive", "الوصول"]],
    demo: (ar) => <TrackingDemo ar={ar} />, caption: ["Planned. Illustrative demo.", "مخطط. عرض توضيحي."],
  },
  {
    id: "matching", audience: HOTELS, status: "Planned",
    title: ["Order, receipt and invoice, checked together", "الطلب والاستلام والفاتورة تُراجع معًا"],
    line: ["The three documents are compared before payment, so a difference is caught while it is easy to fix.", "تُقارن الوثائق الثلاث قبل الدفع، فيُكتشف أي فرق وهو سهل التصحيح."],
    points: [["Quantities lined up", "الكميات متطابقة"], ["Differences shown per line", "الفروق ظاهرة لكل بند"], ["Receiving is live today", "الاستلام فعال اليوم"]],
    cta: { label: ["For hotels", "للفنادق"], href: "/hotels" },
    rail: [["Order", "الطلب"], ["Receipt", "الاستلام"], ["Invoice", "الفاتورة"]],
    demo: (ar) => <MatchDemo ar={ar} />, caption: ["Planned. Illustrative demo.", "مخطط. عرض توضيحي."],
  },
  {
    id: "accounting", audience: HOTELS, status: "Planned",
    title: ["Approved orders flow to your accounting", "الطلبات المعتمدة تصل إلى محاسبتك"],
    line: ["An export, then a connection to your accounting system, so the finance team stops re-keying.", "تصدير ثم ربط بنظام المحاسبة، فيتوقف فريق المالية عن إعادة الإدخال."],
    points: [["Export of approved orders", "تصدير الطلبات المعتمدة"], ["Cost codes carried over", "رموز التكلفة مرافقة"], ["Connection to follow", "الربط لاحقًا"]],
    cta: { label: ["For hotels", "للفنادق"], href: "/hotels" },
    rail: [["Approve", "اعتمد"], ["Export", "صدّر"], ["Connect", "اربط"]],
    demo: (ar) => <AccountingDemo ar={ar} />, caption: ["Planned. Illustrative demo.", "مخطط. عرض توضيحي."],
  },
  {
    id: "alerts", audience: HOTELS, status: "Planned",
    title: ["Hear about a late delivery before the kitchen does", "اعرف بتأخر التسليم قبل المطبخ"],
    line: ["A late or changed delivery raises an alert for the buyer and for receiving.", "يصدر تنبيه للمشتري وللاستقبال عند تأخر التسليم أو تغيره."],
    points: [["Late delivery alert", "تنبيه تأخر التسليم"], ["Date change alert", "تنبيه تغير التاريخ"], ["Sent to buyer and receiving", "يُرسل للمشتري والاستقبال"]],
    cta: { label: ["For hotels", "للفنادق"], href: "/hotels" },
    rail: [["Watch", "راقب"], ["Alert", "نبّه"], ["Act", "تصرف"]],
    demo: (ar) => <AlertDemo ar={ar} />, caption: ["Planned. Illustrative demo.", "مخطط. عرض توضيحي."],
  },
  {
    id: "record", audience: HOTELS, status: "Live",
    title: ["Approvals, receiving and spend on one record", "الموافقات والاستلام والإنفاق على سجل واحد"],
    line: ["Every purchase order carries its approval, its receiving and the spend it creates.", "يحمل كل أمر شراء موافقته واستلامه والإنفاق الناتج عنه."],
    points: [["Approval trail", "مسار الموافقة"], ["Receiving on the order", "الاستلام على الطلب"], ["Spend by order", "الإنفاق حسب الطلب"]],
    cta: { label: ["For hotels", "للفنادق"], href: "/hotels" },
    rail: [["Approve", "وافق"], ["Receive", "استلم"], ["Spend", "أنفق"]],
    demo: (ar) => <RecordDemo ar={ar} />, caption: ["Live. Illustrative record.", "فعال. سجل توضيحي."],
  },
  {
    id: "suppliers", audience: ["Suppliers", "الموردون"], status: "Live",
    title: ["Requests in one format, answered on your terms", "طلبات بصيغة واحدة، وتردّ بشروطك"],
    line: ["You see items, quantities and delivery area, and reply with your own prices and terms.", "ترى الأصناف والكميات ومنطقة التسليم، وتردّ بأسعارك وشروطك."],
    points: [["Same format on every request", "صيغة واحدة لكل طلب"], ["Your minimums stay yours", "حدك الأدنى يبقى لك"], ["Confirmed orders on the record", "الطلبات المؤكدة على السجل"]],
    cta: { label: ["For suppliers", "للموردين"], href: "/suppliers" },
    rail: [["Receive", "استلم"], ["Reply", "ردّ"], ["Confirm", "أكّد"]],
    demo: (ar) => <SupplierDemo ar={ar} />, caption: ["Live. Illustrative request.", "فعال. طلب توضيحي."],
  },
  {
    id: "funders", audience: ["Funders", "الممولون"], status: "Live",
    title: ["Review the purchase record, then decide", "راجع سجل الشراء ثم قرر"],
    line: ["A funding request is linked to its purchase order. The funder decides, and funding is never guaranteed.", "طلب التمويل مرتبط بأمر الشراء. القرار للممول، والتمويل غير مضمون."],
    points: [["Request linked to the order", "الطلب مرتبط بالأمر"], ["You see what is being bought", "ترى ما يُشترى"], ["The decision is yours", "القرار لك"]],
    cta: { label: ["For funders", "للممولين"], href: "/funders" },
    rail: [["Review", "راجع"], ["Decide", "قرر"], ["Follow", "تابع"]],
    demo: (ar) => <FunderDemo ar={ar} />, caption: ["Live. Illustrative record.", "فعال. سجل توضيحي."],
  },
  {
    id: "carriers", audience: ["Carriers", "شركات النقل"], status: "Live",
    title: ["Accept the hotel's assignment, then deliver", "اقبل تكليف الفندق ثم سلّم"],
    line: ["Assignments come from the hotel, and a trip starts after you accept it. Delivery codes are planned.", "التكليفات تأتي من الفندق، وتبدأ الرحلة بعد قبولك. رموز التسليم مخططة."],
    points: [["Assignment from the hotel", "تكليف من الفندق"], ["Accept before the trip starts", "اقبل قبل بدء الرحلة"], ["Delivery codes: planned", "رموز التسليم: مخططة"]],
    cta: { label: ["For carriers", "لشركات النقل"], href: "/carriers" },
    rail: [["Assigned", "مكلّف"], ["Accept", "اقبل"], ["Deliver", "سلّم"]],
    demo: (ar) => <CarrierDemo ar={ar} />, caption: ["Illustrative trip.", "رحلة توضيحية."],
  },
];

/* ---------- card ---------- */

function Card({ slide, index, ar }: { slide: Slide; index: number; ar: boolean }) {
  const ref = useRef<HTMLElement | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") { setSeen(true); return; }
    const io = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(node);
    return () => io.disconnect();
  }, []);
  return (
    <article ref={ref} data-card="1" className={styles.card} data-pal={index % 4} data-slide={String((index % 4) + 1)} data-in={seen ? "1" : "0"} style={{ ["--n" as string]: index }}>
      <div className={styles.left}>
        <div className={styles.pills}>
          <span className={styles.audience}>{t(slide.audience, ar)}</span>
          <span className={styles.status} data-status={slide.status}>{ar ? (slide.status === "Live" ? "فعال" : "مخطط") : slide.status}</span>
        </div>
        <h3>{t(slide.title, ar)}</h3>
        <p>{t(slide.line, ar)}</p>
        <ul>{slide.points.map((p) => <li key={p[0]}>{t(p, ar)}</li>)}</ul>
        <Link className={styles.btn} href={slide.cta.href}>{t(slide.cta.label, ar)}<span aria-hidden="true">{ar ? "←" : "→"}</span></Link>
      </div>
      <div className={styles.panel}>
        <ol className={styles.rail} aria-hidden="true">
          {slide.rail.map((r, k) => <li key={r[0]} style={d(k)}><i>{k + 1}</i><span>{t(r, ar)}</span></li>)}
        </ol>
        <div className={styles.demo}>{slide.demo(ar)}</div>
        <small className={styles.cap}>{t(slide.caption, ar)}</small>
      </div>
    </article>
  );
}

export function HomeAdvantages() {
  const { isArabic: ar } = useLanguage();
  const wrap = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const root = wrap.current;
    if (!root) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-card]"));
    let raf = 0;
    const update = () => {
      raf = 0;
      const wide = window.matchMedia("(min-width: 861px)").matches;
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        let p = 0;
        if (wide && next) {
          const gap = next.getBoundingClientRect().top - card.getBoundingClientRect().top;
          p = Math.min(1, Math.max(0, 1 - gap / card.offsetHeight));
        }
        card.style.setProperty("--p", p.toFixed(3));
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return (
    <section className={styles.section} aria-labelledby="home-advantages-title">
      <div className={styles.intro}>
        <p className={styles.kicker}>{ar ? "الفنادق أولًا" : "HOTELS FIRST"}</p>
        <h2 id="home-advantages-title">{ar ? "ما يجعل الفندق يبدأ الطلب" : "What gets a hotel ordering"}</h2>
        <p>{ar ? "كل بطاقة لطرف واحد، وموسومة بما هو فعال وما هو مخطط." : "Each card is for one side, and marked Live or Planned."}</p>
      </div>
      <div className={styles.stackWrap} ref={wrap}>
        {SLIDES.map((slide, index) => <Card key={slide.id} slide={slide} index={index} ar={ar} />)}
      </div>
    </section>
  );
}
