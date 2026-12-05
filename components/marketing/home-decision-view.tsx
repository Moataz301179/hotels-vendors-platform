"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-decision-view.module.css";
import { SlideUp } from "./slide-up";

export type ListedSupplierPhoto = { name: string; image: string };

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const out = (t: number) => 1 - Math.pow(1 - t, 3);
const money = (value: number) => `EGP ${value.toLocaleString("en-US")}`;

type PropertyId = "hurghada" | "sharm" | "cairo";
type LineId = "towels" | "linen" | "shampoo";
type StatusKind = "ready" | "held" | "matched";

type Property = {
  id: PropertyId;
  nameEn: string;
  nameAr: string;
  qty: Record<LineId, number>;
  approverEn: string;
  approverAr: string;
};

const PROPERTIES: readonly Property[] = [
  {
    id: "hurghada",
    nameEn: "Hurghada Resort",
    nameAr: "منتجع الغردقة",
    qty: { towels: 200, linen: 135, shampoo: 2000 },
    approverEn: "Finance Director",
    approverAr: "المدير المالي",
  },
  {
    id: "sharm",
    nameEn: "Sharm Bay Hotel",
    nameAr: "فندق خليج شرم",
    qty: { towels: 120, linen: 80, shampoo: 900 },
    approverEn: "Group CFO",
    approverAr: "المدير المالي للمجموعة",
  },
  {
    id: "cairo",
    nameEn: "Cairo Nile Suites",
    nameAr: "أجنحة النيل بالقاهرة",
    qty: { towels: 90, linen: 60, shampoo: 600 },
    approverEn: "Finance Director",
    approverAr: "المدير المالي",
  },
];

type Line = { id: LineId; en: string; ar: string; unit: number; lead: number; short: number };

const LINES: readonly Line[] = [
  { id: "towels", en: "Bath towels 70×140", ar: "مناشف حمام 70×140", unit: 168, lead: 5, short: 0 },
  { id: "linen", en: "Bed linen 300TC", ar: "طقم ملاية 300TC", unit: 299, lead: 4, short: 2 },
  { id: "shampoo", en: "Shampoo 30 ml", ar: "شامبو 30 مل", unit: 12, lead: 2, short: 0 },
];

const RATIONALE: Record<LineId, { en: string; ar: string; tokensEn: string[]; tokensAr: string[] }> = {
  towels: {
    en: "Lowest valid total among the compared sample offers inside the 5-day window. No receiving exception on this line.",
    ar: "أقل إجمالي صالح بين العروض التوضيحية المقارنة داخل نافذة 5 أيام. لا استثناء استلام في هذا البند.",
    tokensEn: ["Valid plan", "5-day lead", "No exception"],
    tokensAr: ["خطة صالحة", "تسليم 5 أيام", "لا استثناء"],
  },
  linen: {
    en: "Held: receiving is 2 units short of both the order and the invoice. EGP 598 stays held until the dock exception is cleared.",
    ar: "معلّق: الاستلام ناقص وحدتين عن أمر الشراء والفاتورة. يبقى 598 جنيهًا معلّقًا حتى إغلاق استثناء الرصيف.",
    tokensEn: ["2 units short", "EGP 598 held", "Awaiting sign-off"],
    tokensAr: ["ناقص وحدتين", "598 جنيهًا معلقة", "في انتظار الاعتماد"],
  },
  shampoo: {
    en: "Matched across purchase order, receipt and invoice in this sample record. No variance on this line.",
    ar: "مطابق بين أمر الشراء والاستلام والفاتورة في هذا السجل التوضيحي. لا فروق في هذا البند.",
    tokensEn: ["PO = GRN = INV", "No variance", "Sample record"],
    tokensAr: ["الطلب = الاستلام = الفاتورة", "لا فروق", "سجل توضيحي"],
  },
};

const STATUS_COPY: Record<StatusKind, { en: string; ar: string }> = {
  ready: { en: "Ready for approval", ar: "جاهز للاعتماد" },
  held: { en: "Short 2 · Held", ar: "ناقص 2 · معلّق" },
  matched: { en: "Received", ar: "مستلم" },
};

function statusFor(line: Line): StatusKind {
  if (line.short > 0) return "held";
  return line.id === "shampoo" ? "matched" : "ready";
}

export function HomeDecisionView() {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);
  const wrap = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const execLayer = useRef<HTMLDivElement>(null);
  const execCard = useRef<HTMLDivElement>(null);
  const exceptionRow = useRef<HTMLButtonElement>(null);
  const [propId, setPropId] = useState<PropertyId>("hurghada");
  const [lineId, setLineId] = useState<LineId>("linen");
  const [exceptionOpen, setExceptionOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const property = PROPERTIES.find((p) => p.id === propId) ?? PROPERTIES[0];
  const rows = LINES.map((line) => {
    const qty = property.qty[line.id];
    return {
      ...line,
      qty,
      grn: qty - line.short,
      inv: qty,
      held: line.short * line.unit,
      total: qty * line.unit,
      status: statusFor(line),
    };
  });
  const planNet = rows.reduce((sum, row) => sum + row.total, 0);
  const heldTotal = rows.reduce((sum, row) => sum + row.held, 0);
  const netAfterHold = planNet - heldTotal;
  const vat = Math.round(netAfterHold * 0.14);
  const total = netAfterHold + vat;
  const demand = rows.reduce((sum, row) => sum + row.qty, 0);
  const selected = rows.find((row) => row.id === lineId) ?? rows[0];
  const rationale = RATIONALE[selected.id];
  const hasHeld = heldTotal > 0;
  const deputyStatus = hasHeld
    ? T("Held — 1 exception", "معلق — استثناء واحد")
    : T("Ready", "جاهز");
  const gate = hasHeld
    ? T("Exception review", "مراجعة الاستثناء")
    : T("Ready for approval", "جاهز للاعتماد");
  const announce = ar
    ? `${property.nameAr}، ${selected.ar}: ${rationale.ar} الإجمالي ${money(total)}. ${deputyStatus}.`
    : `${property.nameEn}, ${selected.en}: ${rationale.en} Total ${money(total)}. ${deputyStatus}.`;

  const inputs = [
    { en: "Demand", ar: "الطلب", value: `${demand.toLocaleString("en-US")} ${T("units", "وحدة")}` },
    { en: "Low stock", ar: "مخزون منخفض", value: T("4 lines", "4 بنود") },
    { en: "Due this week", ar: "مستحق هذا الأسبوع", value: T("3 deliveries", "3 تسليمات") },
    { en: "Budget", ar: "الميزانية", value: "82%", rule: true },
    { en: "Credit", ar: "الائتمان", value: T("Within limit", "ضمن الحد"), badge: true },
    { en: "Offers", ar: "العروض", value: T("6 per line", "6 لكل بند") },
  ];

  useEffect(() => {
    const wrapEl = wrap.current;
    const coverEl = cover.current;
    const execEl = execLayer.current;
    const cardEl = execCard.current;
    if (!wrapEl || !coverEl || !execEl) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      coverEl.style.transform = "";
      coverEl.style.opacity = "";
      execEl.style.transform = "";
      execEl.style.opacity = "1";
      execEl.removeAttribute("inert");
      execEl.removeAttribute("aria-hidden");
      coverEl.removeAttribute("aria-hidden");
      if (cardEl) cardEl.scrollTop = 0;
      return;
    }

    let raf = 0;
    const syncHeight = () => {
      if (window.innerWidth <= 720) {
        wrapEl.style.height = "";
        return;
      }
      const maxScroll = cardEl ? Math.max(0, cardEl.scrollHeight - cardEl.clientHeight) : 0;
      // reveal phase + card-scroll phase; keep enough room for cover reveal
      const revealPx = Math.max(window.innerHeight * 1.1, 880);
      const scrollPx = maxScroll > 0 ? maxScroll + window.innerHeight * 0.35 : 0;
      wrapEl.style.height = `${Math.ceil(window.innerHeight + revealPx + scrollPx)}px`;
    };

    const apply = () => {
      raf = 0;
      if (window.innerWidth <= 720) {
        wrapEl.style.height = "";
        coverEl.style.transform = "";
        coverEl.style.opacity = "";
        execEl.style.transform = "";
        execEl.style.opacity = "";
        coverEl.removeAttribute("aria-hidden");
        execEl.removeAttribute("inert");
        execEl.removeAttribute("aria-hidden");
        if (cardEl) cardEl.scrollTop = 0;
        return;
      }

      syncHeight();
      const rect = wrapEl.getBoundingClientRect();
      const span = Math.max(1, rect.height - window.innerHeight);
      const p = clamp(-rect.top / span);
      const maxScroll = cardEl ? Math.max(0, cardEl.scrollHeight - cardEl.clientHeight) : 0;
      const cardSpan = span > 0 ? maxScroll / span : 0;
      const revealEnd = clamp(1 - cardSpan - 0.04, 0.35, 0.55);
      const coverF = out(clamp(p / Math.min(revealEnd + 0.08, 0.62)));
      const execF = out(clamp(p / Math.max(revealEnd - 0.08, 0.25)));

      coverEl.style.transform = `translate3d(0, ${(-104 * coverF).toFixed(2)}%, 0)`;
      coverEl.style.opacity = String(1 - clamp(p / Math.min(revealEnd, 0.46)));
      coverEl.style.pointerEvents = p > 0.02 ? "none" : "auto";
      execEl.style.transform = `translate3d(0, ${((1 - execF) * 5).toFixed(2)}%, 0)`;
      execEl.style.opacity = "1";

      if (cardEl) {
        const cardP = maxScroll > 0 ? clamp((p - revealEnd) / Math.max(1 - revealEnd, 0.001)) : 0;
        cardEl.scrollTop = maxScroll * cardP;
      }

      if (p > Math.max(revealEnd - 0.08, 0.28)) {
        coverEl.setAttribute("aria-hidden", "true");
        execEl.removeAttribute("inert");
        execEl.removeAttribute("aria-hidden");
      } else {
        coverEl.removeAttribute("aria-hidden");
        execEl.setAttribute("inert", "");
        execEl.setAttribute("aria-hidden", "true");
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };

    const ro = typeof ResizeObserver !== "undefined" && cardEl ? new ResizeObserver(onScroll) : null;
    if (ro && cardEl) ro.observe(cardEl);
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      ro?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
      wrapEl.style.height = "";
    };
  }, []);

  const skipToDecision = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const wrapEl = wrap.current;
    if (wrapEl && window.innerWidth > 720 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const span = Math.max(1, wrapEl.offsetHeight - window.innerHeight);
      const top = wrapEl.getBoundingClientRect().top + window.scrollY + span * 0.7;
      window.scrollTo({ top, behavior: "auto" });
    }
    window.setTimeout(() => {
      document.getElementById("exec-decision-title")?.focus({ preventScroll: true });
    }, 0);
  };

  const toggleException = () => {
    setLineId("linen");
    setExceptionOpen((open) => !open);
  };

  const closeException = () => {
    setExceptionOpen(false);
    exceptionRow.current?.focus();
  };

  const statusClass = (status: StatusKind) =>
    status === "held" ? styles.badgeHeld : status === "matched" ? styles.badgeMatched : styles.badgeReady;

  return (
    <section className={styles.decision} aria-labelledby="exec-decision-title" data-decision-view>
      <div className={styles.book} ref={wrap}>
        <div className={styles.stage}>
          <div className={styles.execLayer} ref={execLayer} dir={ar ? "rtl" : "ltr"}>
            <div className={styles.exec} ref={execCard}>
              <div className={styles.sampleTop}>
                <span className={styles.sampleTopLabel}>{T("Illustrative sample", "عينة توضيحية")}</span>
                <span className={styles.sampleTopNote}>{T("not a live submission or ETA status.", "ليست إرسالًا حيًا أو حالة ETA.")}</span>
              </div>
              <header className={styles.execTop}>
                <div>
                  <p className={styles.execKicker}>{T("DECISION VIEW", "عرض القرار")}</p>
                  <h2 id="exec-decision-title" className={styles.execTitle} tabIndex={-1}>
                    {T("The plan before spend.", "الخطة قبل الإنفاق.")}
                  </h2>
                  <p className={styles.execSub}>
                    {T(
                      "Demand, stock, calendars, budgets, credit and supplier offers resolve into one valid plan. Agents execute only after approval.",
                      "يتحول الطلب والمخزون والتقويم والميزانية والائتمان وعروض الموردين إلى خطة صالحة واحدة. لا ينفذ الوكلاء إلا بعد الاعتماد.",
                    )}
                  </p>
                </div>
                <span className={styles.execBadge}>{T("Awaiting approval", "في انتظار الاعتماد")}</span>
              </header>

              <div className={styles.execProps} role="group" aria-label={T("Choose a property", "اختر عقارًا")}>
                {PROPERTIES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={styles.execPropBtn}
                    aria-pressed={item.id === propId}
                    onClick={() => setPropId(item.id)}
                  >
                    {ar ? item.nameAr : item.nameEn}
                  </button>
                ))}
              </div>

              <div className={styles.execRibbon}>
                {inputs.map((item) => (
                  <div className={styles.execInput} key={item.en}>
                    <span>{ar ? item.ar : item.en}</span>
                    {item.badge ? (
                      <b className={styles.execInputBadge}><bdi dir="ltr">{item.value}</bdi></b>
                    ) : (
                      <b data-rule={item.rule ? "1" : undefined}><bdi dir="ltr">{item.value}</bdi></b>
                    )}
                  </div>
                ))}
              </div>

              <div className={styles.execBody}>
                <section className={`${styles.panel} ${styles.planPanel}`} aria-labelledby="exec-plan-title">
                  <div className={styles.panelHead}>
                    <h3 id="exec-plan-title" className={styles.panelTitle}>{T("Plan lines", "بنود الخطة")}</h3>
                    <span className={styles.panelMeta}>{ar ? property.nameAr : property.nameEn}</span>
                  </div>
                  <div className={styles.planHead} aria-hidden="true">
                    <span>{T("Item", "الصنف")}</span>
                    <span className={styles.planNum}>{T("Qty", "الكمية")}</span>
                    <span className={`${styles.planNum} ${styles.planUnit}`}>{T("Unit", "الوحدة")}</span>
                    <span className={`${styles.planNum} ${styles.planLead}`}>{T("Lead", "التسليم")}</span>
                    <span className={styles.planNum}>{T("Line total", "إجمالي البند")}</span>
                    <span>{T("Status", "الحالة")}</span>
                  </div>
                  {rows.map((row) => (
                    <button
                      key={row.id}
                      type="button"
                      className={styles.planRow}
                      aria-pressed={row.id === selected.id}
                      aria-label={`${ar ? row.ar : row.en}, ${row.qty} ${T("units", "وحدة")}, ${money(row.total)}, ${ar ? STATUS_COPY[row.status].ar : STATUS_COPY[row.status].en}`}
                      onClick={() => setLineId(row.id)}
                    >
                      <span className={styles.planLine}>{ar ? row.ar : row.en}</span>
                      <span className={styles.planNum}><bdi dir="ltr">{row.qty.toLocaleString("en-US")}</bdi></span>
                      <span className={`${styles.planNum} ${styles.planUnit}`}><bdi dir="ltr">{money(row.unit)}</bdi></span>
                      <span className={`${styles.planNum} ${styles.planLead}`}><bdi dir="ltr">{row.lead}d</bdi></span>
                      <span className={styles.planNum}><bdi dir="ltr">{money(row.total)}</bdi></span>
                      <span className={`${styles.badge} ${statusClass(row.status)}`}>
                        {ar ? STATUS_COPY[row.status].ar : STATUS_COPY[row.status].en}
                      </span>
                    </button>
                  ))}
    </section>
  );
}
