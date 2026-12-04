"use client";

import type { ReactNode } from "react";
import { createContext, useContext } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-artifacts.module.css";

const P: Record<string, string> = {
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-4-4",
  box: "M4 8l8-4 8 4v8l-8 4-8-4V8ZM4 8l8 4 8-4M12 12v8",
  cup: "M5 4h12v7a6 6 0 0 1-12 0V4ZM17 6h2a2 2 0 0 1 0 5h-2M6 20h10",
  snow: "M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9",
  spray: "M9 9h6v11H9V9ZM10 9V6h4v3M14 6l4-2M18 8l2 0",
  paper: "M6 5h12v14H6V5ZM9 9h6M9 13h6",
  soap: "M8 4h8v3H8V4ZM6 7h12v13H6V7ZM10 13a2 2 0 1 0 4 0 2 2 0 0 0-4 0",
  linen: "M4 6h16v12H4V6ZM4 10h16M4 14h16",
  pack: "M4 7l8-3 8 3v10l-8 3-8-3V7ZM8 5.5l8 3M12 11v9",
  pot: "M4 10h16v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-7ZM8 10V7M12 10V6M16 10V7M2 12h2M20 12h2",
  fork: "M7 3v7a2 2 0 0 0 4 0V3M9 12v9M16 3c-2 2-2 6 0 8v10",
  chair: "M7 4h10v7H7V4ZM5 11h14v3H5v-3ZM7 14v6M17 14v6",
  shirt: "M8 4l-5 3 2 4 3-1v10h8V10l3 1 2-4-5-3a4 4 0 0 1-8 0Z",
  pool: "M3 15c3-3 6 3 9 0s6 3 9 0M3 20c3-3 6 3 9 0s6 3 9 0M8 12V5a2 2 0 0 1 4 0",
  tv: "M3 6h18v11H3V6ZM9 21h6M12 17v4",
  doc: "M7 3h8l4 4v14H7V3ZM15 3v4h4M10 12h6M10 16h6",
  check: "M5 12.5l4.5 4.5L19 7.5",
  cross: "M6 6l12 12M18 6L6 18",
  truck: "M2 7h11v9H2V7ZM13 10h4l3 3v3h-7v-6ZM6 19a2 2 0 1 0 0-.01ZM17 19a2 2 0 1 0 0-.01Z",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1",
  clock: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 8v4l3 2",
  hand: "M9 11V5a1.5 1.5 0 0 1 3 0v5M12 9.5a1.5 1.5 0 0 1 3 0V11M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-3-4a1.5 1.5 0 0 1 2.4-1.8L9 15",
  send: "M4 12l16-7-6 15-3-6-7-2Z",
  seal: "M12 3l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 21l-2.4-1.8-3 .2-.9-2.9L3.2 14.8l1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2L12 3ZM8.5 12l2.5 2.5 4.5-5",
};


const AR: Record<string, string> = {
  "Search brand, product, city or category": "ابحث بالعلامة أو المنتج أو المدينة أو الفئة",
  "326 listed suppliers": "326 موردًا مدرجًا",
  "Dry goods": "مواد جافة", "Beverages": "مشروبات", "Chilled": "مبردات", "Cleaning": "تنظيف", "Paper": "ورقيات",
  "Amenities": "مستلزمات النزلاء", "Linen": "مفروشات", "Packaging": "تغليف", "Kitchens": "مطابخ", "Tableware": "أدوات مائدة",
  "Furniture": "أثاث", "Uniforms": "زي موحد", "Outdoor": "خارجي", "In-room": "داخل الغرفة",
  "Sent": "أُرسل", "Approve": "وافق", "Confirm": "تأكيد", "Deliver": "توريد", "Receive": "استلام", "Reject": "رفض",
  "Received": "المستلم", "Accepted": "المقبول", "Rejected": "المرفوض",
  "Waits for approval": "بانتظار الموافقة", "Manager taps Approve": "المدير يضغط وافق", "Approved": "تمت الموافقة",
  "In transit": "في الطريق", "Record receipt": "تسجيل الاستلام", "Goods received note, PO-2409": "إذن استلام بضاعة، PO-2409",
  "Receipt GRN-1041 saved": "تم حفظ الاستلام GRN-1041", "Order delivered": "تم تسليم الطلب",
  "Received, 5000 accepted units": "تم الاستلام، 5000 وحدة مقبولة",
  "Invoice": "فاتورة", "linked": "مرتبطة", "ETA pending": "المعرّف الضريبي معلق", "ETA ID: not assigned": "المعرّف الضريبي: غير مُعيَّن",
  "ETA accepted": "مقبولة ضريبيًا", "ETA ID": "المعرّف الضريبي",
  "Bed linen": "مفروشات السرير", "Bath towel": "منشفة حمام", "Shampoo 30 ml": "شامبو 30 مل", "Soap bar 25 g": "صابون 25 جم",
  "Nile Linen Co.": "شركة النيل للكتان", "Cairo Amenities": "القاهرة للمستلزمات", "Linen and textiles, 30 listed": "الكتان والمنسوجات، 30 مدرجًا",
  "linen": "كتان", "48,500 EGP": "48,500 جنيه", "15,200 EGP": "15,200 جنيه",
};
const ArCtx = createContext(false);
function useT() {
  const ar = useContext(ArCtx);
  return (en: string) => (ar ? AR[en] ?? en : en);
}

export function Ic({ n, className }: { n: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className ?? styles.ic} ${n === "send" || n === "truck" ? styles.flip : ""}`} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[n]} />
    </svg>
  );
}

function Art({ children }: { children: ReactNode }) {
  const { isArabic } = useLanguage();
  return (
    <ArCtx.Provider value={isArabic}>
      <div className={styles.visual} role="img" dir={isArabic ? "rtl" : "ltr"}>
        <div className={styles.stage}>{children}</div>
      </div>
    </ArCtx.Provider>
  );
}

function Photo({ src, alt }: { src: string; alt: string }) {
  const t = useT();
  alt = t(alt);
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={styles.photo} src={src} alt={alt} loading="lazy" draggable={false} />;
}

const CATS: [string, string, number][] = [
  ["box", "Dry goods", 29], ["cup", "Beverages", 37], ["snow", "Chilled", 41], ["spray", "Cleaning", 29],
  ["paper", "Paper", 21], ["soap", "Amenities", 8], ["linen", "Linen", 30], ["pack", "Packaging", 26],
  ["pot", "Kitchens", 33], ["fork", "Tableware", 17], ["chair", "Furniture", 21], ["shirt", "Uniforms", 9],
  ["pool", "Outdoor", 24], ["tv", "In-room", 1],
];

function Search({ text, hint }: { text?: string; hint?: boolean }) {
  const t = useT();
  return (
    <div className={`${styles.search} ${hint ? styles.ring : ""}`}>
      <Ic n="search" />
      <span className={text ? styles.typed : styles.dim}>{text ? t(text) : t("Search brand, product, city or category")}</span>
      <em className={styles.chip}>{t("326 listed suppliers")}</em>
    </div>
  );
}

function Grid({ on, dim, compact }: { on?: string; dim?: boolean; compact?: boolean }) {
  const t = useT();
  return (
    <div className={`${styles.cats} ${compact ? styles.compact : ""}`}>
      {CATS.map(([ic, l, c]) => {
        const sel = on === l;
        const off = dim && !sel;
        return (
          <div key={l} className={`${styles.cat} ${sel ? styles.sel : ""} ${off ? styles.off : ""}`}>
            <Ic n={ic} />
            <b>{c}</b>
            <span>{t(l)}</span>
          </div>
        );
      })}
    </div>
  );
}

const STEPS: [string, string][] = [["send", "Sent"], ["check", "Approve"], ["doc", "Confirm"], ["truck", "Deliver"], ["box", "Receive"]];

function Stepper({ at, done }: { at: number; done?: boolean }) {
  const t = useT();
  return (
    <div className={styles.steps}>
      {STEPS.map(([ic, l], i) => {
        const past = done || i < at;
        const now = !done && i === at;
        return (
          <div key={l} className={`${styles.node} ${past ? styles.past : ""} ${now ? styles.now : ""}`}>
            <i><Ic n={past ? "check" : ic} /></i>
            <span>{t(l)}</span>
          </div>
        );
      })}
    </div>
  );
}

function OrderCard({ po, who, total, lines }: { po: string; who: string; total: string; lines: [string, string][] }) {
  const t = useT();
  return (
    <div className={styles.order}>
      <div className={styles.orderHead}>
        <Ic n="doc" />
        <div><b dir="ltr">{po}</b><span>{t(who)}</span></div>
        <strong>{t(total)}</strong>
      </div>
      <div className={styles.thumbs}>
        {lines.map(([s, a]) => (
          <div key={a} className={styles.thumb}><Photo src={s} alt={a} /><span>{t(a)}</span></div>
        ))}
      </div>
    </div>
  );
}

const A_LINES: [string, string][] = [["/catalog/bed-linen.jpg", "Bed linen"], ["/catalog/bath-towel.jpg", "Bath towel"]];
const B_LINES: [string, string][] = [["/catalog/guest-amenities.jpg", "Shampoo 30 ml"], ["/catalog/guest-sewing-kit.jpg", "Soap bar 25 g"]];

function T({ k }: { k: string }) {
  const t = useT();
  return <>{t(k)}</>;
}

function Btns({ hot }: { hot?: boolean }) {
  const t = useT();
  return (
    <div className={styles.btns}>
      <span className={`${styles.ok} ${hot ? styles.hot : ""}`}><Ic n="check" />{t("Approve")}{hot && <Ic n="hand" className={styles.hand} />}</span>
      <span className={styles.no}><Ic n="cross" />{t("Reject")}</span>
    </div>
  );
}

function Qty({ photo, name, rec, acc }: { photo: string; name: string; rec: number; acc: number }) {
  const t = useT();
  return (
    <div className={styles.qrow}>
      <Photo src={photo} alt={name} />
      <b>{t(name)}</b>
      <span className={styles.q}>{t("Received")} <em>{rec}</em></span>
      <span className={`${styles.q} ${styles.good}`}><Ic n="check" />{t("Accepted")} <em>{acc}</em></span>
      <span className={`${styles.q} ${styles.muted}`}><Ic n="cross" />{t("Rejected")} <em>{rec - acc}</em></span>
    </div>
  );
}

export const VISUALS: Record<"registry" | "approval" | "receiving" | "invoice", ReactNode[]> = {
  registry: [
    <Art key="r1"><Search hint /><Grid /></Art>,
    <Art key="r2"><Search text="linen" /><Grid on="Linen" dim /></Art>,
    <Art key="r3">
      <Search text="linen" />
      <Grid on="Linen" dim compact />
      <div className={styles.strip}>
        <Photo src="/catalog/bed-linen.jpg" alt="Bed linen" /><Photo src="/catalog/bath-towel.jpg" alt="Bath towel" />
        <span className={styles.chip}><Ic n="linen" /><T k="Linen and textiles, 30 listed" /></span>
      </div>
    </Art>,
  ],
  approval: [
    <Art key="a1">
      <div className={styles.split}>
        <OrderCard po="PO-2411" who="Nile Linen Co." total="48,500 EGP" lines={A_LINES} />
        <div className={styles.side}><span className={styles.pill}><Ic n="clock" /><T k="Waits for approval" /></span><Stepper at={1} /><Btns /></div>
      </div>
    </Art>,
    <Art key="a2">
      <div className={styles.split}>
        <OrderCard po="PO-2411" who="Nile Linen Co." total="48,500 EGP" lines={A_LINES} />
        <div className={styles.side}><span className={styles.pill}><Ic n="clock" /><T k="Manager taps Approve" /></span><Stepper at={1} /><Btns hot /></div>
      </div>
    </Art>,
    <Art key="a3">
      <div className={styles.split}>
        <OrderCard po="PO-2411" who="Nile Linen Co." total="48,500 EGP" lines={A_LINES} />
        <div className={styles.side}><span className={`${styles.pill} ${styles.done}`}><Ic n="check" /><T k="Approved" /></span><Stepper at={2} /></div>
      </div>
    </Art>,
  ],
  receiving: [
    <Art key="b1">
      <div className={styles.split}>
        <OrderCard po="PO-2409" who="Cairo Amenities" total="15,200 EGP" lines={B_LINES} />
        <div className={styles.side}><span className={styles.pill}><Ic n="truck" /><T k="In transit" /></span><Stepper at={3} /><span className={`${styles.ok} ${styles.hot}`}><Ic n="box" /><T k="Record receipt" /><Ic n="hand" className={styles.hand} /></span></div>
      </div>
    </Art>,
    <Art key="b2">
      <div className={styles.rows}>
        <div className={styles.rowsHead}><Ic n="doc" /><T k="Goods received note, PO-2409" /></div>
        <Qty photo="/catalog/guest-amenities.jpg" name="Shampoo 30 ml" rec={2000} acc={2000} />
        <Qty photo="/catalog/guest-sewing-kit.jpg" name="Soap bar 25 g" rec={3000} acc={3000} />
      </div>
    </Art>,
    <Art key="b3">
      <div className={styles.big}>
        <i><Ic n="check" /></i>
        <b><T k="Receipt GRN-1041 saved" /></b>
        <span className={styles.chip}><Ic n="truck" /><T k="Order delivered" /></span>
      </div>
    </Art>,
    <Art key="b4">
      <div className={styles.split}>
        <OrderCard po="PO-2409" who="Cairo Amenities" total="15,200 EGP" lines={B_LINES} />
        <div className={styles.side}><span className={`${styles.pill} ${styles.done}`}><Ic n="box" /><T k="Received, 5000 accepted units" /></span><Stepper at={5} done /></div>
      </div>
    </Art>,
  ],
  invoice: [
    <Art key="c1">
      <div className={styles.diagram}>
        <div className={styles.docBox}><Ic n="doc" /><b dir="ltr">INV-8830</b><span><T k="Invoice" /></span></div>
        <div className={styles.joint}><Ic n="link" /><span><T k="linked" /></span></div>
        <div className={styles.docBox}><Ic n="doc" /><b dir="ltr">PO-2411</b><span><T k="48,500 EGP" /></span></div>
      </div>
      <div className={styles.eta}><span className={styles.pill}><Ic n="clock" /><T k="ETA pending" /></span><em className={styles.chip}><T k="ETA ID: not assigned" /></em></div>
    </Art>,
    <Art key="c2">
      <div className={styles.diagram}>
        <div className={styles.docBox}><Ic n="doc" /><b dir="ltr">INV-8830</b><span><T k="Invoice" /></span></div>
        <div className={styles.joint}><Ic n="link" /><span><T k="linked" /></span></div>
        <div className={styles.docBox}><Ic n="doc" /><b dir="ltr">PO-2411</b><span><T k="48,500 EGP" /></span></div>
      </div>
      <div className={styles.eta}><span className={`${styles.pill} ${styles.done}`}><Ic n="seal" /><T k="ETA accepted" /></span><em className={styles.chip}><T k="ETA ID" /> <bdi>4MBQ…C0P</bdi></em></div>
    </Art>,
  ],
};
