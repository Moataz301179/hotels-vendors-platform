"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-hero-portfolio.module.css";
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

export function HomeHeroPortfolio() {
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
    <section className={styles.hero} aria-labelledby="home-hero-title" data-hero-portfolio>
      <a href="#exec-decision-title" className={styles.skipLink} onClick={skipToDecision}>
        {T("Skip to decision view", "انتقل إلى عرض القرار")}
      </a>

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

                <button
                  type="button"
                  className={styles.detailsToggle}
                  aria-expanded={detailsOpen}
                  aria-controls="exec-details"
                  onClick={() => setDetailsOpen((open) => !open)}
                >
                  {detailsOpen ? T("Hide details", "إخفاء التفاصيل") : T("Show details", "عرض التفاصيل")}
                </button>

                <div id="exec-details" className={styles.detailsWrap} data-open={detailsOpen ? "1" : "0"}>
                <section className={`${styles.panel} ${styles.variancePanel}`} aria-labelledby="exec-variance-title">
                  <div className={styles.panelHead}>
                    <h3 id="exec-variance-title" className={styles.panelTitle}>{T("Variance ledger", "سجل الفروق")}</h3>
                    <span className={styles.panelMeta}>{T("PO · GRN · INV", "PO · GRN · INV")}</span>
                  </div>
                  <div className={styles.ledgerHead} aria-hidden="true">
                    <span>{T("Item", "الصنف")}</span>
                    <span className={styles.ledgerNum}>PO</span>
                    <span className={styles.ledgerNum}>GRN</span>
                    <span className={styles.ledgerNum}>INV</span>
                    <span className={styles.ledgerNum}>Δ</span>
                    <span className={styles.ledgerNum}>{T("Held", "معلق")}</span>
                  </div>
                  {rows.map((row) => {
                    const delta = row.grn - row.qty;
                    const cells = (
                      <>
                        <span className={styles.ledgerItem}>{ar ? row.ar : row.en}</span>
                        <span className={styles.ledgerNum}><bdi dir="ltr">{row.qty.toLocaleString("en-US")}</bdi></span>
                        <span className={styles.ledgerNum}><bdi dir="ltr">{row.grn.toLocaleString("en-US")}</bdi></span>
                        <span className={styles.ledgerNum}><bdi dir="ltr">{row.inv.toLocaleString("en-US")}</bdi></span>
                        <span className={styles.ledgerNum} data-tone={delta < 0 ? "variance" : undefined}>
                          <bdi dir="ltr">{delta}</bdi>
                          {delta < 0 ? (
                            <span className={styles.srOnly}>{T("short by 2 units", "نقص وحدتين")}</span>
                          ) : null}
                        </span>
                        <span className={styles.ledgerNum}>
                          <bdi dir="ltr">{row.held ? money(row.held) : "0"}</bdi>
                        </span>
                      </>
                    );
                    return row.held > 0 ? (
                      <button
                        key={row.id}
                        ref={exceptionRow}
                        type="button"
                        className={styles.ledgerRow}
                        data-held="1"
                        data-selected={row.id === selected.id ? "1" : undefined}
                        aria-expanded={exceptionOpen}
                        aria-controls="exec-exception"
                        onClick={toggleException}
                      >
                        {cells}
                      </button>
                    ) : (
                      <div
                        key={row.id}
                        className={styles.ledgerRow}
                        data-selected={row.id === selected.id ? "1" : undefined}
                      >
                        {cells}
                      </div>
                    );
                  })}

                  <div className={styles.exceptionSlot}>
                    {exceptionOpen ? (
                      <div id="exec-exception" className={styles.exceptionDrawer} role="region" aria-label={T("Dock exception", "استثناء الرصيف")}>
                        <p>{T("GRN received 133 of 135 · short 2", "استلم GRN 133 من 135 · نقص 2")}</p>
                        <p>{T("Unit EGP 299 · Held EGP 598", "سعر الوحدة EGP 299 · معلق EGP 598")}</p>
                        <p>
                          {T(
                            "Dock exception · short 2 on bed linen; damaged units hold the same amount until GRN, PO and INV agree.",
                            "استثناء الرصيف · نقص 2 في أطقم السرير؛ وتحتفظ الوحدات التالفة بالمبلغ نفسه حتى تتطابق GRN وPO والفاتورة.",
                          )}
                        </p>
                        <button type="button" className={styles.exceptionClose} onClick={closeException}>
                          {T("Close", "إغلاق")}
                        </button>
                      </div>
                    ) : (
                      <p className={styles.exceptionHint}>
                        {T("Select the held line to inspect the dock exception.", "اختر البند المعلق لفحص استثناء الرصيف.")}
                      </p>
                    )}
                  </div>
                </section>

                <section className={`${styles.panel} ${styles.whyPanel}`} aria-labelledby="exec-why-title">
                  <div className={styles.panelHead}>
                    <h3 id="exec-why-title" className={styles.panelTitle}>{T("Why this plan", "لماذا هذه الخطة")}</h3>
                    <span className={styles.panelMeta}>{ar ? selected.ar : selected.en}</span>
                  </div>
                  <p className={styles.whyText}>{ar ? rationale.ar : rationale.en}</p>
                  <div className={styles.tokens}>
                    {(ar ? rationale.tokensAr : rationale.tokensEn).map((token) => (
                      <span key={token} className={styles.token}>{token}</span>
                    ))}
                  </div>
                  <div className={styles.evidence}>
                    <span>{T("Offers compared", "العروض المقارنة")} <b>6</b></span>
                    <span>{T("Inside window", "داخل النافذة")} <b>3</b></span>
                    <span>{T("Selected", "المختار")} <b>1</b></span>
                  </div>
                </section>

                <section className={`${styles.panel} ${styles.vatPanel}`} aria-labelledby="exec-vat-title">
                  <div className={styles.panelHead}>
                    <h3 id="exec-vat-title" className={styles.panelTitle}>{T("VAT and e-invoicing", "الضريبة والفاتورة الإلكترونية")}</h3>
                    <span className={styles.panelMeta}>{T("14% · Egyptian VAT", "14% · ضريبة مصرية")}</span>
                  </div>
                  <dl className={styles.vatGrid}>
                    <dt>{T("Plan net", "صافي الخطة")}</dt>
                    <dd><bdi dir="ltr">{money(planNet)}</bdi></dd>
                    <dt>{T("Held before settlement", "المعلّق قبل التسوية")}</dt>
                    <dd><bdi dir="ltr">{heldTotal ? `− ${money(heldTotal)}` : money(0)}</bdi></dd>
                    <dt>{T("Net after hold", "الصافي بعد التعليق")}</dt>
                    <dd><bdi dir="ltr">{money(netAfterHold)}</bdi></dd>
                    <dt>{T("VAT 14%", "ضريبة 14%")}</dt>
                    <dd><bdi dir="ltr">{money(vat)}</bdi></dd>
                    <dt className={styles.vatTotal}>{T("Total incl. VAT", "الإجمالي شامل الضريبة")}</dt>
                    <dd className={styles.vatTotal}><bdi dir="ltr">{money(total)}</bdi></dd>
                  </dl>
                  <p className={styles.vatNote}>
                    {T("VAT is 14% of the net after hold.", "ضريبة القيمة المضافة 14% من الصافي بعد التعليق.")}
                  </p>
                  <div className={styles.etaRow}>
                    <div className={styles.etaMain}>
                      <span className={styles.etaLabel}>
                        {T("Tax UUID", "معرّف الضريبة")}
                        <span className={styles.sampleTag}>{T("Illustrative sample", "عينة توضيحية")}</span>
                      </span>
                      <bdi dir="ltr" className={styles.etaValue}>ETA-2481-XXXX-0412</bdi>
                    </div>
                    <span className={`${styles.badge} ${styles.badgeNeutral}`}>{T("Sample record", "سجل توضيحي")}</span>
                  </div>
                  {hasHeld ? (
                    <p className={styles.heldLine}>{T("Settlement held · 1 exception.", "التسوية معلقة · استثناء واحد.")}</p>
                  ) : null}
                </section>

                <div className={`${styles.execApproval} ${styles.detailsApproval}`} data-open={detailsOpen ? "1" : "0"}>
                  <div className={styles.approver}>
                    <span>{T("Primary approver · Hotel GM", "المعتمد الأساسي · المدير العام للفندق")}</span>
                    <b>{T("Ready", "جاهز")}</b>
                  </div>
                  <div className={styles.approver}>
                    <span>{T("Deputy approver · ", "المعتمد البديل · ")}{ar ? property.approverAr : property.approverEn}</span>
                    <b className={hasHeld ? styles.heldValue : undefined}>{deputyStatus}</b>
                  </div>
                  <div className={styles.gateBlock}>
                    <span className={`${styles.gate} ${hasHeld ? styles.gateHeld : styles.gateReady}`}>{gate}</span>
                    <small>{T("Agents execute only after both approvals are recorded.", "لا ينفذ الوكلاء إلا بعد تسجيل الاعتمادين.")}</small>
                  </div>
                </div>
                </div>
              </div>

              <p className={styles.srOnly} aria-live="polite">{announce}</p>
            </div>
          </div>

          <div className={styles.cover} ref={cover}>
            <Image src="/atelier-lobby.jpg" alt={T("Lounge seating and chandeliers inside a hotel", "مقاعد وثريات داخل فندق")} fill priority sizes="100vw" className={styles.coverPhoto} />
            <div className={styles.coverScrim} />
            <p className={styles.scrollHint} aria-hidden="true">{T("Scroll to open the plan", "مرر لفتح الخطة")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeSupplierStrip({ listedSuppliers }: { listedSuppliers: ListedSupplierPhoto[] }) {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);

  return (
    <div className={styles.strip} aria-label={T("Listed suppliers", "موردون مدرجون")}>
      <p className={styles.stripLabel}>
        {T(
          "Listed suppliers on the HotelsVendors registry. Photos are the suppliers' own product shots.",
          "موردون مدرجون في سجل HotelsVendors. الصور من منتجات الموردين.",
        )}
      </p>
      <div className={styles.stripGrid}>
        {listedSuppliers.map((sup) => (
          <figure key={sup.name} className={styles.tile}>
            <Image src={sup.image} alt="" width={72} height={54} sizes="72px" className={styles.tilePhoto} />
            <figcaption>{sup.name}</figcaption>
          </figure>
        ))}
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
          <span>{T("Suppliers, carriers and funders work from the purchase record without replacing hotel authority.", "يعمل الموردون وشركات الشحن وجهات التمويل من سجل الشراء دون استبدال صلاحيات الفندق.")}</span>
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
