"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";

import { useLanguage } from "@/lib/i18n/language-context";
import { useOnceFadeUp } from "./use-once-fade-up";
import styles from "./home-product-tour.module.css";

type Step = {
  id: string;
  number: string;
  labelEn: string;
  labelAr: string;
  headingEn: string;
  headingAr: string;
  bodyEn: string;
  bodyAr: string;
  altEn: string;
  altAr: string;
};

const STEPS: readonly Step[] = [
  {
    id: "request",
    number: "01",
    labelEn: "Request",
    labelAr: "طلب",
    headingEn: "Request",
    headingAr: "طلب",
    bodyEn: "Capture demand, specification and stock context.",
    bodyAr: "سجّل الطلب والمواصفة وسياق المخزون.",
    altEn: "Request for 200 hotel bath towels at Hurghada Resort",
    altAr: "طلب 200 منشفة حمام فندقية في منتجع الغردقة",
  },
  {
    id: "approve",
    number: "02",
    labelEn: "Approve",
    labelAr: "اعتماد",
    headingEn: "Approve",
    headingAr: "اعتماد",
    bodyEn: "Route the plan to the primary or deputy approver before an order is issued.",
    bodyAr: "وجّه الخطة إلى المعتمد الأساسي أو البديل قبل إصدار الأمر.",
    altEn: "Decision view for purchase order PO-2481",
    altAr: "عرض قرار لأمر الشراء PO-2481",
  },
  {
    id: "order",
    number: "03",
    labelEn: "Order",
    labelAr: "طلبية",
    headingEn: "Order",
    headingAr: "طلبية",
    bodyEn: "Issue the PO with agreed quantities, units and prices.",
    bodyAr: "أصدر أمر الشراء بالكميات والوحدات والأسعار المتفق عليها.",
    altEn: "Orders across all properties this week",
    altAr: "الطلبات عبر كل العقارات هذا الأسبوع",
  },
  {
    id: "receive",
    number: "04",
    labelEn: "Receive",
    labelAr: "استلام",
    headingEn: "Receive",
    headingAr: "استلام",
    bodyEn: "Record dock quantity and exceptions against the PO.",
    bodyAr: "سجّل كمية الرصيف والاستثناءات مقابل أمر الشراء.",
    altEn: "Goods received note GRN-0412",
    altAr: "إشعار استلام البضاعة GRN-0412",
  },
  {
    id: "reconcile",
    number: "05",
    labelEn: "Reconcile",
    labelAr: "تسوية",
    headingEn: "Reconcile",
    headingAr: "تسوية",
    bodyEn: "Match PO, GRN and invoice; hold variances; reconcile the ETA Tax UUID before settlement.",
    bodyAr: "طابق أمر الشراء وGRN والفاتورة؛ وعلّق الفروق؛ وطابق Tax UUID الخاص بـ ETA قبل التسوية.",
    altEn: "Audit trail linking PO-2481, GRN-0412 and INV-2481",
    altAr: "سجل تدقيق يربط PO-2481 وGRN-0412 وINV-2481",
  },
];

type TFn = (en: string, arText: string) => string;

function RequestMock({ T }: { T: TFn }) {
  return (
    <div className={styles.mock}>
      <div className={styles.mockCard}>
        <p className={styles.mockKicker}>{T("HURGHADA RESORT · HOUSEKEEPING", "منتجع الغردقة · التدبير المنزلي")}</p>
        <div className={styles.mockRequest}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/catalog-approved/p003.webp" alt="" width={44} height={44} loading="lazy" />
          <span>{T("200 hotel bath towels · 70×140", "200 منشفة حمام فندقية · 70×140")}</span>
          <em>{T("6 offers", "6 عروض")}</em>
        </div>
        <p className={styles.mockNote}>{T("Active spec · 6 on hand · PO-2481 draft", "مواصفة نشطة · 6 متاح · مسودة PO-2481")}</p>
      </div>
    </div>
  );
}

function ApproveMock({ T }: { T: TFn }) {
  return (
    <div className={styles.mock}>
      <div className={styles.dashboard}>
        <div className={styles.decisionCard}>
          <div className={styles.decisionHead}>
            <p className={styles.mockKicker}>{T("DECISION VIEW", "عرض القرار")}</p>
            <bdi dir="ltr" className={styles.decisionPo}>PO-2481</bdi>
            <span className={`${styles.badge} ${styles.badgeOutline}`}>{T("Awaiting approval", "في انتظار الاعتماد")}</span>
          </div>
          <div className={styles.decisionGrid}>
            <div className={styles.decisionNumbers}>
              <small>{T("Plan", "الخطة")}</small>
              <p>{T("Net", "الصافي")} <b><bdi dir="ltr">EGP 97,367</bdi></b></p>
              <p>{T("VAT 14%", "ضريبة 14%")} <b><bdi dir="ltr">EGP 13,631</bdi></b></p>
              <p>{T("Total", "الإجمالي")} <b><bdi dir="ltr">EGP 110,998</bdi></b></p>
            </div>
            <div className={styles.decisionApprovers}>
              <p>{T("Primary: Hotel GM", "المعتمد الأساسي: المدير العام للفندق")} · <b>{T("Ready", "جاهز")}</b></p>
              <p>
                {T("Deputy: Finance Director", "المعتمد البديل: المدير المالي")} ·{" "}
                <b className={styles.heldText}>{T("Held — 1 exception", "معلق — استثناء واحد")}</b>
              </p>
            </div>
          </div>
          <div className={styles.decisionFoot}>
            <span>{T("Held EGP 598 · 1 line short", "معلق EGP 598 · بند واحد ناقص")}</span>
            <button type="button" className={styles.openVariance}>{T("Open variance", "فتح الفرق")}</button>
          </div>
        </div>
        <div className={styles.decisionRows}>
          <div><span>{T("Sharm Bay Hotel · Net EGP 54,282", "فندق خليج شرم · الصافي EGP 54,282")}</span><em>{T("Queued", "في الانتظار")}</em></div>
          <div><span>{T("Cairo Nile Suites · Net EGP 39,662", "أجنحة النيل بالقاهرة · الصافي EGP 39,662")}</span><em>{T("Draft", "مسودة")}</em></div>
        </div>
        <div className={styles.mockActions}>
          <span className={styles.mockApprove}>{T("Approve", "اعتماد")}</span>
          <span className={styles.mockReject}>{T("Send back", "إرجاع")}</span>
        </div>
        <p className={styles.mockNote}>{T("No order is issued until approval is recorded.", "لا يصدر أي أمر حتى يُسجّل الاعتماد.")}</p>
      </div>
    </div>
  );
}

function OrderMock({ T }: { T: TFn }) {
  const rows = [
    { hotel: T("Hurghada Resort", "منتجع الغردقة"), po: "PO-2481", value: "EGP 110,998", status: T("Confirmed · Awarded supplier", "مؤكد · المورد المُرسى"), state: "confirmed" },
    { hotel: T("Sharm Bay Hotel", "فندق خليج شرم"), po: "", value: "EGP 61,881", status: T("Queued", "في الانتظار"), state: "queued" },
    { hotel: T("Cairo Nile Suites", "أجنحة النيل بالقاهرة"), po: "", value: "EGP 45,215", status: T("Draft", "مسودة"), state: "draft" },
  ];
  return (
    <div className={styles.mock}>
      <div className={styles.mockCard}>
        <p className={styles.mockKicker}>{T("ALL PROPERTIES · THIS WEEK", "كل العقارات · هذا الأسبوع")}</p>
        <div className={styles.mockRows}>
          {rows.map((r) => (
            <div key={r.hotel}>
              <span>
                <b>{r.hotel}</b> {r.po ? <i dir="ltr">{r.po}</i> : null}
              </span>
              <b dir="ltr">Total {r.value}</b>
              <em data-state={r.state}>{r.status}</em>
            </div>
          ))}
        </div>
        <p className={styles.mockNote}>
          {T(
            "PO-2481 · 200 towels, 135 bed linen sets and 2,000 shampoo units at agreed unit prices.",
            "PO-2481 · 200 منشفة و135 طقم ملاية و2,000 عبوة شامبو بالأسعار المتفق عليها.",
          )}
        </p>
      </div>
    </div>
  );
}

function ReceiveMock({ T }: { T: TFn }) {
  const rows = [
    { item: T("Bath towels", "مناشف حمام"), qty: "200/200", status: T("OK", "تم"), state: "ok" },
    { item: T("Bed linen sets", "أطقم ملاية"), qty: "133/135", status: T("Short 2", "ناقص 2"), state: "held" },
    { item: T("Shampoo 30 ml", "شامبو 30 مل"), qty: "2,000/2,000", status: T("OK", "تم"), state: "ok" },
  ];
  return (
    <div className={styles.mock}>
      <div className={styles.mockCard}>
        <p className={styles.mockKicker} dir="ltr">GRN-0412 · PO-2481</p>
        <div className={styles.mockRows}>
          {rows.map((r) => (
            <div key={r.item}>
              <span>{r.item}</span>
              <b dir="ltr">{r.qty}</b>
              <em data-state={r.state}>{r.status}</em>
            </div>
          ))}
        </div>
        <p className={styles.mockNote}>
          {T("Short 2 on bed linen · flagged before invoice release", "نقص 2 في أطقم السرير · أُبلغ قبل إصدار الفاتورة")}
        </p>
        <p className={styles.mockEvidence}>{T("Barcode scan · photo evidence", "مسح الباركود · إثبات بالصورة")}</p>
      </div>
    </div>
  );
}

function ReconcileMock({ T }: { T: TFn }) {
  const rows = [
    { a: "PO-2481", b: "GRN-0412", s: T("Quantities checked", "تم فحص الكميات"), state: "ok" },
    { a: "INV-2481", b: "PO-2481", s: T("VAT 14%", "ضريبة 14%"), state: "ok" },
    { a: T("Bed linen · Short 2", "أطقم ملاية · ناقص 2"), b: T("EGP 598 · Held for review", "EGP 598 · معلّق للمراجعة"), s: "", state: "held" },
  ];
  return (
    <div className={styles.mock}>
      <div className={styles.mockCard}>
        <p className={styles.mockKicker}>{T("AUDIT TRAIL", "سجل التدقيق")}</p>
        <div className={styles.mockRows}>
          {rows.map((r, i) => (
            <div key={i}>
              <span>
                <b dir="ltr">{r.a}</b> ↔ <b dir="ltr">{r.b}</b>
              </span>
              {r.s ? <em data-state={r.state}>{r.s}</em> : null}
            </div>
          ))}
        </div>
        <p className={styles.mockNote}>
          {T(
            "One record links PO, GRN and INV; the variance clears before settlement.",
            "سجل واحد يربط PO وGRN والفاتورة؛ ويُغلق الفرق قبل التسوية.",
          )}
        </p>
        <span className={`${styles.badge} ${styles.badgeMatched}`}>{T("Matched", "مطابق")}</span>
      </div>
    </div>
  );
}

const MOCKS: Record<string, (p: { T: TFn }) => React.ReactNode> = {
  request: RequestMock,
  approve: ApproveMock,
  order: OrderMock,
  receive: ReceiveMock,
  reconcile: ReconcileMock,
};

const TOTAL = STEPS.length;
const START = 0.06;
const STEP_SPAN = 0.18;
const FROM = (k: number) => START + k * STEP_SPAN;

function indexFor(p: number) {
  let n = 0;
  for (let k = 0; k < TOTAL - 1; k++) if (p >= FROM(k) + STEP_SPAN / 2) n = k + 1;
  return n;
}

function DeckCard({
  index,
  progress,
  deck,
  active,
  children,
  id,
}: {
  index: number;
  progress: MotionValue<number>;
  deck: boolean;
  active: boolean;
  children: React.ReactNode;
  id: string;
}) {
  const last = index === TOTAL - 1;
  const enterStart = index === 0 ? 0 : FROM(index - 1) + STEP_SPAN * 0.55;
  const enterEnd = index === 0 ? 0.001 : FROM(index);
  const exitStart = FROM(index) + STEP_SPAN * 0.5;
  const exitEnd = last ? 1 : FROM(index) + STEP_SPAN;

  const yInput = last ? [enterStart, enterEnd, 1] : [enterStart, enterEnd, exitStart, exitEnd];
  const yOutput = last ? ["100%", "0%", "0%"] : ["100%", "0%", "0%", "-105%"];
  const rotateInput = last ? [enterStart, enterEnd, 1] : [enterStart, enterEnd, exitStart, exitEnd];
  const rotateOutput = last ? ["-6deg", "0deg", "0deg"] : ["-6deg", "0deg", "0deg", "8deg"];
  const opacityOutput = last ? [0.5, 1, 1] : [0.5, 1, 1, 0.4];

  const y = useTransform(progress, index === 0 ? [0, 0.001, exitStart, exitEnd] : yInput, index === 0 ? ["0%", "0%", "0%", "-105%"] : yOutput);
  const rotateX = useTransform(progress, rotateInput, index === 0 ? ["0deg", "0deg", "0deg", "8deg"] : rotateOutput);
  const opacity = useTransform(progress, yInput, index === 0 ? [1, 1, 1, 0.4] : opacityOutput);

  return (
    <motion.article
      id={`tour-step-${id}`}
      className={deck ? styles.cardDeck : styles.cardList}
      style={deck ? { y, rotateX, opacity, zIndex: TOTAL - index } : undefined}
      aria-hidden={deck && !active ? true : undefined}
    >
      {children}
    </motion.article>
  );
}

export function HomeProductTour() {
  const { isArabic: ar } = useLanguage();
  const reduce = useReducedMotion();
  const [compact, setCompact] = useState(false);
  const deck = reduce === false && !compact;
  const [active, setActive] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const revealRef = useOnceFadeUp<HTMLElement>();
  const T = (en: string, arText: string) => (ar ? arText : en);
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });

  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const update = () => setCompact(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (deck) setActive(indexFor(p));
  });

  function goTo(i: number) {
    const el = trackRef.current;
    if (!el) return;
    const next = Math.max(0, Math.min(TOTAL - 1, i));
    const target = next === 0 ? 0 : FROM(next - 1) + STEP_SPAN * 0.65;
    const top = el.getBoundingClientRect().top + window.scrollY + target * (el.offsetHeight - window.innerHeight);
    window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  }

  function onLabel(event: MouseEvent<HTMLAnchorElement>, i: number) {
    if (!deck) return;
    event.preventDefault();
    setActive(i);
    goTo(i);
  }

  function onTabKey(event: KeyboardEvent<HTMLAnchorElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % TOTAL;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + TOTAL) % TOTAL;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = TOTAL - 1;
    else return;

    event.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
    goTo(next);
  }

  return (
    <section ref={revealRef} className={styles.section} aria-labelledby="home-tour-title">
      <div className={styles.band}>
        <div className={styles.shell}>
          <div className={styles.head}>
            <p className={styles.kicker}>{T("THE PURCHASE RECORD, END TO END", "سجل الشراء من أوله إلى آخره")}</p>
            <h2 id="home-tour-title">{T("Five steps, one purchase record.", "خمس خطوات، سجل شراء واحد.")}</h2>
            <p className={styles.headSub}>{T("Every step writes to the same record; no re-keying between teams.", "كل خطوة تُسجّل على السجل نفسه؛ دون إعادة إدخال بين الفرق.")}</p>
          </div>
        </div>
      </div>

      <div className={styles.ground}>
        <div className={styles.shell}>
          <div ref={trackRef} className={deck ? styles.track : styles.trackList} style={deck ? { height: `${TOTAL * 78}svh` } : undefined}>
            <div className={deck ? styles.sticky : styles.flow}>
              <nav className={styles.tabs} aria-label={T("Purchase steps", "خطوات الشراء")}>
                {STEPS.map((s, i) => (
                  <a
                    key={s.id}
                    ref={(node) => { tabRefs.current[i] = node; }}
                    href={`#tour-step-${s.id}`}
                    aria-current={i === active ? "step" : undefined}
                    className={`${styles.tab} ${i === active ? styles.tabOn : ""}`}
                    onClick={(event) => onLabel(event, i)}
                    onKeyDown={(event) => onTabKey(event, i)}
                  >
                    <span className={styles.tabNum}>{s.number}</span>
                    <span>{ar ? s.labelAr : s.labelEn}</span>
                  </a>
                ))}
              </nav>

              <div className={deck ? styles.stack : styles.list}>
                {STEPS.map((s, i) => {
                  const Mock = MOCKS[s.id] ?? RequestMock;
                  return (
                    <DeckCard key={s.id} id={s.id} index={i} progress={scrollYProgress} deck={deck} active={i === active}>
                      <div className={styles.frame}>
                        <div className={styles.bar}>
                          <i />
                          <i />
                          <i />
                          <span>app.hotelsvendors.com / purchase-record</span>
                        </div>
                        <div className={styles.body}>
                          <div className={styles.visual}>
                            <div className={styles.stage} role="img" aria-label={ar ? s.altAr : s.altEn}>
                              <Mock T={T} />
                            </div>
                          </div>
                          <div className={styles.copy}>
                            <p className={styles.stepNum}>{s.number}</p>
                            <h3>{ar ? s.headingAr : s.headingEn}</h3>
                            <p>{ar ? s.bodyAr : s.bodyEn}</p>
                          </div>
                        </div>
                      </div>
                    </DeckCard>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
