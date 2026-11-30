"use client";

import { useEffect, useRef, useState, type MouseEvent, type TouchEvent } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";

import { useLanguage } from "@/lib/i18n/language-context";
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

/** Copy carried over verbatim from the purchase-record steps already in the homepage. */
const STEPS: readonly Step[] = [
  {
    id: "request",
    number: "01",
    labelEn: "Request",
    labelAr: "طلب",
    headingEn: "Request",
    headingAr: "طلب",
    bodyEn: "Describe the hotel's requirement and quantities.",
    bodyAr: "وصف متطلب الفندق والكميات.",
    altEn: "One shared purchase record with its order thread",
    altAr: "سجل شراء واحد مشترك مع محادثة الطلب",
  },
  {
    id: "approve",
    number: "02",
    labelEn: "Approve",
    labelAr: "موافقة",
    headingEn: "Approve",
    headingAr: "موافقة",
    bodyEn: "The accountable authorized reviewer reviews the proposed purchase.",
    bodyAr: "يراجع المراجع المخول المسؤول طلب الشراء المقترح.",
    altEn: "Approval screen for order PO-2481",
    altAr: "شاشة اعتماد الطلب PO-2481",
  },
  {
    id: "order",
    number: "03",
    labelEn: "Order",
    labelAr: "طلبية",
    headingEn: "Order",
    headingAr: "طلبية",
    bodyEn: "Record the authorized purchase against the same purchase record.",
    bodyAr: "تسجيل الشراء المخول مقابل سجل الشراء نفسه.",
    altEn: "Orders across all properties",
    altAr: "الطلبات عبر كل العقارات",
  },
  {
    id: "receive",
    number: "04",
    labelEn: "Receive",
    labelAr: "استلام",
    headingEn: "Receive",
    headingAr: "استلام",
    bodyEn: "Record quantities received and any differences against that record.",
    bodyAr: "تسجيل الكميات المستلمة وأي فروق مقابل السجل نفسه.",
    altEn: "Goods received note GRN-0412",
    altAr: "إذن استلام البضائع GRN-0412",
  },
  {
    id: "reconcile",
    number: "05",
    labelEn: "Reconcile",
    labelAr: "تسوية",
    headingEn: "Reconcile",
    headingAr: "تسوية",
    bodyEn: "Compare purchase, receiving and invoice records and identify differences.",
    bodyAr: "مقارنة سجلات الشراء والاستلام والفاتورة وتحديد الفروق.",
    altEn: "Audit trail for order PO-2481",
    altAr: "سجل التدقيق للطلب PO-2481",
  },
];

type TFn = (en: string, arText: string) => string;

/* Step 1: the hotel request (no shared-record header card) */
function RequestMock({ T }: { T: TFn }) {
  return (
    <div className={styles.mock}>
      <div className={styles.mockCard}>
        <div className={styles.mockRequest}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/catalog-approved/p003.webp" alt="" width={44} height={44} loading="lazy" />
          <span>{T("100 hotel bath towels", "100 منشفة حمام فندقية")}</span>
          <em>{T("3 offers", "3 عروض")}</em>
        </div>
      </div>
    </div>
  );
}

/* Step 2: one-tap approval panel */
function ApproveMock({ T }: { T: TFn }) {
  return (
    <div className={styles.mock}>
      <div className={styles.mockCard}>
        <p className={styles.mockKicker}>{T("AWAITING YOUR APPROVAL", "بانتظار اعتمادك")}</p>
        <p className={styles.mockPo} dir="ltr">PO-2481</p>
        <div className={styles.mockRows}>
          <div><span>{T("Supplier", "المورد")}</span><b dir="ltr">Nile Linen Co.</b></div>
          <div><span>{T("Total", "الإجمالي")}</span><b dir="ltr">EGP 84,320</b></div>
          <div><span>{T("Reviewer", "المراجع")}</span><b>{T("Finance manager", "المدير المالي")}</b></div>
        </div>
        <div className={styles.mockActions}>
          <span className={styles.mockApprove}>{T("Approve", "اعتماد")}</span>
          <span className={styles.mockReject}>{T("Send back", "إرجاع")}</span>
        </div>
      </div>
    </div>
  );
}

/* Step 3: orders across properties */
function OrderMock({ T }: { T: TFn }) {
  const rows = [
    { hotel: "Hurghada Resort", po: "PO-2481", v: "EGP 84,320", s: T("Confirmed", "مؤكد"), tone: "ok" },
    { hotel: "Cairo City Hotel", po: "PO-2480", v: "EGP 31,750", s: T("Sent", "مرسل"), tone: "mid" },
    { hotel: "North Coast Villas", po: "PO-2479", v: "EGP 12,480", s: T("Draft", "مسودة"), tone: "dim" },
  ];
  return (
    <div className={styles.mock}>
      <div className={styles.mockCard}>
        <p className={styles.mockKicker}>{T("ALL PROPERTIES · THIS WEEK", "كل العقارات · هذا الأسبوع")}</p>
        <div className={styles.mockRows}>
          {rows.map((r) => (
            <div key={r.po}>
              <span><b dir="ltr">{r.hotel}</b> <i dir="ltr">{r.po}</i></span>
              <b dir="ltr">{r.v}</b>
              <em data-tone={r.tone}>{r.s}</em>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* Step 4: goods received note */
function ReceiveMock({ T }: { T: TFn }) {
  const rows = [
    { item: T("Bath towels", "مناشف حمام"), qty: "240/240", tone: "ok" },
    { item: T("Pillow covers", "أغطية وسائد"), qty: "118/120", tone: "warn" },
    { item: T("Shampoo 30 ml", "شامبو 30 مل"), qty: "96/96", tone: "ok" },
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
              <em data-tone={r.tone === "warn" ? "warn" : "ok"}>{r.tone === "warn" ? T("Short 2", "ناقص 2") : T("OK", "تم")}</em>
            </div>
          ))}
        </div>
        <p className={styles.mockNote}>{T("2 pcs short · flagged to buyer", "نقص قطعتين · أُبلغ المشتري")}</p>
      </div>
    </div>
  );
}

/* Step 5: reconciliation / audit trail */
function ReconcileMock({ T }: { T: TFn }) {
  const rows = [
    { a: "PO-2481", b: "GRN-0412", s: T("Matched", "مطابق"), tone: "ok" },
    { a: "INV-8830", b: "PO-2481", s: T("Matched", "مطابق"), tone: "ok" },
    { a: T("Pillow covers", "أغطية وسائد"), b: T("2 pcs", "قطعتين"), s: T("Variance EGP 240", "فرق 240 ج.م"), tone: "warn" },
  ];
  return (
    <div className={styles.mock}>
      <div className={styles.mockCard}>
        <p className={styles.mockKicker}>{T("AUDIT TRAIL", "سجل التدقيق")}</p>
        <div className={styles.mockRows}>
          {rows.map((r, i) => (
            <div key={i}>
              <span><b dir="ltr">{r.a}</b> ↔ <b dir="ltr">{r.b}</b></span>
              <em data-tone={r.tone}>{r.s}</em>
            </div>
          ))}
        </div>
        <p className={styles.mockNote}>{T("Purchase, receiving and invoice on one record.", "الشراء والاستلام والفاتورة على سجل واحد.")}</p>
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

/* Card deck: five cards stacked in one place. While the section scrolls, the top card slides away
   (same slide-up family, other direction) and reveals the next. The 01-05 labels follow it and jump to a card.
   Without JS, and under reduced motion, the cards are a plain list in normal flow. */
const TOTAL = STEPS.length;
const START = 0.06;
const STEP_SPAN = 0.22;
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
  const y = useTransform(progress, last ? [0, 1] : [FROM(index), FROM(index) + STEP_SPAN], last ? ["0%", "0%"] : ["0%", "-112%"], { clamp: true });
  return (
    <motion.article
      id={`tour-step-${id}`}
      className={deck ? styles.cardDeck : styles.cardList}
      style={deck ? { y, zIndex: TOTAL - index } : undefined}
      aria-hidden={deck && !active ? true : undefined}
    >
      {children}
    </motion.article>
  );
}

export function HomeProductTour() {
  const { isArabic: ar } = useLanguage();
  const reduce = useReducedMotion();
  const [deck, setDeck] = useState(false);
  const [active, setActive] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const T = (en: string, arText: string) => (ar ? arText : en);
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });

  useEffect(() => {
    setDeck(!reduce);
  }, [reduce]);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (deck) setActive(indexFor(p));
  });

  function goTo(i: number) {
    const el = trackRef.current;
    if (!el) return;
    const next = Math.max(0, Math.min(TOTAL - 1, i));
    const target = next === 0 ? 0 : FROM(next - 1) + STEP_SPAN + 0.01;
    const top = el.getBoundingClientRect().top + window.scrollY + target * (el.offsetHeight - window.innerHeight);
    window.scrollTo({ top, behavior: "smooth" });
  }

  function onLabel(event: MouseEvent<HTMLAnchorElement>, i: number) {
    if (!deck) return;
    event.preventDefault();
    goTo(i);
  }

  function onTouchStart(event: TouchEvent<HTMLDivElement>) {
    const t = event.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  }

  function onTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const s = touch.current;
    touch.current = null;
    if (!s || !deck) return;
    const t = event.changedTouches[0];
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const forward = ar ? dx > 0 : dx < 0;
    goTo(active + (forward ? 1 : -1));
  }

  return (
    <section className={styles.section} aria-labelledby="home-tour-title">
      <div className={styles.band}>
        <div className={styles.shell}>
          <div className={styles.head}>
            <p className={styles.kicker}>{T("THE PURCHASE RECORD, END TO END", "سجل الشراء من أوله إلى آخره")}</p>
            <h2 id="home-tour-title">{T("One record, five steps.", "سجل واحد، خمس خطوات.")}</h2>
          </div>
        </div>
      </div>

      <div className={styles.ground}>
        <div className={styles.shell}>
          <div ref={trackRef} className={deck ? styles.track : styles.trackList} style={deck ? { height: `${TOTAL * 72}vh` } : undefined}>
            <div className={deck ? styles.sticky : styles.flow}>
              <nav className={styles.tabs} aria-label={T("Purchase steps", "خطوات الشراء")}>
                {STEPS.map((s, i) => (
                  <a
                    key={s.id}
                    href={`#tour-step-${s.id}`}
                    aria-current={i === active ? "step" : undefined}
                    className={`${styles.tab} ${i === active ? styles.tabOn : ""}`}
                    onClick={(event) => onLabel(event, i)}
                  >
                    <span className={styles.tabNum}>{s.number}</span>
                    <span>{ar ? s.labelAr : s.labelEn}</span>
                  </a>
                ))}
              </nav>

              <div className={deck ? styles.stack : styles.list} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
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
