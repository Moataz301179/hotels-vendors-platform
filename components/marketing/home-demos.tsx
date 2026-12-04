"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./home-demos.module.css";

type T = (en: string, ar: string) => string;

function useAfter() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [after, setAfter] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAfter(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        window.clearTimeout(timer.current);
        if (e.isIntersecting) timer.current = window.setTimeout(() => setAfter(true), 900);
        else setAfter(false);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer.current);
    };
  }, []);
  return { ref, after, setAfter };
}

function useCount(target: number, on: boolean, from = 0) {
  const [v, setV] = useState(from);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const a = on ? from : target;
    const b = on ? target : from;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 900);
      const e = 1 - Math.pow(1 - p, 3);
      setV(Math.round(a + (b - a) * e));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, target, from]);
  return v;
}

function Toggle({ after, set, t }: { after: boolean; set: (v: boolean) => void; t: T }) {
  return (
    <div className={styles.toggle} role="group" aria-label={t("Before and after", "قبل وبعد")}>
      <button type="button" data-on={!after ? "1" : "0"} onClick={() => set(false)}>{t("Before", "قبل")}</button>
      <button type="button" data-on={after ? "1" : "0"} onClick={() => set(true)}>{t("After", "بعد")}</button>
    </div>
  );
}

const OFFERS = [
  { n: "Supplier A", p: 118, d: ["3 days", "3 أيام"], pay: ["30 days", "30 يومًا"], x: 6, y: 18, r: -7 },
  { n: "Supplier B", p: 109, d: ["5 days", "5 أيام"], pay: ["Prepaid", "دفع مسبق"], x: 52, y: 80, r: 5 },
  { n: "Supplier C", p: 126, d: ["2 days", "يومان"], pay: ["45 days", "45 يومًا"], x: 12, y: 210, r: 4 },
  { n: "Supplier D", p: 121, d: ["4 days", "4 أيام"], pay: ["30 days", "30 يومًا"], x: 48, y: 300, r: -5 },
];

function Offers({ t, i }: { t: T; i: number }) {
  const { ref, after, setAfter } = useAfter();
  const [sel, setSel] = useState(1);
  const n = useCount(4, after, 0);
  const order = [...OFFERS].map((o, k) => ({ o, k })).sort((a, b) => a.o.p - b.o.p);
  const rank = (k: number) => order.findIndex((x) => x.k === k);
  return (
    <div className={styles.demo} ref={ref}>
      <div className={styles.head}>
        <span>{t("Offers for one request", "عروض لطلب واحد")}</span>
        <strong>{after ? t(`${n} offers compared`, `${n} عروض تمت مقارنتها`) : t("4 separate replies", "4 ردود منفصلة")}</strong>
      </div>
      <div className={styles.field} style={{ height: 400 }}>
        {OFFERS.map((o, k) => {
          const r = rank(k);
          const style = after
            ? { transform: `translate(0px, ${r * 88}px)`, left: 0, right: 0 }
            : { transform: `translate(0px, ${o.y}px) rotate(${o.r}deg)`, left: `${o.x}%`, right: `${100 - o.x - 52}%` };
          return (
            <button key={o.n} type="button" className={styles.offer} data-best={after && r === 0 ? "1" : "0"} data-sel={after && sel === k ? "1" : "0"} style={style} onClick={() => setSel(k)}>
              {after && <i className={styles.rank}>{r + 1}</i>}
              <b>{o.n}</b>
              <span className={styles.price}>{o.p}<small>{t("per unit, sample", "للوحدة، عينة")}</small></span>
              <span className={styles.meta}>{o.d[i]} · {o.pay[i]}</span>
            </button>
          );
        })}
      </div>
      <div className={styles.foot}>
        <Toggle after={after} set={setAfter} t={t} />
        <em>{t("Illustrative sample data", "بيانات توضيحية")}</em>
      </div>
    </div>
  );
}

const MSGS = [
  ["Do you have 200 towels?", "هل لديكم 200 منشفة؟"],
  ["price?", "السعر؟"],
  ["can you deliver Sunday", "التوصيل يوم الأحد؟"],
  ["ok but minimum is 50", "الحد الأدنى 50"],
  ["pay later?", "الدفع لاحقًا؟"],
  ["which size again", "أي مقاس؟"],
  ["sending photo", "سأرسل صورة"],
];
const MPOS = [[4, 8, -4], [46, 40, 3], [8, 96, 2], [40, 150, -3], [6, 205, 4], [44, 255, -2], [14, 310, 3]];

function Chats({ t, i }: { t: T; i: number }) {
  const { ref, after, setAfter } = useAfter();
  const n = useCount(7, !after, 1);
  return (
    <div className={styles.demo} ref={ref}>
      <div className={styles.head}>
        <span>{t("Purchasing conversations", "محادثات الشراء")}</span>
        <strong>{after ? t("1 structured request", "طلب منظم واحد") : t(`${n} loose messages`, `${n} رسائل متفرقة`)}</strong>
      </div>
      <div className={styles.field} style={{ height: 400 }}>
        {MSGS.map((m, k) => (
          <span key={k} className={styles.bubble} style={after ? { transform: "translate(60px,150px) scale(.4)", opacity: 0 } : { left: `${MPOS[k][0]}%`, top: MPOS[k][1], transform: `rotate(${MPOS[k][2]}deg)` }}>{m[i]}</span>
        ))}
        <div className={styles.reqCard} data-on={after ? "1" : "0"}>
          <small>{t("Request, sample", "طلب، عينة")}</small>
          <p><span>{t("Bath towels", "مناشف حمام")}</span><b>200</b></p>
          <p><span>{t("Delivery", "التوصيل")}</span><b>{t("Sunday", "الأحد")}</b></p>
          <p><span>{t("Payment terms", "شروط الدفع")}</span><b>{t("30 days", "30 يومًا")}</b></p>
          <p><span>{t("Replies", "الردود")}</span><b>{t("4 in one thread", "4 في سلسلة واحدة")}</b></p>
        </div>
      </div>
      <div className={styles.foot}>
        <Toggle after={after} set={setAfter} t={t} />
        <em>{t("Illustrative sample data", "بيانات توضيحية")}</em>
      </div>
    </div>
  );
}

const REPLIES = [
  { n: "Supplier A", min: 100, pay: 0 },
  { n: "Supplier B", min: 50, pay: 1 },
  { n: "Supplier C", min: 200, pay: 2 },
];
const PAY = [["30 days", "30 يومًا"], ["Prepaid", "دفع مسبق"], ["45 days", "45 يومًا"]];

function Terms({ t, i }: { t: T; i: number }) {
  const { ref, after, setAfter } = useAfter();
  const [acc, setAcc] = useState<number | null>(null);
  const [qty, setQty] = useState(200);
  const total = useCount(qty * 118, after, 0);
  return (
    <div className={styles.demo} ref={ref}>
      <div className={styles.head}>
        <span>{t("Request and replies", "الطلب والردود")}</span>
        <strong>{t("Quantity", "الكمية")} {qty}</strong>
      </div>
      <input className={styles.range} type="range" min={50} max={400} step={50} value={qty} onChange={(e) => setQty(Number(e.target.value))} aria-label={t("Quantity", "الكمية")} />
      <div className={styles.field} style={{ height: 304 }}>
        {REPLIES.map((r, k) => {
          const ok = qty >= r.min;
          return (
            <button key={r.n} type="button" className={styles.reply} data-on={after ? "1" : "0"} data-acc={acc === k ? "1" : "0"} data-ok={ok ? "1" : "0"} style={{ transitionDelay: `${k * 160}ms`, top: k * 100 }} onClick={() => setAcc(acc === k ? null : k)}>
              <b>{r.n}</b>
              <span>{t("Minimum", "الحد الأدنى")} {r.min}</span>
              <span className={styles.chip}>{PAY[r.pay][i]}</span>
              <em>{acc === k ? t("Accepted on your terms", "مقبول بشروطك") : ok ? t("Meets your quantity", "يناسب كميتك") : t("Below minimum", "أقل من الحد الأدنى")}</em>
            </button>
          );
        })}
      </div>
      <div className={styles.total}><span>{t("Sample total", "إجمالي تقريبي")}</span><b>{total.toLocaleString("en-US")}</b></div>
      <div className={styles.foot}>
        <Toggle after={after} set={setAfter} t={t} />
        <em>{t("Illustrative sample data", "بيانات توضيحية")}</em>
      </div>
    </div>
  );
}

const STEPS = [
  [["Request raised", "تم رفع الطلب"], "09:12"],
  [["Offer accepted", "قبول العرض"], "11:40"],
  [["Purchase order issued", "إصدار أمر الشراء"], "11:55"],
  [["Delivery received", "استلام التسليم"], "Thu"],
  [["Payment settled", "تسوية الدفع"], "Fri"],
] as const;

function Record({ t, i }: { t: T; i: number }) {
  const { ref, after, setAfter } = useAfter();
  const [cur, setCur] = useState(2);
  const pct = useCount(Math.round(((cur + 1) / STEPS.length) * 100), after, 0);
  return (
    <div className={styles.demo} ref={ref}>
      <div className={styles.head}>
        <span>{t("Purchase record", "سجل الشراء")}</span>
        <strong>{after ? `${pct}%` : t("Not visible", "غير ظاهر")}</strong>
      </div>
      <div className={styles.bar}><i style={{ width: after ? `${pct}%` : "0%" }} /></div>
      <div className={styles.ledger}>
        {STEPS.map((s, k) => (
          <button key={k} type="button" className={styles.row} data-on={after ? "1" : "0"} data-done={k <= cur ? "1" : "0"} style={{ transitionDelay: `${k * 140}ms` }} onClick={() => setCur(k)}>
            <i>{after && k <= cur ? "✓" : ""}</i>
            <span>{after ? s[0][i] : "..."}</span>
            <b>{after ? s[1] : "--"}</b>
          </button>
        ))}
      </div>
      <p className={styles.note}>{t("Funders review each step of the record. Click a step to move the status.", "يراجع الممولون كل خطوة في السجل. اضغط على خطوة لتغيير الحالة.")} {t("HotelsVendors does not lend, and funding is never guaranteed.", "لا تقرض Hotels Vendors، والتمويل غير مضمون أبدًا.")}</p>
      <div className={styles.foot}>
        <Toggle after={after} set={setAfter} t={t} />
        <em>{t("Illustrative sample data", "بيانات توضيحية")}</em>
      </div>
    </div>
  );
}

const PARTIES = [
  { n: ["Hotel", "الفندق"], v: 11, x: -14, y: -10 },
  { n: ["Supplier", "المورد"], v: 12, x: 14, y: -6 },
  { n: ["Funder", "الممول"], v: 9, x: -10, y: 12 },
  { n: ["Carrier", "الناقل"], v: 10, x: 12, y: 8 },
];

function Shared({ t, i }: { t: T; i: number }) {
  const { ref, after, setAfter } = useAfter();
  const [sel, setSel] = useState<number | null>(null);
  const v = useCount(12, after, 0);
  return (
    <div className={styles.demo} ref={ref}>
      <div className={styles.head}>
        <span>{t("Order PO-1042, sample", "الطلب PO-1042، عينة")}</span>
        <strong>{after ? t("Same record for everyone", "سجل واحد للجميع") : t("Four different copies", "أربع نسخ مختلفة")}</strong>
      </div>
      <div className={styles.grid4}>
        {PARTIES.map((p, k) => (
          <button key={k} type="button" className={styles.party} data-after={after ? "1" : "0"} data-sel={sel === k ? "1" : "0"} style={{ transform: after ? "none" : `translate(${p.x}px, ${p.y}px) rotate(${p.x / 6}deg)` }} onClick={() => setSel(sel === k ? null : k)}>
            <small>{p.n[i]}</small>
            <b>{after ? v : p.v}</b>
            <span>{t("lines recorded", "بنود مسجلة")}</span>
            <i>{after ? "✓" : "!"}</i>
          </button>
        ))}
      </div>
      <div className={styles.core} data-on={after ? "1" : "0"}>{t("One shared record, full trail", "سجل مشترك واحد بمسار واضح")}</div>
      {sel !== null && <p className={styles.note}>{PARTIES[sel].n[i]}: {after ? t("sees all 12 lines and every status change.", "يرى كل البنود الـ12 وكل تغيير في الحالة.") : t("sees its own copy, which does not match the others.", "يرى نسخته الخاصة التي لا تطابق الآخرين.")}</p>}
      <div className={styles.foot}>
        <Toggle after={after} set={setAfter} t={t} />
        <em>{t("Illustrative sample data", "بيانات توضيحية")}</em>
      </div>
    </div>
  );
}

function Planner({ t }: { t: T }) {
  const { ref, after, setAfter } = useAfter();
  const [n, setN] = useState(20);
  const bars = [0, 1, 2, 3, 4, 5].map((k) => {
    const raw = 30 + ((k * 37 + n * 7) % 60);
    return { raw, planned: Math.round(90 - k * 11 - (n % 7)) };
  });
  const saved = useCount(n * 3, after, 0);
  return (
    <div className={styles.demo} ref={ref}>
      <div className={styles.head}>
        <span>{t("Order planning", "تخطيط الطلبات")}</span>
        <strong className={styles.test}>{t("In testing", "قيد الاختبار")}</strong>
      </div>
      <div className={styles.chart}>
        {bars.map((b, k) => (
          <div key={k} className={styles.col}>
            <i style={{ height: `${after ? b.planned : b.raw}%`, transitionDelay: `${k * 90}ms` }} data-after={after ? "1" : "0"} />
            <small>{t("Group", "مجموعة")} {k + 1}</small>
          </div>
        ))}
      </div>
      <label className={styles.slider}>
        <span>{t("Open requests to group", "طلبات مفتوحة للتجميع")}: <b>{n}</b></span>
        <input className={styles.range} type="range" min={5} max={40} value={n} onChange={(e) => setN(Number(e.target.value))} />
      </label>
      <div className={styles.total}><span>{t("Requests arranged into groups (sample)", "طلبات مرتبة في مجموعات (عينة)")}</span><b>{saved}</b></div>
      <div className={styles.foot}>
        <Toggle after={after} set={setAfter} t={t} />
        <em>{t("Testing, sample data, not live", "قيد الاختبار، بيانات توضيحية، غير مباشر")}</em>
      </div>
    </div>
  );
}

export function Demo({ id, i, dark }: { id: string; i: number; dark: boolean }) {
  const t: T = (en, ar) => (i === 1 ? ar : en);
  return (
    <div className={styles.wrap} data-tone={dark ? "dark" : "light"} dir={i === 1 ? "rtl" : "ltr"}>
      {id === "offers" && <Offers t={t} i={i} />}
      {id === "threads" && <Chats t={t} i={i} />}
      {id === "suppliers" && <Terms t={t} i={i} />}
      {id === "funders" && <Record t={t} i={i} />}
      {id === "record" && <Shared t={t} i={i} />}
      {id === "plan" && <Planner t={t} />}
    </div>
  );
}
