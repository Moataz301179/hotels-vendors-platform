"use client";

import Image from "next/image";
import Link from "next/link";
import { SlideUp, SlideUpLink } from "./slide-up";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-scroll-story.module.css";

type Row = { a: string; b?: string; c?: string; tone?: "done" | "wait" | "plain" };
type Slide = {
  id: string;
  tag: [string, string];
  title: [string, string];
  line: [string, string];
  points: [string, string][];
  panelTitle: [string, string];
  badge: [string, string];
  rows: Row[];
  foot: [string, string];
};

const SLIDES: Slide[] = [
  {
    id: "offers",
    tag: ["Hotels", "الفنادق"],
    title: ["Every supplier offer in one place.", "كل عروض الموردين في مكان واحد"],
    line: [
      "Offers to the same request sit side by side, so the team compares instead of chasing replies.",
      "عروض الطلب نفسه جنبًا إلى جنب، فيقارن الفريق بدل ملاحقة الردود.",
    ],
    points: [
      ["Same items and quantities on every offer", "الأصناف والكميات نفسها في كل عرض"],
      ["Prices, minimum orders and payment terms together", "الأسعار والحد الأدنى وشروط الدفع معًا"],
    ],
    panelTitle: ["Offers received", "العروض المستلمة"],
    badge: ["3 offers", "3 عروض"],
    rows: [
      { a: "Offer A", b: "Min. 100 pcs", c: "30 days" },
      { a: "Offer B", b: "Min. 50 pcs", c: "Prepaid", tone: "wait" },
      { a: "Offer C", b: "Min. 200 pcs", c: "45 days" },
    ],
    foot: ["", ""],
  },
  {
    id: "threads",
    tag: ["Hotels", "الفنادق"],
    title: ["Less purchasing in chat threads.", "تقليل الشراء عبر رسائل الدردشة"],
    line: [
      "Requests, offers and status live on the purchase record, not across messages.",
      "الطلبات والعروض والحالة على سجل الشراء، لا موزعة على الرسائل.",
    ],
    points: [
      ["Status is visible without asking", "الحالة ظاهرة دون الحاجة إلى السؤال"],
      ["Everyone works from the same request", "الجميع يعملون على الطلب نفسه"],
    ],
    panelTitle: ["Request status", "حالة الطلب"],
    badge: ["Open", "مفتوح"],
    rows: [
      { a: "Request sent", b: "Done", tone: "done" },
      { a: "Offers received", b: "3 of 5", tone: "wait" },
      { a: "Order", b: "Not yet" },
    ],
    foot: ["", ""],
  },
  {
    id: "suppliers",
    tag: ["Suppliers", "الموردون"],
    title: ["Clear requests, answered on your terms.", "طلبات واضحة، وتردّ عليها بشروطك"],
    line: [
      "Suppliers see items, quantities and delivery area in one format and reply with their own prices and terms.",
      "يرى الموردون الأصناف والكميات ومنطقة التسليم بصيغة واحدة ويردّون بأسعارهم وشروطهم.",
    ],
    points: [
      ["Your minimum order and payment terms stay yours", "الحد الأدنى للطلب وشروط الدفع تبقى لك"],
      ["Confirmed orders show up on the same record", "الطلبات المؤكدة تظهر على السجل نفسه"],
    ],
    panelTitle: ["Incoming request", "طلب وارد"],
    badge: ["New", "جديد"],
    rows: [
      { a: "Bed linen, king", b: "120 pcs" },
      { a: "Delivery area", b: "Hurghada" },
      { a: "Your reply", b: "Due soon", tone: "wait" },
    ],
    foot: ["", ""],
  },
  {
    id: "funders",
    tag: ["Funders", "الممولون"],
    title: ["Funders see the purchase record.", "يرى الممولون سجل الشراء"],
    line: [
      "A funding request is linked to the purchase order, so the funder reviews what is being bought. The funder decides, and funding is never guaranteed.",
      "طلب التمويل مرتبط بأمر الشراء، فيراجع الممول ما يتم شراؤه. القرار للممول، والتمويل غير مضمون.",
    ],
    points: [],
    panelTitle: ["Funding request", "طلب تمويل"],
    badge: ["In review", "قيد المراجعة"],
    rows: [
      { a: "Linked purchase order", b: "PO-1042" },
      { a: "Funder", b: "Reviewing", tone: "wait" },
      { a: "Decision", b: "Pending", tone: "wait" },
    ],
    foot: ["", ""],
  },
  {
    id: "record",
    tag: ["Everyone", "الجميع"],
    title: ["One shared record with a clear trail.", "سجل مشترك واحد بمسار واضح"],
    line: [
      "Hotel, supplier, funder and carrier see the same purchase order and its status. Delivery is handled separately when needed.",
      "يرى الفندق والمورد والممول وشركة النقل أمر الشراء نفسه وحالته. ويُدار التوصيل منفصلًا عند الحاجة.",
    ],
    points: [
      ["Terms and status in one place", "الشروط والحالة في مكان واحد"],
    ],
    panelTitle: ["PO-1042", "PO-1042"],
    badge: ["Confirmed", "مؤكد"],
    rows: [
      { a: "Hotel", b: "Confirmed", tone: "done" },
      { a: "Supplier", b: "Confirmed", tone: "done" },
      { a: "Delivery", b: "Scheduled", tone: "wait" },
    ],
    foot: ["", ""],
  },
  {
    id: "plan",
    tag: ["Basket planning", "تخطيط السلة"],
    title: ["A basket split across suppliers.", "تقسيم سلة بين الموردين."],
    line: [
      "A basket can be split across suppliers within budgets and capacity.",
      "يمكن تقسيم السلة بين الموردين ضمن الميزانيات والطاقة.",
    ],
    points: [
      ["Each line stays within budget and capacity.", "كل بند يبقى ضمن الميزانية والطاقة."],
    ],
    panelTitle: ["Basket plan", "خطة السلة"],
    badge: ["Certified offline", "معتمد دون اتصال"],
    rows: [
      { a: "Linen", b: "Supplier 1", c: "60%" },
      { a: "Towels", b: "Supplier 2", c: "40%" },
      { a: "Budget check", b: "", c: "Within", tone: "done" },
    ],
    foot: ["", ""],
  },
];


function Visual({ id, i }: { id: string; i: number }) {
  const T = (en: string, ar: string) => (i ? ar : en);
  const [sel, setSel] = useState(0);
  const [pay, setPay] = useState(1);
  const [minq, setMinq] = useState(0);
  const [share, setShare] = useState(60);

  if (id === "offers") {
    const offers = [
      { k: "A", min: "100", terms: T("30 days", "30 يومًا"), lead: "5" },
      { k: "B", min: "50", terms: T("Prepaid", "مدفوع مسبقًا"), lead: "3" },
      { k: "C", min: "200", terms: T("45 days", "45 يومًا"), lead: "7" },
    ];
    const o = offers[sel];
    return (
      <div className={styles.v}>
        {offers.map((x, n) => (
          <button type="button" key={x.k} className={styles.offer} data-sel={sel === n ? "1" : "0"} style={{ ["--n" as string]: n }} onClick={() => setSel(n)} onMouseEnter={() => setSel(n)} aria-pressed={sel === n}>
            <span className={styles.offerTop}><strong>{T("Offer", "عرض")} {x.k}</strong><span>{x.terms}</span></span>
            <span className={styles.bar}><i style={{ width: `${40 + n * 12}%` }} /></span>
          </button>
        ))}
        <div className={styles.detail} key={sel}>
          <small>{T("Terms of", "شروط")} {T("Offer", "عرض")} {o.k}</small>
          <p>{T("Minimum order", "الحد الأدنى للطلب")}<b>{o.min} {T("pcs", "قطعة")}</b></p>
          <p>{T("Payment", "الدفع")}<b>{o.terms}</b></p>
          <p>{T("Lead time", "مدة التجهيز")}<b>{o.lead} {T("days", "أيام")}</b></p>
        </div>
      </div>
    );
  }
  if (id === "threads") {
    const st = [T("Request sent", "أُرسل الطلب"), T("Offers arriving", "وصول العروض"), T("Order confirmed", "تأكيد الطلب"), T("Delivered", "تم التسليم")];
    const note = [T("Suppliers can see the request.", "يستطيع الموردون رؤية الطلب."), T("Offers appear on the same record.", "تظهر العروض على السجل نفسه."), T("The order is confirmed on the record.", "يُؤكد الطلب على السجل."), T("Delivery is marked on the record.", "يُسجل التسليم على السجل.")];
    return (
      <div className={styles.v}>
        <div className={styles.trail} style={{ ["--fill" as string]: sel / 3 }}>
          {st.map((x, n) => (
            <button type="button" key={x} className={styles.node} style={{ ["--n" as string]: n }} data-on={n <= sel ? "1" : "0"} onClick={() => setSel(n)} aria-pressed={n === sel}>
              <span /><p>{x}</p>
            </button>
          ))}
        </div>
        <div className={styles.detail} key={sel}><small>{T("Status", "الحالة")}</small><p>{note[sel]}</p></div>
      </div>
    );
  }
  if (id === "suppliers") {
    const pays = [T("Prepaid", "مدفوع مسبقًا"), T("30 days", "30 يومًا"), T("45 days", "45 يومًا")];
    const mins = ["50", "100", "200"];
    return (
      <div className={styles.v}>
        <div className={styles.sheet} style={{ ["--n" as string]: 0 }}>
          <small>{T("Request", "طلب")}</small>
          <p>{T("Bed linen, king", "ملاءات سرير كينج")}<b>120</b></p>
          <p>{T("Delivery area", "منطقة التسليم")}<b>{T("Hurghada", "الغردقة")}</b></p>
        </div>
        <div className={styles.sheet} style={{ ["--n" as string]: 1 }}>
          <small>{T("Your payment terms", "شروط دفعك")}</small>
          <div className={styles.chips}>{pays.map((x, n) => <button type="button" key={x} data-on={pay === n ? "1" : "0"} onClick={() => setPay(n)}>{x}</button>)}</div>
          <small className={styles.gap}>{T("Your minimum order", "الحد الأدنى لطلبك")}</small>
          <div className={styles.chips}>{mins.map((x, n) => <button type="button" key={x} data-on={minq === n ? "1" : "0"} onClick={() => setMinq(n)}>{x}</button>)}</div>
        </div>
        <div className={styles.detail} data-dark="1"><small>{T("Your reply", "ردك")}</small><p>{pays[pay]}<b>{T("Min.", "حد أدنى")} {mins[minq]}</b></p></div>
      </div>
    );
  }
  if (id === "funders") {
    const steps = [T("Submitted", "مُقدّم"), T("Reviewing", "قيد المراجعة"), T("Decision", "القرار")];
    const txt = [T("The request is linked to PO-1042.", "الطلب مرتبط بـ PO-1042."), T("The funder reviews the linked purchase record.", "يراجع الممول سجل الشراء المرتبط."), T("The funder decides. Funding is never guaranteed.", "القرار للممول. التمويل غير مضمون.")];
    return (
      <div className={styles.v}>
        <div className={styles.sheet} style={{ ["--n" as string]: 0 }}>
          <small>PO-1042</small>
          <p>{T("Bed linen, king", "ملاءات سرير كينج")}<b>120</b></p>
          <p>{T("Bath towels", "مناشف")}<b>300</b></p>
        </div>
        <div className={styles.sheet} style={{ ["--n" as string]: 1 }}>
          <small>{T("Funding request", "طلب التمويل")}</small>
          <div className={styles.chips}>{steps.map((x, n) => <button type="button" key={x} data-on={sel === n ? "1" : "0"} data-w={n === 1 && sel === 1 ? "1" : "0"} onClick={() => setSel(n)}>{x}</button>)}</div>
        </div>
        <div className={styles.detail} key={sel}><p>{txt[sel]}</p></div>
      </div>
    );
  }
  if (id === "record") {
    const parties = [T("Hotel", "الفندق"), T("Supplier", "المورد"), T("Funder", "الممول"), T("Carrier", "الناقل")];
    const views = [T("Sees its lines, offers and status.", "يرى بنوده وعروضه وحالته."), T("Sees the request, its own offer and the order status.", "يرى الطلب وعرضه وحالة الطلب."), T("Sees the linked purchase record and decides.", "يرى سجل الشراء المرتبط ويقرر."), T("Sees delivery details when assigned.", "يرى تفاصيل التسليم عند التكليف.")];
    return (
      <div className={styles.v}>
        <div className={styles.ring}>
          <div className={styles.core}><small>PO-1042</small><b>{parties[sel]}</b><span>{views[sel]}</span></div>
          {parties.map((x, n) => (
            <button type="button" key={x} className={styles.party} data-p={n} data-on={sel === n ? "1" : "0"} style={{ ["--n" as string]: n }} onClick={() => setSel(n)} onMouseEnter={() => setSel(n)}>{x}</button>
          ))}
        </div>
      </div>
    );
  }
  const towel = 100 - share;
  const ok = share >= 30 && share <= 80;
  return (
    <div className={styles.v}>
      <div className={styles.split} style={{ ["--n" as string]: 0 }}>
        <p><span>{T("Linen, Supplier 1", "الملاءات، المورد 1")}</span><em>{share}%</em></p>
        <div className={styles.bar}><i style={{ width: `${share}%`, transform: "none", transition: "width .3s" }} /></div>
        <p className={styles.gap}><span>{T("Towels, Supplier 2", "المناشف، المورد 2")}</span><em>{towel}%</em></p>
        <div className={styles.bar}><i style={{ width: `${towel}%`, transform: "none", transition: "width .3s" }} /></div>
        <input type="range" min={0} max={100} step={5} value={share} onChange={(e) => setShare(Number(e.target.value))} aria-label={T("Linen share", "حصة الملاءات")} className={styles.range} />
      </div>
      <div className={styles.detail}><small>{T("Budget check", "فحص الميزانية")}</small><p>{ok ? T("Within budget", "ضمن الميزانية") : T("Outside budget", "خارج الميزانية")}</p></div>
    </div>
  );
}

export function HomeScrollStory() {
  const { isArabic } = useLanguage();
  const i = isArabic ? 1 : 0;
  const rail = useRef<HTMLDivElement>(null);
  const slideBy = (dir: number) => {
    const el = rail.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth, behavior: reduced ? "auto" : "smooth" });
  };
  return <section className={styles.story} data-section="purchase-carousel">
    <div className={styles.shell}>
      <h2 className={styles.carouselTitle}>{isArabic ? "من المتطلب إلى الاستلام." : "From requirement to receipt."}</h2>
      <div className={styles.carouselControls}>
        <button type="button" className={styles.carouselBtn} onClick={() => slideBy(-1)} aria-label={isArabic ? "الشريحة السابقة" : "Previous slide"}>← {isArabic ? "السابق" : "Previous"}</button>
        <button type="button" className={styles.carouselBtn} onClick={() => slideBy(1)} aria-label={isArabic ? "الشريحة التالية" : "Next slide"}>{isArabic ? "التالي" : "Next"} →</button>
      </div>
      <nav className={styles.slideLinks} aria-label={SLIDES[0].title[i]}>{SLIDES.map(s => <a key={s.id} href={`#purchase-${s.id}`}>{s.panelTitle[i]}</a>)}</nav>
      <div className={styles.carouselRail} ref={rail} tabIndex={0}>
        {SLIDES.map(s => <article className={styles.card} data-in="1" id={`purchase-${s.id}`} key={s.id}>
          <div className={styles.copy}><h2>{s.title[i]}</h2><p>{s.line[i]}</p><ul>{s.points.map(point => <li key={point[0]}>{point[i]}</li>)}</ul></div>
          <div className={styles.stage}><Visual id={s.id} i={i} /></div>
        </article>)}
      </div>
    </div>
  </section>;
}

type StripArea = { code: string; shortTitle: string; group: string; subcategories: readonly string[]; image: string; imageAlt: string };

/* Presentation-only fallback: some operating areas have no commissioned plate.
   Map them to existing, approved category imagery by code so no card is blank.
   Source data and solver figures are never modified. */
const AREA_PLATE_FALLBACK: Record<string, { src: string; alt: string }> = {
  "02": { src: "/hero/source/juice-dispensers.jpeg", alt: "Beverages, mixes and coffee" },
  "03": { src: "/hero/source/kitchen-cold.jpeg", alt: "Kitchen and preparation equipment" },
  "04": { src: "/hero/source/buffet-line.jpeg", alt: "Tableware, cutlery and serveware" },
  "08": { src: "/poolside.jpg", alt: "Pool and outdoor furniture" },
  "09": { src: "/hero/source/linen-store.jpeg", alt: "Bed linen, towels and bathrobes" },
  "10": { src: "/category-supplier-catalogue.png", alt: "Packaging and disposable supplies" },
};


export function HomeCategoryStrip({ areas }: { areas: readonly StripArea[] }) {
  const { isArabic, t } = useLanguage();
  return (
    <section className={styles.cats} aria-labelledby="home-cats-title">
      <div className={styles.catsBand}>
        <div className={styles.catsShell}>
          <SlideUp className={styles.catsHead}>
            <h2 id="home-cats-title">{isArabic ? "فئات مستلزمات الفنادق" : "Hotel supplies categories."}</h2>
            <Link href="/catalog" className={styles.catsAll}>{isArabic ? "تصفح الكتالوج" : "Browse full catalogue"}</Link>
          </SlideUp>
        </div>
      </div>
      <div className={styles.catsShell}>
        <p className={styles.catsIntro}>{isArabic ? "تصفح أي منتج، ونجلب لك الأسعار من موردين مختلفين. تظهر المنتجات بالعلامات والمواصفات الموثّقة مع إخفاء هوية المورد حتى منح أمر الشراء، منعًا للتجاوز خارج المنصة." : "Browse any product. Every supplier offer sits on the same list. Catalogue products show verified brands and specifications with supplier identities masked until PO award, to prevent off-platform bypass."}</p>
        <div className={styles.catsGrid}>
          {areas.map((a, i) => {
            const fallback = AREA_PLATE_FALLBACK[a.code];
            const src = a.image || fallback?.src;
            const alt = a.imageAlt || fallback?.alt;
            return (
              <SlideUpLink key={a.code} href="/catalog" className={styles.cat}>
                {src ? (
                  <span className={styles.catImg}>
                    <Image src={src} alt={alt} fill priority={i < 3} sizes="(max-width: 560px) 167px, (max-width: 899px) 50vw, 380px" />
                  </span>
                ) : null}
                <span className={styles.catName}>{a.shortTitle}</span>
                <span className={styles.catMeta}>{a.subcategories.join(", ")}</span>
              </SlideUpLink>
            );
          })}
        </div>
      </div>
    </section>
  );
}

