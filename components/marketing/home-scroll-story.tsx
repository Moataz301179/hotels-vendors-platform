"use client";

import { useEffect, useRef } from "react";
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
    id: "request",
    tag: ["Hotels", "الفنادق"],
    title: ["Send one purchase request", "أرسل طلب شراء واحدًا"],
    line: [
      "List what the hotel needs once. Suppliers answer the same request.",
      "اذكر احتياجات الفندق مرة واحدة، ويرد الموردون على الطلب نفسه.",
    ],
    points: [
      ["Items, quantities and delivery area", "الأصناف والكميات ومنطقة التسليم"],
      ["Sent to suppliers listed for that category", "يُرسل إلى الموردين المدرجين لهذه الفئة"],
    ],
    panelTitle: ["Purchase request", "طلب شراء"],
    badge: ["Sent", "أُرسل"],
    rows: [
      { a: "Bed linen, king", b: "120 pcs" },
      { a: "Bath towels", b: "300 pcs" },
      { a: "Delivery area", b: "Hurghada" },
    ],
    foot: ["Sample request", "طلب تجريبي"],
  },
  {
    id: "compare",
    tag: ["Suppliers", "الموردون"],
    title: ["Compare offers on one screen", "قارن العروض في شاشة واحدة"],
    line: [
      "Prices, minimum orders and payment terms sit side by side.",
      "الأسعار والحد الأدنى للطلب وشروط الدفع جنبًا إلى جنب.",
    ],
    points: [
      ["Same items, same quantities", "الأصناف والكميات نفسها"],
      ["Pick one supplier or split the order", "اختر موردًا واحدًا أو قسّم الطلب"],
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
    id: "plan",
    tag: ["In testing", "قيد الاختبار"],
    title: ["See how a basket could be split", "شاهد كيف يمكن تقسيم السلة"],
    line: [
      "A planning tool we are testing. It runs on sample data only.",
      "أداة تخطيط نختبرها حاليًا، وتعمل ببيانات تجريبية فقط.",
    ],
    points: [
      ["Checks category budgets and supplier capacity", "تراجع ميزانيات الفئات وطاقة الموردين"],
      ["No savings promised", "لا نعد بأي توفير"],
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
  {
    id: "funding",
    tag: ["Funders", "الممولون"],
    title: ["Ask a funder when you need funding", "اطلب من ممول عند الحاجة إلى تمويل"],
    line: [
      "A funder reviews the request and decides. Funding is never guaranteed.",
      "يراجع الممول الطلب ويقرر. التمويل غير مضمون.",
    ],
    points: [
      ["The request is linked to the purchase record", "الطلب مرتبط بسجل الشراء"],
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
    id: "order",
    tag: ["Purchase order", "أمر الشراء"],
    title: ["Keep one purchase order", "احتفظ بأمر شراء واحد"],
    line: [
      "Hotel, supplier, funder and carrier all see the same record.",
      "الفندق والمورد والممول وشركة النقل يرون السجل نفسه.",
    ],
    points: [
      ["Lines, terms and status in one place", "البنود والشروط والحالة في مكان واحد"],
      ["Delivery is handled separately when needed", "يُدار التوصيل منفصلًا عند الحاجة"],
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
];

export function HomeScrollStory() {
  const { isArabic } = useLanguage();
  const i = isArabic ? 1 : 0;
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
    <section className={styles.story} aria-label={isArabic ? "كيف تعمل المنصة" : "How the platform works"} ref={rootRef}>
      <div className={styles.shell}>
        {SLIDES.map((s, n) => (
          <article key={s.id} className={styles.card} data-card data-in="0" style={{ zIndex: n + 1 }}>
            <div className={styles.copy}>
              <span className={styles.tag}>{s.tag[i]}</span>
              <h2>{s.title[i]}</h2>
              <p>{s.line[i]}</p>
              <ul>
                {s.points.map((p) => (
                  <li key={p[0]}>{p[i]}</li>
                ))}
              </ul>
            </div>
            <div className={styles.stage} aria-hidden="true">
              <div className={styles.ui}>
                <div className={styles.uiHead}>
                  <strong>{s.panelTitle[i]}</strong>
                  <span className={styles.badge}>{s.badge[i]}</span>
                </div>
                <ul className={styles.uiRows}>
                  {s.rows.map((r, k) => (
                    <li key={r.a} style={{ transitionDelay: `${180 + k * 140}ms` }} data-tone={r.tone ?? "plain"}>
                      <span>{r.a}</span>
                      <span>{r.b ?? ""}</span>
                      <em>{r.c ?? ""}</em>
                    </li>
                  ))}
                </ul>
                <div className={styles.uiFoot}>{s.foot[i]}</div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
