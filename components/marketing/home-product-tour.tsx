"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";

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

/* Step 1: the one shared record card */
function RequestMock({ T }: { T: TFn }) {
  return (
    <div className={styles.mock}>
      <div className={styles.mockCard}>
        <p className={styles.mockKicker}>{T("THE ONE SHARED RECORD", "السجل المشترك الواحد")}</p>
        <p className={styles.mockPo} dir="ltr">PO-2481</p>
        <p className={styles.mockSub} dir="ltr">Hurghada Resort · Nile Linen Co.</p>
        <div className={styles.mockValue}>
          <span>{T("ORDER VALUE", "قيمة الطلب")}</span>
          <b dir="ltr">EGP 84,320</b>
        </div>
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

export function HomeProductTour() {
  const { isArabic: ar } = useLanguage();
  const [active, setActive] = useState(0);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const panelId = useId();
  const step = STEPS[active];
  const T = (en: string, arText: string) => (ar ? arText : en);
  const Mock = MOCKS[step.id] ?? RequestMock;

  function onKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % STEPS.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + STEPS.length) % STEPS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = STEPS.length - 1;
    else return;
    event.preventDefault();
    setActive(next);
    refs.current[next]?.focus();
  }

  return (
    <section className={styles.section} aria-labelledby="home-tour-title">
      <div className={styles.shell}>
        <div className={styles.head}>
          <p className={styles.kicker}>{T("THE PURCHASE RECORD, END TO END", "سجل الشراء من أوله إلى آخره")}</p>
          <h2 id="home-tour-title">{T("One record, five steps.", "سجل واحد، خمس خطوات.")}</h2>
        </div>

        <div className={styles.tabs} role="tablist" aria-label={T("Purchase steps", "خطوات الشراء")}>
          {STEPS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              id={`tour-tab-${s.id}`}
              ref={(el) => {
                refs.current[i] = el;
              }}
              aria-selected={i === active}
              aria-controls={panelId}
              tabIndex={i === active ? 0 : -1}
              className={`${styles.tab} ${i === active ? styles.tabOn : ""}`}
              onClick={() => setActive(i)}
              onKeyDown={(event) => onKey(event, i)}
            >
              <span className={styles.tabNum}>{s.number}</span>
              <span>{ar ? s.labelAr : s.labelEn}</span>
            </button>
          ))}
        </div>

        <div className={styles.frame} role="tabpanel" id={panelId} aria-labelledby={`tour-tab-${step.id}`}>
          <div className={styles.bar}>
            <i />
            <i />
            <i />
            <span>app.hotelsvendors.com / purchase-record</span>
          </div>
          <div className={styles.body}>
            <div className={styles.visual}>
              <div className={styles.stage} role="img" aria-label={ar ? step.altAr : step.altEn}>
                <Mock T={T} />
              </div>
            </div>
            <div className={styles.side}>
            <div className={styles.copy}>
              <p className={styles.stepNum}>{step.number}</p>
              <h3>{ar ? step.headingAr : step.headingEn}</h3>
              <p>{ar ? step.bodyAr : step.bodyEn}</p>
            </div>
            <ol className={styles.rail}>
              {STEPS.map((s, i) => (
                <li
                  key={s.id}
                  className={i === active ? styles.railOn : i < active ? styles.railDone : ""}
                  aria-current={i === active ? "step" : undefined}
                >
                  <span className={styles.dot} aria-hidden="true" />
                  <span>{ar ? s.labelAr : s.labelEn}</span>
                </li>
              ))}
            </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
