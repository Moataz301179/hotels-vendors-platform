"use client";

import Link from "next/link";
import { SlideUp, SlideUpLink } from "./slide-up";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { Demo } from "./home-demos";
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
    title: ["Every supplier offer in one place", "كل عروض الموردين في مكان واحد"],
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
    foot: ["Sample data", "بيانات تجريبية"],
  },
  {
    id: "threads",
    tag: ["Hotels", "الفنادق"],
    title: ["Less purchasing in chat threads", "تقليل الشراء عبر رسائل الدردشة"],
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
    foot: ["Sample request", "طلب تجريبي"],
  },
  {
    id: "suppliers",
    tag: ["Suppliers", "الموردون"],
    title: ["Clear requests, answered on your terms", "طلبات واضحة، وتردّ عليها بشروطك"],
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
    foot: ["Sample request", "طلب تجريبي"],
  },
  {
    id: "funders",
    tag: ["Funders", "الممولون"],
    title: ["Funders see the purchase record", "يرى الممولون سجل الشراء"],
    line: [
      "A funding request is linked to the purchase order, so the funder reviews what is being bought. The funder decides, and funding is never guaranteed.",
      "طلب التمويل مرتبط بأمر الشراء، فيراجع الممول ما يتم شراؤه. القرار للممول، والتمويل غير مضمون.",
    ],
    points: [
      ["Only funders contribute to the purchase order fee", "الممولون وحدهم يساهمون في رسوم أمر الشراء"],
    ],
    panelTitle: ["Funding request", "طلب تمويل"],
    badge: ["In review", "قيد المراجعة"],
    rows: [
      { a: "Linked purchase order", b: "PO-1042" },
      { a: "Funder", b: "Reviewing", tone: "wait" },
      { a: "Decision", b: "Pending", tone: "wait" },
    ],
    foot: ["Sample request", "طلب تجريبي"],
  },
  {
    id: "record",
    tag: ["Everyone", "الجميع"],
    title: ["One shared record with a clear trail", "سجل مشترك واحد بمسار واضح"],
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
    foot: ["Sample record", "سجل تجريبي"],
  },
  {
    id: "plan",
    tag: ["In testing", "قيد الاختبار"],
    title: ["A planning tool, in testing", "أداة تخطيط قيد الاختبار"],
    line: [
      "We are testing how a basket could be split across suppliers within budgets and capacity. It runs on sample data only. No savings are promised.",
      "نختبر كيف يمكن تقسيم السلة بين الموردين ضمن الميزانيات والطاقة. تعمل ببيانات تجريبية فقط، ولا نعد بأي توفير.",
    ],
    points: [
      ["Not part of the live app yet", "ليست جزءًا من التطبيق المباشر بعد"],
    ],
    panelTitle: ["Basket plan", "خطة السلة"],
    badge: ["Testing", "اختبار"],
    rows: [
      { a: "Linen", b: "Supplier 1", c: "60%" },
      { a: "Towels", b: "Supplier 2", c: "40%" },
      { a: "Budget check", b: "", c: "Within", tone: "done" },
    ],
    foot: ["Sample data, not live", "بيانات تجريبية وليست مباشرة"],
  },
];


function Visual({ id, i }: { id: string; i: number }) {
  const T = (en: string, ar: string) => (i ? ar : en);
  const [sel, setSel] = useState(0);
  const [pay, setPay] = useState(1);
  const [minq, setMinq] = useState(0);
  const [share, setShare] = useState(60);
  const cap = <p className={styles.cap}>{T("Sample data", "بيانات تجريبية")}</p>;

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
        {cap}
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
        {cap}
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
        {cap}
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
        {cap}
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
        {cap}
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
      <div className={styles.detail}><small>{T("Budget check", "فحص الميزانية")}</small><p>{ok ? T("Within sample budget", "ضمن الميزانية التجريبية") : T("Outside sample budget", "خارج الميزانية التجريبية")}</p></div>
      <p className={styles.cap}>{T("Testing, sample data, not live", "قيد الاختبار، بيانات تجريبية، غير مباشر")}</p>
    </div>
  );
}

export function HomeScrollStory() {
  const { isArabic } = useLanguage();
  const i = isArabic ? 1 : 0;
  const [dark, setDark] = useState(true);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setDark(new URLSearchParams(window.location.search).get("v") !== "light"); }, []);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-card]"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      cards.forEach((c) => c.setAttribute("data-in", "1"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.setAttribute("data-in", "1");
        });
      },
      { threshold: 0.35 },
    );
    cards.forEach((c) => io.observe(c));

    let raf = 0;
    const update = () => {
      raf = 0;
      const wide = window.matchMedia("(min-width: 900px)").matches;
      cards.forEach((card, idx) => {
        const next = cards[idx + 1];
        if (!wide || !next) {
          card.style.setProperty("--p", "0");
          return;
        }
        const top = card.getBoundingClientRect().top;
        const nextTop = next.getBoundingClientRect().top;
        const gap = nextTop - top;
        const h = card.offsetHeight;
        const p = Math.min(1, Math.max(0, 1 - gap / h));
        card.style.setProperty("--p", p.toFixed(3));
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className={`${styles.story}${dark ? " " + styles.dark : ""}`} aria-label={isArabic ? "كيف تعمل المنصة" : "How the platform works"} ref={rootRef}>
      <div className={styles.shell}>
        {SLIDES.map((s, n) => (
          <article key={s.id} className={styles.card} data-card data-in="0" style={{ zIndex: n + 1 }}>
            <div className={styles.copy}>
              <span className={styles.num}>{String(n + 1).padStart(2, "0")} / {String(SLIDES.length).padStart(2, "0")}</span>
              <h2>{s.title[i]}</h2>
            </div>
            <div className={styles.stage}><Demo id={s.id} i={i} dark={dark} /></div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function HomeHovinSection() {
  const { isArabic } = useLanguage();
  return (
    <section className={styles.hovin} aria-labelledby="home-hovin-title">
      <div className={styles.hovinShell}>
        <div>
          <span className={styles.tag}>HOVIN</span>
          <h2 id="home-hovin-title">{isArabic ? "تطبيق HOVIN للجوال" : "HOVIN, the mobile companion"}</h2>
          <p>
            {isArabic
              ? "مخصص لإرسال الطلبات والموافقة والاستلام من الهاتف. لم يُعرض بعد كخدمة مباشرة."
              : "Intended for order placement, sign-off and receiving from a phone. It is not presented as live yet."}
          </p>
          <a className={styles.hovinLink} href="/hovin">{isArabic ? "اعرف المزيد" : "Learn more"}</a>
        </div>
        <div className={styles.phone} aria-hidden="true">
          <div className={styles.phoneBar} />
          <div className={styles.phoneRow}><span>PO-1042</span><em>{isArabic ? "للاستلام" : "To receive"}</em></div>
          <div className={styles.phoneRow}><span>{isArabic ? "ملاءات سرير" : "Bed linen"}</span><em>120</em></div>
          <div className={styles.phoneRow}><span>{isArabic ? "مناشف" : "Bath towels"}</span><em>300</em></div>
          <div className={styles.phoneBtn}>{isArabic ? "تأكيد الاستلام" : "Confirm receipt"}</div>
        </div>
      </div>
    </section>
  );
}

type StripArea = { code: string; shortTitle: string; group: string; image: string; imageAlt: string };

const AREA_KEYS: Record<string, string> = { "01": "areas.restaurantsShort", "02": "areas.housekeepingShort", "03": "areas.guestRoomsShort", "04": "areas.engineeringShort", "05": "areas.furnitureShort", "06": "areas.servicesShort", "07": "areas.safetyShort", "08": "areas.technologyShort", "09": "areas.uniformsShort" };

export function HomeCategoryStrip({ areas }: { areas: readonly StripArea[] }) {
  const { isArabic, t } = useLanguage();
  return (
    <section className={styles.cats} aria-labelledby="home-cats-title">
      <div className={styles.catsBand}>
        <div className={styles.catsShell}>
          <SlideUp className={styles.catsHead}>
            <h2 id="home-cats-title">{isArabic ? "فئات مستلزمات الفنادق" : "Hotel Supplies Categories"}</h2>
            <Link href="/catalog" className={styles.catsAll}>{isArabic ? "تصفح الكتالوج" : "Browse full catalog"}</Link>
          </SlideUp>
        </div>
      </div>
      <div className={styles.catsShell}>
        <p className={styles.catsIntro}>{isArabic ? "تصفح أي منتج، ونجلب لك الأسعار من موردين مختلفين." : "Browse hospitality supply categories spanning food and beverage, housekeeping and linens, maintenance and engineering, safety, property equipment, and staff uniforms."}</p>
        <div className={styles.catsGrid}>
          {areas.map((a) => (
            <SlideUpLink key={a.code} href={`/marketplace?category=${encodeURIComponent(a.group)}`} className={styles.cat}>
              <span className={styles.catImg}>
                <Image src={a.image} alt={a.imageAlt} fill sizes="(max-width: 899px) 50vw, 380px" />
              </span>
              <span className={styles.catName}>{AREA_KEYS[a.code] ? t(AREA_KEYS[a.code]) : a.shortTitle}</span>
            </SlideUpLink>
          ))}
        </div>
      </div>
    </section>
  );
}

