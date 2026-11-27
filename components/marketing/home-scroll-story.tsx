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
  if (id === "offers")
    return (
      <div className={styles.v}>
        {[["A", "30", 78], ["B", "0", 54], ["C", "45", 66]].map(([k, d, w], n) => (
          <div key={k as string} className={styles.offer} data-best={n === 0 ? "1" : "0"} style={{ ["--n" as string]: n }}>
            <div className={styles.offerTop}><strong>{T("Offer", "عرض")} {k}</strong><span>{n === 0 ? T("Best fit", "الأنسب") : T("Received", "مستلم")}</span></div>
            <div className={styles.bar}><i style={{ width: `${w}%` }} /></div>
            <div className={styles.chips}><b>{T("Min. order", "الحد الأدنى")}</b><b>{d === "0" ? T("Prepaid", "مدفوع مسبقًا") : `${d} ${T("days", "يومًا")}`}</b></div>
          </div>
        ))}
        <p className={styles.cap}>{T("Sample data", "بيانات تجريبية")}</p>
      </div>
    );
  if (id === "threads")
    return (
      <div className={styles.v}>
        <div className={styles.trail}>
          {[T("Request sent", "أُرسل الطلب"), T("Offers arriving", "وصول العروض"), T("Order confirmed", "تأكيد الطلب"), T("Delivered", "تم التسليم")].map((x, n) => (
            <div key={x} className={styles.node} style={{ ["--n" as string]: n }} data-on={n < 2 ? "1" : "0"}><span /><p>{x}</p></div>
          ))}
        </div>
        <p className={styles.cap}>{T("Sample request", "طلب تجريبي")}</p>
      </div>
    );
  if (id === "suppliers")
    return (
      <div className={styles.v}>
        <div className={styles.sheet} style={{ ["--n" as string]: 0 }}>
          <small>{T("Request", "طلب")}</small>
          <p>{T("Bed linen, king", "ملاءات سرير كينج")}<b>120</b></p>
          <p>{T("Delivery area", "منطقة التسليم")}<b>{T("Hurghada", "الغردقة")}</b></p>
        </div>
        <div className={styles.sheet} data-reply="1" style={{ ["--n" as string]: 1 }}>
          <small>{T("Your reply", "ردك")}</small>
          <div className={styles.bar}><i style={{ width: "62%" }} /></div>
          <div className={styles.chips}><b>{T("Your price", "سعرك")}</b><b>{T("Your terms", "شروطك")}</b></div>
        </div>
        <p className={styles.cap}>{T("Sample request", "طلب تجريبي")}</p>
      </div>
    );
  if (id === "funders")
    return (
      <div className={styles.v}>
        <div className={styles.sheet} style={{ ["--n" as string]: 0 }}>
          <small>PO-1042</small>
          <p>{T("Bed linen, king", "ملاءات سرير كينج")}<b>120</b></p>
          <p>{T("Bath towels", "مناشف")}<b>300</b></p>
        </div>
        <div className={styles.sheet} data-reply="1" style={{ ["--n" as string]: 1 }}>
          <small>{T("Funder review", "مراجعة الممول")}</small>
          <div className={styles.chips}><b data-w="1">{T("Reviewing", "قيد المراجعة")}</b><b>{T("Funder decides", "القرار للممول")}</b></div>
        </div>
        <p className={styles.cap}>{T("Sample request", "طلب تجريبي")}</p>
      </div>
    );
  if (id === "record")
    return (
      <div className={styles.v}>
        <div className={styles.ring}>
          <div className={styles.core}><small>PO-1042</small><b>{T("Confirmed", "مؤكد")}</b></div>
          {[T("Hotel", "الفندق"), T("Supplier", "المورد"), T("Funder", "الممول"), T("Carrier", "الناقل")].map((x, n) => (
            <span key={x} className={styles.party} data-p={n} style={{ ["--n" as string]: n }}>{x}</span>
          ))}
        </div>
        <p className={styles.cap}>{T("Sample record", "سجل تجريبي")}</p>
      </div>
    );
  return (
    <div className={styles.v}>
      {[[T("Linen", "الملاءات"), 60], [T("Towels", "المناشف"), 40], [T("Budget check", "فحص الميزانية"), 85]].map(([k, w], n) => (
        <div key={k as string} className={styles.split} style={{ ["--n" as string]: n }}>
          <p><span>{k}</span><em>{n === 2 ? T("Within", "ضمن") : `${w}%`}</em></p>
          <div className={styles.bar}><i style={{ width: `${w}%` }} /></div>
        </div>
      ))}
      <p className={styles.cap}>{T("Testing, sample data, not live", "قيد الاختبار، بيانات تجريبية، غير مباشر")}</p>
    </div>
  );
}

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
              <span className={styles.num}>{String(n + 1).padStart(2, "0")} / {String(SLIDES.length).padStart(2, "0")}</span>
              <span className={styles.tag}>{s.tag[i]}</span>
              <h2>{s.title[i]}</h2>
              <p>{s.line[i]}</p>
              <ul>
                {s.points.map((p) => (
                  <li key={p[0]}>{p[i]}</li>
                ))}
              </ul>
            </div>
            <div className={styles.stage} aria-hidden="true"><Visual id={s.id} i={i} /></div>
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
