"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-advantages.module.css";

type Copy = [string, string];
type Status = "Live" | "Planned" | "Partial" | "Testing";
type Slide = {
  id: string;
  audience: Copy;
  status: Status;
  title: Copy;
  line: Copy;
  points: Copy[];
  cta: { label: Copy; href: string };
  rail: [Copy, Copy, Copy];
  demo: (ar: boolean) => ReactNode;
  caption: Copy;
};

const t = (c: Copy, ar: boolean) => (ar ? c[1] : c[0]);
const d = (i: number): CSSProperties => ({ ["--i" as string]: i });

/* ---------- demos: one per slide ---------- */

function TermsDemo({ ar }: { ar: boolean }) {
  const rows: [string, string, boolean][] = ar
    ? [["المورد أ", "30 يومًا", true], ["المورد ب", "مسبق الدفع", false], ["المورد ج", "45 يومًا", false]]
    : [["Supplier A", "30 days", true], ["Supplier B", "Prepaid", false], ["Supplier C", "45 days", false]];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "اختيار المورد عند الطلب" : "Choose a supplier at order time"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        {rows.map(([name, days, on], k) => (
          <div key={name} className={styles.uiRow} data-on={on ? "1" : "0"} style={d(1 + k)}>
            <span>{name}</span><em>{days}</em>
          </div>
        ))}
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(5)}>
        <span className={styles.dot} />{ar ? "شروط الدفع: 30 يومًا من الاستلام" : "Payment terms: 30 days from receiving"}
      </div>
    </div>
  );
}

function SavingsDemo({ ar }: { ar: boolean }) {
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "بند طلب واحد" : "One order line"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <div className={styles.uiTitle}>{ar ? "شراشف سرير، كينغ · 120 قطعة" : "Bed linen, king · 120 pcs"}</div>
        <div className={styles.bars}>
          <div style={d(1)}><span>{ar ? "سعر العقد" : "Contract rate"}</span><div className={styles.track}><b style={{ width: "74%" }} /></div><em>100</em></div>
          <div style={d(2)}><span>{ar ? "آخر سعر مدفوع" : "Last paid price"}</span><div className={styles.track}><b data-alt="1" style={{ width: "80%" }} /></div><em>108</em></div>
        </div>
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(4)}>
        <span className={styles.dot} />{ar ? "السعر أعلى من العقد. أرقام مؤشرية توضيحية." : "Price is above contract. Index numbers, illustrative."}
      </div>
    </div>
  );
}

function TrackingDemo({ ar }: { ar: boolean }) {
  const stops = ar ? ["مستودع المورد", "مركز التوزيع", "الفندق"] : ["Supplier warehouse", "Distribution hub", "Hotel receiving"];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "مسار الصنف" : "Item route"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <div className={styles.uiTitle}>{ar ? "أغطية وسائد · أمر PO-1042" : "Pillow covers · PO-1042"}</div>
        <ol className={styles.route}>
          {stops.map((s, k) => <li key={s} data-on={k < 2 ? "1" : "0"} style={d(1 + k)}><i /><span>{s}</span></li>)}
        </ol>
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(5)}>
        <span className={styles.dot} />{ar ? "التاريخ المتوقع: الخميس" : "Expected: Thursday"}
      </div>
    </div>
  );
}

function MatchDemo({ ar }: { ar: boolean }) {
  const docs: [string, string][] = ar
    ? [["أمر الشراء", "120 قطعة"], ["إشعار الاستلام", "120 قطعة"], ["الفاتورة", "120 قطعة"]]
    : [["Purchase order", "120 pcs"], ["Goods receipt", "120 pcs"], ["Invoice", "120 pcs"]];
  return (
    <div className={styles.stack}>
      <div className={styles.docs}>
        {docs.map(([n, q], k) => (
          <div key={n} className={styles.ui} style={d(k)}><small>{n}</small><strong>{q}</strong><span className={styles.bar} /></div>
        ))}
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} data-ok="1" style={d(4)}>
        <span className={styles.dot} />{ar ? "الوثائق الثلاث متطابقة. توضيحي." : "All three line up. Illustrative."}
      </div>
    </div>
  );
}

function AccountingDemo({ ar }: { ar: boolean }) {
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "تصدير للمحاسبة" : "Export for accounting"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <div className={styles.uiRow} style={d(1)}><span>{ar ? "الطلبات المعتمدة هذا الشهر" : "Approved orders this month"}</span><em>CSV</em></div>
        <div className={styles.uiRow} style={d(2)}><span>{ar ? "رمز التكلفة والمركز" : "Cost code and department"}</span><em>{ar ? "مضمن" : "Included"}</em></div>
      </div>
      <div className={`${styles.ui} ${styles.connect}`} style={d(4)}>
        <span>{ar ? "ربط نظام المحاسبة" : "Connect your accounting system"}</span><em>{ar ? "مخطط" : "Planned"}</em>
      </div>
    </div>
  );
}

function AlertDemo({ ar }: { ar: boolean }) {
  return (
    <div className={styles.stack}>
      <div className={styles.ui} data-alert="1" style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "تنبيه: تأخر التسليم" : "Alert: delivery late"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <div className={styles.uiTitle}>{ar ? "PO-1042 · أغطية وسائد" : "PO-1042 · Pillow covers"}</div>
        <div className={styles.uiRow} style={d(1)}><span>{ar ? "كان متوقعًا" : "Was expected"}</span><em>{ar ? "الخميس" : "Thursday"}</em></div>
        <div className={styles.uiRow} style={d(2)}><span>{ar ? "الآن" : "Now"}</span><em>{ar ? "السبت" : "Saturday"}</em></div>
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(4)}>
        <span className={styles.dot} />{ar ? "المشتري والاستقبال يتلقيان التنبيه" : "Buyer and receiving are told"}
      </div>
    </div>
  );
}

function RecordDemo({ ar }: { ar: boolean }) {
  const steps = ar ? ["الموافقة", "الاستلام", "الإنفاق"] : ["Approval", "Receiving", "Spend"];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>PO-1042</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        {steps.map((s, k) => (
          <div key={s} className={styles.uiRow} data-on="1" style={d(1 + k)}><span>{s}</span><em>✓</em></div>
        ))}
      </div>
    </div>
  );
}

function MultiPropertyDemo({ ar }: { ar: boolean }) {
  const properties: [string, string][] = ar
    ? [["القاهرة", "مناشف · 240"], ["الغردقة", "مناشف · 180"], ["شرم الشيخ", "مناشف · 220"]]
    : [["Cairo", "Towels · 240"], ["Hurghada", "Towels · 180"], ["Sharm El Sheikh", "Towels · 220"]];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "طلب المجموعة" : "Group order"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        {properties.map(([property, quantity], index) => (
          <div key={property} className={styles.uiRow} data-on="1" style={d(index + 1)}><span>{property}</span><em>{quantity}</em></div>
        ))}
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(5)}>
        <span className={styles.dot} />{ar ? "ثلاثة عقارات، نافذة شراء واحدة" : "Three properties, one buying window"}
      </div>
    </div>
  );
}

function SolverBudgetDemo({ ar }: { ar: boolean }) {
  const rows: [string, string, boolean][] = ar
    ? [["الميزانية", "420 ألف جنيه", true], ["الاقتراح", "398 ألف جنيه", true], ["هامش المخاطر", "22 ألف جنيه", false]]
    : [["Budget", "EGP 420k", true], ["Suggested plan", "EGP 398k", true], ["Risk buffer", "EGP 22k", false]];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "مراجعة Solver" : "Solver review"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        {rows.map(([label, value, on], index) => (
          <div key={label} className={styles.uiRow} data-on={on ? "1" : "0"} style={d(index + 1)}><span>{label}</span><em>{value}</em></div>
        ))}
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(5)}>
        <span className={styles.dot} />{ar ? "توصية فقط. يعتمدها صاحب الصلاحية." : "Recommendation only. An authorized person decides."}
      </div>
    </div>
  );
}

function InventoryDemo({ ar }: { ar: boolean }) {
  const rows: [string, string, boolean][] = ar
    ? [["زيت زيتون", "ناقص 3 لتر", false], ["مناشف حمام", "ضمن المستوى", true], ["شامبو 30 مل", "إعادة طلب خلال 4 أيام", true]]
    : [["Olive oil", "3 L variance", false], ["Bath towels", "Within par", true], ["Shampoo 30 ml", "Reorder in 4 days", true]];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "العد مقابل المستوى" : "Count against par"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        {rows.map(([label, value, on], index) => (
          <div key={label} className={styles.uiRow} data-on={on ? "1" : "0"} style={d(index + 1)}><span>{label}</span><em>{value}</em></div>
        ))}
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(5)}>
        <span className={styles.dot} />{ar ? "الفريق يراجع الفروق قبل أي تعديل" : "The team reviews variances before any adjustment"}
      </div>
    </div>
  );
}

function SupplierDemo({ ar }: { ar: boolean }) {
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "طلب وارد" : "Incoming request"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <div className={styles.uiRow} style={d(1)}><span>{ar ? "شراشف سرير، كينغ" : "Bed linen, king"}</span><em>120</em></div>
        <div className={styles.uiRow} style={d(2)}><span>{ar ? "منطقة التسليم" : "Delivery area"}</span><em>{ar ? "الغردقة" : "Hurghada"}</em></div>
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(4)}>
        <span className={styles.dot} />{ar ? "ردّك: أسعارك وشروطك" : "Your reply: your prices, your terms"}
      </div>
    </div>
  );
}

function FunderDemo({ ar }: { ar: boolean }) {
  const steps: [string, boolean][] = ar
    ? [["أمر الشراء", true], ["طلب التمويل", true], ["قرار الممول", false]]
    : [["Purchase order", true], ["Funding request", true], ["Funder decision", false]];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "سجل واحد للممول" : "One record for the funder"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <ol className={styles.route}>
          {steps.map(([s, on], k) => <li key={s} data-on={on ? "1" : "0"} style={d(1 + k)}><i /><span>{s}</span></li>)}
        </ol>
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(5)}>
        <span className={styles.dot} />{ar ? "القرار للممول. التمويل غير مضمون." : "The funder decides. Funding is never guaranteed."}
      </div>
    </div>
  );
}

function CarrierDemo({ ar }: { ar: boolean }) {
  const rows: [string, string][] = ar
    ? [["تكليف من الفندق", "فعال"], ["قبول الرحلة", "فعال"], ["رمز التسليم", "مخطط"]]
    : [["Assignment from the hotel", "Live"], ["Trip accepted", "Live"], ["Delivery code", "Planned"]];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "رحلة" : "Trip"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        {rows.map(([n, s], k) => (
          <div key={n} className={styles.uiRow} data-on={s === "Live" || s === "فعال" ? "1" : "0"} style={d(1 + k)}><span>{n}</span><em>{s}</em></div>
        ))}
      </div>
    </div>
  );
}

function CameraDemo({ ar }: { ar: boolean }) {
  const boxes: [string, string][] = ar
    ? [["مناشف", "a"], ["زيت زيتون", "b"], ["سكر", "c"]]
    : [["Towels", "a"], ["Olive oil", "b"], ["Sugar", "c"]];
  return (
    <div className={styles.stack}>
      <div className={styles.cam} style={d(0)} aria-hidden="true">
        <span className={styles.camCorner} data-c="tl" /><span className={styles.camCorner} data-c="tr" />
        <span className={styles.camCorner} data-c="bl" /><span className={styles.camCorner} data-c="br" />
        {boxes.map(([n, k]) => <span key={k} className={styles.camBox} data-k={k}><em>{n}</em></span>)}
      </div>
      <div className={styles.ui} style={d(2)}>
        <div className={styles.uiHead}><b>{ar ? "عدّ بالكاميرا" : "Camera count"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <div className={styles.uiRow} data-on="0" style={d(3)}><span>{ar ? "التعرف على الأصناف" : "Object recognition"}</span><em>{ar ? "مخطط" : "Planned"}</em></div>
      </div>
    </div>
  );
}

/* ---------- slides, hotel first, ordered by what gets a hotel to start ordering ---------- */

function RegistryDemo({ ar }: { ar: boolean }) {
  const cats = ar ? ["أغذية ومشروبات", "تدبير وغسيل", "مفروشات ومنسوجات", "أثاث وتجهيزات", "هندسة وصيانة"] : ["Food & Beverage", "Housekeeping", "Linen & Textile", "Furniture & Fixtures", "Engineering"];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "سجل الموردين" : "Supplier registry"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <div className={styles.search} style={d(1)}>{ar ? "ابحث عن مورد" : "Search suppliers"}</div>
        <div className={styles.chips}>
          {cats.map((c, k) => <span key={c} data-on={k === 2 ? "1" : "0"} style={d(2 + k)}>{c}</span>)}
        </div>
        {[0, 1, 2].map((k) => (
          <div key={k} className={styles.uiRow} data-on={k === 0 ? "1" : "0"} style={d(3 + k)}>
            <span className={styles.avatar}>{ar ? "م" : "S"}{k + 1}</span><span>{ar ? "مورد مدرج" : "Listed supplier"}</span><em>{cats[2]}</em>
          </div>
        ))}
      </div>
    </div>
  );
}

function QuoteDemo({ ar }: { ar: boolean }) {
  const rows: [string, number, boolean][] = ar
    ? [["المورد أ", 100, true], ["المورد ب", 108, false], ["المورد ج", 115, false]]
    : [["Supplier A", 100, true], ["Supplier B", 108, false], ["Supplier C", 115, false]];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>{ar ? "طلب عروض أسعار" : "Quote request"}</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <div className={styles.uiTitle}>{ar ? "شراشف سرير، كينغ · 120 قطعة" : "Bed linen, king · 120 pcs"}</div>
        <div className={styles.bars}>
          {rows.map(([n, v, low], k) => (
            <div key={n} style={d(1 + k)}><span>{n}</span><div className={styles.track}><b data-alt={low ? "0" : "1"} style={{ width: `${Math.round((v / 115) * 100)}%` }} /></div><em>{v}</em></div>
          ))}
        </div>
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(5)}>
        <span className={styles.dot} />{ar ? "الأقل سعرًا: المورد أ. أرقام مؤشرية توضيحية." : "Lowest: Supplier A. Index numbers, illustrative."}
      </div>
    </div>
  );
}

function ApprovalDemo({ ar }: { ar: boolean }) {
  const steps: [string, string, boolean][] = ar
    ? [["طلب من القسم", "المطبخ", true], ["موافقة المدير", "ضمن حد الصلاحية", true], ["أمر الشراء", "يُرسل للمورد", false]]
    : [["Request from department", "Kitchen", true], ["Manager approval", "Above the set limit", true], ["Purchase order", "Sent to the supplier", false]];
  return (
    <div className={styles.stack}>
      <div className={styles.ui} style={d(0)}>
        <div className={styles.uiHead}><b>PO-1042</b><i>{ar ? "توضيحي" : "Illustrative"}</i></div>
        <ol className={styles.route}>
          {steps.map(([a, c, on], k) => <li key={a} data-on={on ? "1" : "0"} style={d(1 + k)}><i /><span><b>{a}</b><small className={styles.sub}>{c}</small></span></li>)}
        </ol>
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(5)}>
        <span className={styles.dot} />{ar ? "الموافقة في مساحة العمل على الويب" : "Approval happens in the web workspace"}
      </div>
    </div>
  );
}

function SheetsDemo({ ar }: { ar: boolean }) {
  const docs: [string, number, boolean][] = ar
    ? [["أمر الشراء", 120, false], ["الاستلام", 118, true], ["الفاتورة", 120, false]]
    : [["Purchase order", 120, false], ["Receiving", 118, true], ["Invoice", 120, false]];
  return (
    <div className={styles.stack}>
      <div className={styles.docs}>
        {docs.map(([n, q, diff], k) => (
          <div key={n} className={styles.ui} data-alert={diff ? "1" : "0"} style={d(k)}>
            <small>{n}</small><strong className={styles.big}>{q}</strong>
            <div className={styles.track}><b data-alt={diff ? "1" : "0"} style={{ width: `${Math.round((q / 120) * 100)}%` }} /></div>
          </div>
        ))}
      </div>
      <div className={`${styles.ui} ${styles.uiNote}`} style={d(4)}>
        <span className={styles.dot} />{ar ? "فرق قطعتين مسجل عند الاستلام. فريقكم يقارن." : "2 pcs short, recorded at receiving. Your team compares."}
      </div>
    </div>
  );
}

/* ---------- graphic demos: drawn, 1 to 3 words per element ---------- */
const FG = "var(--fmark)"; const BG = "var(--s-float)"; const INK = "var(--on-f)"; const GOLD = "#A67C1E";
const tick = (x: number, y: number) => <g transform={`translate(${x} ${y})`}><circle r="10" fill={GOLD} /><path d="M-5 0 L-1.5 4 L5 -4" fill="none" stroke="#18181B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></g>;
const chip = (x: number, y: number, w: number, label: string) => <g transform={`translate(${x} ${y})`}><rect width={w} height="26" rx="13" fill={FG} /><text x={w / 2} y="18" textAnchor="middle" fontSize="13" fontWeight="700" fill={BG}>{label}</text></g>;

function Gfx({ children, label }: { children: ReactNode; label: string }) {
  return <div className={styles.stack}><div className={`${styles.ui} ${styles.gcard}`} style={d(0)}><svg className={styles.gfx} viewBox="0 0 360 250" role="img" aria-label={label}>{children}</svg></div></div>;
}

function RegistryGfx({ ar }: { ar: boolean }) {
  const letters = ["A", "B", "C", "D", "E", "F", "G", "H"];
  return (
    <Gfx label={ar ? "سجل الموردين" : "Supplier registry"}>
      <rect x="8" y="8" width="344" height="46" rx="12" fill="none" stroke={FG} strokeWidth="2.5" />
      <circle cx="36" cy="30" r="9" fill="none" stroke={FG} strokeWidth="3" /><path d="M43 37 L52 46" stroke={FG} strokeWidth="3" strokeLinecap="round" />
      <rect x="66" y="27" width="150" height="6" rx="3" fill={INK} opacity=".35" />
      {chip(250, 18, 90, ar ? "مدرج" : "Listed")}
      {letters.map((l, i) => { const cx = 52 + (i % 4) * 85; const cy = 112 + Math.floor(i / 4) * 82; return <g key={l}><circle cx={cx} cy={cy} r="29" fill={FG} opacity={i < 6 ? 1 : .35} /><text x={cx} y={cy + 8} textAnchor="middle" fontSize="24" fontWeight="700" fill={BG}>{l}</text>{i < 6 && tick(cx + 22, cy - 22)}</g>; })}
    </Gfx>
  );
}

function QuoteGfx({ ar }: { ar: boolean }) {
  const bars: [string, number, number][] = [["A", 100, 150], ["B", 108, 162], ["C", 115, 172]];
  return (
    <Gfx label={ar ? "مقارنة عروض الأسعار" : "Quote comparison"}>
      <line x1="10" y1="212" x2="350" y2="212" stroke={INK} opacity=".35" strokeWidth="2" />
      {bars.map(([l, v, h], i) => { const x = 28 + i * 112; return <g key={l}>
        <rect x={x} y={212 - h} width="84" height={h} rx="8" fill={i === 0 ? FG : INK} opacity={i === 0 ? 1 : .35} />
        <text x={x + 42} y={212 - h + 40} textAnchor="middle" fontSize="34" fontWeight="700" fill={i === 0 ? BG : INK}>{v}</text>
        <circle cx={x + 42} cy="233" r="12" fill={FG} /><text x={x + 42} y="238" textAnchor="middle" fontSize="13" fontWeight="700" fill={BG}>{l}</text></g>; })}
      {chip(28, 8, 96, ar ? "الأقل" : "Lowest")}
    </Gfx>
  );
}

function ApprovalGfx({ ar }: { ar: boolean }) {
  const node = (cx: number, glyph: ReactNode, ring: boolean) => <g key={cx}><circle cx={cx} cy="100" r="46" fill={ring ? FG : "none"} stroke={FG} strokeWidth="3" />{glyph}{ring && <circle cx={cx} cy="100" r="56" fill="none" stroke={GOLD} strokeWidth="3" strokeDasharray="4 6" />}</g>;
  const person = (c: string) => <g fill="none" stroke={c} strokeWidth="3.5" strokeLinecap="round"><circle cx="64" cy="88" r="11" /><path d="M42 124 C42 104 86 104 86 124" /></g>;
  return (
    <Gfx label={ar ? "الموافقة" : "Approval"}>
      <path d="M110 100 H134 M226 100 H250" stroke={FG} strokeWidth="3" strokeDasharray="5 6" />
      {node(64, person(FG), false)}
      {node(180, <g fill="none" stroke={BG} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M180 72 L206 82 V104 C206 120 194 130 180 136 C166 130 154 120 154 104 V82 Z" /><path d="M168 104 L177 113 L194 92" /></g>, true)}
      {node(296, <g fill="none" stroke={FG} strokeWidth="3.5" strokeLinejoin="round"><path d="M278 76 H306 L314 84 V124 H278 Z" /><path d="M285 96 H306 M285 106 H306 M285 116 H298" strokeLinecap="round" /></g>, false)}
      <rect x="20" y="190" width="320" height="10" rx="5" fill={INK} opacity=".2" /><rect x="20" y="190" width="200" height="10" rx="5" fill={FG} />
      <circle cx="220" cy="195" r="11" fill={GOLD} />
      {chip(20, 214, 80, ar ? "الحد" : "Limit")}{chip(250, 214, 90, ar ? "معتمد" : "Approved")}
    </Gfx>
  );
}

function SheetsGfx({ ar }: { ar: boolean }) {
  const sheets: [number, boolean][] = [[120, false], [118, true], [120, false]];
  return (
    <Gfx label={ar ? "ثلاث مستندات" : "Three sheets"}>
      {sheets.map(([n, diff], i) => { const x = 14 + i * 116; return <g key={i}>
        <path d={`M${x} 14 H${x + 74} L${x + 100} 40 V170 H${x} Z`} fill="none" stroke={diff ? GOLD : FG} strokeWidth={diff ? 4 : 3} strokeLinejoin="round" />
        <path d={`M${x + 74} 14 V40 H${x + 100}`} fill="none" stroke={diff ? GOLD : FG} strokeWidth="3" />
        {[62, 82, 102, 122].map((y, k) => <rect key={y} x={x + 14} y={y} width={k === 3 ? 40 : 72} height="7" rx="3.5" fill={INK} opacity={diff && k === 3 ? .9 : .3} />)}
        <text x={x + 50} y="214" textAnchor="middle" fontSize="40" fontWeight="700" fill={INK}>{n}</text>
        {diff ? <g>{chip(x + 22, 138, 56, "-2")}</g> : tick(x + 50, 150)}</g>; })}
    </Gfx>
  );
}

function TermsGfx({ ar }: { ar: boolean }) {
  const ds: [string, number, string][] = [["A", 30, "30"], ["B", 0, ar ? "مسبق" : "Prepaid"], ["C", 45, "45"]];
  const R = 42, C2 = 2 * Math.PI * R;
  return (
    <Gfx label={ar ? "أيام الائتمان" : "Credit days"}>
      {ds.map(([l, v, txt], i) => { const cx = 62 + i * 118; const cy = 100; return <g key={l}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={INK} opacity=".18" strokeWidth="14" />
        {v > 0 ? <circle cx={cx} cy={cy} r={R} fill="none" stroke={i === 0 ? FG : INK} opacity={i === 0 ? 1 : .5} strokeWidth="14" strokeLinecap="round" strokeDasharray={`${(v / 60) * C2} ${C2}`} transform={`rotate(-90 ${cx} ${cy})`} /> : <circle cx={cx} cy={cy} r={R} fill="none" stroke={GOLD} strokeWidth="4" strokeDasharray="5 7" />}
        <text x={cx} y={cy + (v > 0 ? 12 : 6)} textAnchor="middle" fontSize={v > 0 ? 34 : 18} fontWeight="700" fill={INK}>{txt}</text>
        <circle cx={cx} cy="188" r="14" fill={FG} /><text x={cx} y="193" textAnchor="middle" fontSize="14" fontWeight="700" fill={BG}>{l}</text></g>; })}
      {chip(130, 218, 100, ar ? "يوم" : "Days")}
    </Gfx>
  );
}

function SplitGfx({ ar }: { ar: boolean }) {
  const seg: [string, number, number, number][] = [["A", 55, 0, 1], ["B", 30, 55, .5], ["C", 15, 85, .25]];
  const W = 320;
  return (
    <Gfx label={ar ? "توزيع الطلب" : "Order split"}>
      <g fill="none" stroke={FG} strokeWidth="3" strokeLinejoin="round"><path d="M160 10 H190 L200 20 V60 H160 Z" /><path d="M168 30 H192 M168 40 H192 M168 50 H182" strokeLinecap="round" /></g>
      {seg.map(([l, v, st], i) => { const x = 20 + (st / 100) * W; const w = (v / 100) * W; const mid = x + w / 2; return <g key={l}>
        <path d={`M180 62 C180 90 ${mid} 80 ${mid} 112`} fill="none" stroke={FG} strokeWidth="2.5" strokeDasharray="4 5" />
        <rect x={x + 1.5} y="112" width={w - 3} height="64" rx="8" fill={i === 0 ? FG : INK} opacity={i === 0 ? 1 : i === 1 ? .5 : .3} />
        <text x={mid} y="152" textAnchor="middle" fontSize={v > 20 ? 28 : 20} fontWeight="700" fill={i === 0 ? BG : INK}>{v}%</text>
        <circle cx={mid} cy="206" r="14" fill={FG} /><text x={mid} y="211" textAnchor="middle" fontSize="14" fontWeight="700" fill={BG}>{l}</text></g>; })}
    </Gfx>
  );
}

function DeliveryGfx({ ar }: { ar: boolean }) {
  const nodes = [50, 140, 230, 316];
  return (
    <Gfx label={ar ? "مسار الشحنة" : "Shipment route"}>
      <path d="M50 150 H230" stroke={FG} strokeWidth="4" /><path d="M230 150 H316" stroke={FG} strokeWidth="4" strokeDasharray="5 7" />
      {nodes.map((x, i) => <circle key={x} cx={x} cy="150" r="14" fill={i < 3 ? FG : "none"} stroke={FG} strokeWidth="3" />)}
      {tick(316, 150)}
      <g fill="none" stroke={FG} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round"><path d="M30 70 L50 58 L70 70 V100 H30 Z" /><path d="M42 100 V84 H58 V100" /></g>
      <g transform="translate(100 56)" fill="none" stroke={FG} strokeWidth="3.5" strokeLinejoin="round"><path d="M0 8 H52 V50 H0 Z" /><path d="M52 22 H72 L84 36 V50 H52" /><circle cx="16" cy="54" r="8" fill={BG} /><circle cx="68" cy="54" r="8" fill={BG} /></g>
      <g fill="none" stroke={FG} strokeWidth="3.5" strokeLinejoin="round"><path d="M206 100 V62 H254 V100 Z" /><path d="M216 76 H224 M236 76 H244 M216 88 H224 M236 88 H244" strokeLinecap="round" /></g>
      <g transform="translate(262 196)" fill="none" stroke={GOLD} strokeWidth="4" strokeLinecap="round"><rect x="-38" y="-10" width="38" height="20" rx="10" /><rect x="-8" y="-10" width="38" height="20" rx="10" /></g>
      <g transform="translate(60 196)"><path d="M0 -12 V8" stroke={FG} strokeWidth="4" strokeLinecap="round" /><circle cy="16" r="3" fill={FG} /></g>
      {chip(100, 184, 78, ar ? "عيب" : "Defect")}
    </Gfx>
  );
}

function VerifiedGfx({ ar }: { ar: boolean }) {
  const cols: [string, number][] = [["A", 0], ["B", 1], ["C", 2]];
  return (
    <Gfx label={ar ? "توثيق الموردين" : "Supplier review"}>
      {cols.map(([l, k]) => { const cx = 62 + k * 118; return <g key={l}>
        <circle cx={cx} cy="82" r="44" fill={k === 0 ? FG : "none"} stroke={FG} strokeWidth="3.5" strokeDasharray={k === 2 ? "6 8" : undefined} opacity={k === 2 ? .55 : 1} />
        <text x={cx} y="94" textAnchor="middle" fontSize="38" fontWeight="700" fill={k === 0 ? BG : INK} opacity={k === 2 ? .55 : 1}>{l}</text>
        {k === 0 && tick(cx + 32, 48)}
        {k === 1 && <g transform={`translate(${cx + 32} 48)`}><circle r="12" fill={GOLD} /><path d="M0 -6 V0 L5 3" fill="none" stroke="#18181B" strokeWidth="2.4" strokeLinecap="round" /></g>}
        {k === 2 && <g transform={`translate(${cx + 32} 48)`}><circle r="12" fill={INK} opacity=".5" /><rect x="-5" y="-1" width="10" height="8" rx="1.5" fill={BG} /><path d="M-3 -1 V-4 A3 3 0 0 1 3 -4 V-1" fill="none" stroke={BG} strokeWidth="2" /></g>}
        <rect x={cx - 40} y="150" width="80" height="8" rx="4" fill={INK} opacity=".2" /><rect x={cx - 40} y="150" width={k === 0 ? 80 : k === 1 ? 44 : 0} height="8" rx="4" fill={k === 0 ? FG : GOLD} /></g>; })}
      <g fill="none" stroke={FG} strokeWidth="3" strokeLinecap="round"><path d="M40 204 H320" strokeDasharray="4 7" /></g>
      {chip(130, 214, 100, ar ? "مراجعة" : "Review")}
    </Gfx>
  );
}

const HOTELS: Copy = ["Hotels", "الفنادق"];
function Shot({ src, alt, crop }: { src: string; alt: string; crop?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={styles.shot} data-crop={crop ? "1" : undefined} src={src} alt={alt} loading="lazy" />;
}

type Call = { x: number; t: Copy };
function Proof({ src, alt, calls, flow, tall }: { src: string; alt: string; calls: Call[]; flow?: [Copy, Copy]; tall?: boolean }) {
  const { isArabic: ar } = useLanguage();
  return (
    <div className={styles.proof} data-tall={tall ? "1" : undefined}>
      {flow && <span className={styles.flow} aria-hidden="true"><b>{t(flow[0], ar)}</b><b>{t(flow[1], ar)}</b></span>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.proofImg} src={src} alt={alt} loading="lazy" />
      <div className={styles.calls}>
        {calls.map((c, k) => <span key={c.x} className={styles.call} style={{ left: c.x + "%", ["--k" as string]: k }}><i aria-hidden="true" />{t(c.t, ar)}</span>)}
      </div>
    </div>
  );
}

type Fr = { src: string; cap: Copy };
function Film({ frames, alt }: { frames: Fr[]; alt: string }) {
  const { isArabic: ar } = useLanguage();
  const n = frames.length;
  return (
    <div className={styles.proof}>
      <div className={styles.film} data-n={n}>
        {frames.map((f, k) => (
          <figure key={f.src} className={styles.fr} style={{ animationDelay: (k * 2.8) + "s", animationDuration: (n * 2.8) + "s" }}>
            <figcaption className={styles.step}><b>{k + 1}</b>{t(f.cap, ar)}</figcaption>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.proofImg} src={f.src} alt={k === 0 ? alt : ""} loading="lazy" />
          </figure>
        ))}
      </div>
    </div>
  );
}

const SLIDES: Slide[] = [
  {
    id: "autopilot", audience: HOTELS, status: "Partial",
    title: ["Put repeat procurement on a controlled autopilot", "ضع المشتريات المتكررة على مسار تلقائي منضبط"],
    line: ["Suggested quantities become a draft request; an authorized manager still approves every order.", "تتحول الكميات المقترحة إلى طلب مسودة؛ ويظل المدير المخول معتمد كل طلب."],
    points: [["Draft repeat orders from recorded history", "صياغة الطلبات المتكررة من السجل"], ["Approval limits remain in force", "تظل حدود الاعتماد سارية"], ["No automatic award or purchase", "لا ترسية أو شراء تلقائي"]],
    cta: { label: ["See the platform", "شاهد المنصة"], href: "/platform" },
    rail: [["Suggest", "اقترح"], ["Review", "راجع"], ["Approve", "اعتمد"]],
    demo: (ar) => <ApprovalDemo ar={ar} />, caption: ["Illustrative scenario. Partial capability. Demo data.", "سيناريو توضيحي. قدرة جزئية. بيانات تجريبية."],
  },
  {
    id: "multi-property", audience: HOTELS, status: "Testing",
    title: ["Order for every property without losing local control", "اطلب لكل عقار دون فقدان التحكم المحلي"],
    line: ["Consolidate a buying window across Cairo, Hurghada and Sharm while each property keeps its quantities and approvals.", "وحّد نافذة الشراء عبر القاهرة والغردقة وشرم مع احتفاظ كل عقار بكمياته واعتماداته."],
    points: [["One group view", "عرض واحد للمجموعة"], ["Property-level quantities", "كميات على مستوى العقار"], ["Local approval ownership", "ملكية اعتماد محلية"]],
    cta: { label: ["For hotel groups", "لمجموعات الفنادق"], href: "/solutions/hotels" },
    rail: [["Combine", "اجمع"], ["Allocate", "وزع"], ["Approve", "اعتمد"]],
    demo: (ar) => <MultiPropertyDemo ar={ar} />, caption: ["Illustrative scenario. In testing. Demo data.", "سيناريو توضيحي. قيد الاختبار. بيانات تجريبية."],
  },
  {
    id: "solver", audience: HOTELS, status: "Testing",
    title: ["Let Solver frame the decision—not make it for you", "دع Solver يصوغ القرار دون أن يتخذه نيابة عنك"],
    line: ["Compare a supplier-neutral plan with the department budget, constraints and risk buffer before an authorized person decides.", "قارن خطة محايدة للموردين بميزانية القسم والقيود وهامش المخاطر قبل قرار صاحب الصلاحية."],
    points: [["Budget and capacity constraints", "قيود الميزانية والطاقة"], ["Supplier-neutral recommendation", "توصية محايدة للمورد"], ["Human approval is required", "الاعتماد البشري مطلوب"]],
    cta: { label: ["How decisions work", "كيف تعمل القرارات"], href: "/platform" },
    rail: [["Frame", "حدد"], ["Compare", "قارن"], ["Decide", "قرر"]],
    demo: (ar) => <SolverBudgetDemo ar={ar} />, caption: ["Illustrative scenario. Solver is recommend-only. Demo data.", "سيناريو توضيحي. Solver للتوصية فقط. بيانات تجريبية."],
  },
  {
    id: "pre-spend", audience: HOTELS, status: "Partial",
    title: ["Find avoidable cost before the purchase is committed", "اكتشف التكلفة القابلة للتجنب قبل الالتزام بالشراء"],
    line: ["Place the proposed line beside the recorded contract and last-paid references before approval.", "ضع البند المقترح بجوار العقد المسجل ومرجع آخر سعر مدفوع قبل الاعتماد."],
    points: [["Contract-rate reference", "مرجع سعر العقد"], ["Last-paid comparison", "مقارنة آخر سعر مدفوع"], ["Evidence before approval", "دليل قبل الاعتماد"]],
    cta: { label: ["Explore hotel workflows", "استكشف مسارات الفنادق"], href: "/solutions/hotels" },
    rail: [["Check", "افحص"], ["Explain", "فسر"], ["Approve", "اعتمد"]],
    demo: (ar) => <SavingsDemo ar={ar} />, caption: ["Illustrative scenario. Index values only; no savings promise.", "سيناريو توضيحي. قيم مؤشرية فقط؛ دون وعد بالتوفير."],
  },
  {
    id: "inventory", audience: HOTELS, status: "Partial",
    title: ["Turn counts into inventory and waste control", "حوّل الجرد إلى ضبط للمخزون والهدر"],
    line: ["Compare observed quantities with the operating level, surface a variance and review it before any stock adjustment.", "قارن الكميات المرصودة بمستوى التشغيل، وأظهر الفرق وراجعه قبل أي تعديل للمخزون."],
    points: [["Physical count evidence", "دليل الجرد الفعلي"], ["Par-level and reorder visibility", "رؤية مستوى التشغيل وإعادة الطلب"], ["Human-reviewed variances", "فروق يراجعها الفريق"]],
    cta: { label: ["See the platform", "شاهد المنصة"], href: "/platform" },
    rail: [["Count", "عد"], ["Compare", "قارن"], ["Review", "راجع"]],
    demo: (ar) => <InventoryDemo ar={ar} />, caption: ["Illustrative scenario. Partial capability. Demo data.", "سيناريو توضيحي. قدرة جزئية. بيانات تجريبية."],
  },
  {
    id: "hovin", audience: HOTELS, status: "Partial",
    title: ["Receive at the dock with HOVIN", "استلم عند الرصيف باستخدام HOVIN"],
    line: ["The receiving team records accepted units and discrepancies against the approved order from the mobile companion.", "يسجل فريق الاستلام الوحدات المقبولة والفروق مقابل الطلب المعتمد من رفيق الهاتف."],
    points: [["Order-linked receiving", "استلام مرتبط بالطلب"], ["Accepted quantity and discrepancy", "الكمية المقبولة والفرق"], ["Evidence stays on the record", "يبقى الدليل في السجل"]],
    cta: { label: ["About HOVIN", "عن HOVIN"], href: "/hovin" },
    rail: [["Receive", "استلم"], ["Compare", "قارن"], ["Record", "سجل"]],
    demo: (ar) => <SheetsDemo ar={ar} />, caption: ["Illustrative scenario. HOVIN is partial. Demo data.", "سيناريو توضيحي. HOVIN بقدرة جزئية. بيانات تجريبية."],
  },
  {
    id: "accounting", audience: HOTELS, status: "Planned",
    title: ["Hand accounting and audit one traceable record", "سلّم المحاسبة والتدقيق سجلًا واحدًا قابلًا للتتبع"],
    line: ["Carry the order, receiving evidence, cost code and invoice reference into an export now and connected systems later.", "انقل الطلب ودليل الاستلام ورمز التكلفة ومرجع الفاتورة إلى تصدير الآن وأنظمة مترابطة لاحقًا."],
    points: [["Accounting-ready export", "تصدير جاهز للمحاسبة"], ["Order-to-receipt audit trail", "مسار تدقيق من الطلب إلى الاستلام"], ["Connected accounting is planned", "الربط المحاسبي مخطط"]],
    cta: { label: ["See the platform", "شاهد المنصة"], href: "/platform" },
    rail: [["Record", "سجل"], ["Reconcile", "طابق"], ["Export", "صدر"]],
    demo: (ar) => <AccountingDemo ar={ar} />, caption: ["Illustrative scenario. Direct accounting connection is planned.", "سيناريو توضيحي. الربط المباشر بالمحاسبة مخطط."],
  },
  {
    id: "cash-flow", audience: HOTELS, status: "Partial",
    title: ["Manage cash-flow choices without hiding who decides", "أدر خيارات التدفق النقدي دون إخفاء صاحب القرار"],
    line: ["Keep payment terms beside the purchase record and route an eligible funding request to an external funder when needed.", "احتفظ بشروط الدفع بجوار سجل الشراء ووجّه طلب تمويل مؤهل إلى ممول خارجي عند الحاجة."],
    points: [["Terms visible at decision time", "الشروط ظاهرة وقت القرار"], ["External funder controls approval", "الممول الخارجي يتحكم في الاعتماد"], ["Funding is never guaranteed", "التمويل غير مضمون"]],
    cta: { label: ["Funding pathway", "مسار التمويل"], href: "/solutions/funders" },
    rail: [["Terms", "شروط"], ["Request", "اطلب"], ["Decision", "قرار"]],
    demo: (ar) => <FunderDemo ar={ar} />, caption: ["Illustrative scenario. External terms and approval apply.", "سيناريو توضيحي. تسري شروط وموافقة الجهة الخارجية."],
  },
];

const SAT: Record<string, [Copy, Copy]> = {
  registry: [["By category", "حسب الفئة"], ["One place", "مكان واحد"]],
  quotes: [["3 replies", "3 ردود"], ["Side by side", "جنبًا إلى جنب"]],
  approval: [["Web only", "على الويب فقط"], ["Per role", "لكل دور"]],
  sheets: [["Receiving", "الاستلام"], ["Team compares", "الفريق يقارن"]],
  terms: [["Net 30", "30 يومًا"], ["Prepaid flagged", "المسبق مُعلَّم"]],
  split: [["Suggested", "مقترح"], ["You confirm", "أنت تؤكد"]],
  delivery: [["Evidence link", "رابط الإثبات"], ["Defects logged", "العيوب مسجلة"]],
  verified: [["Reviewed first", "تُراجع أولًا"], ["Held back", "محجوب"]],
};
const LINES = <svg className={styles.lines} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M8 50 C 30 8, 60 6, 90 12" /><path d="M8 50 C 30 92, 60 94, 90 88" /></svg>;

/* ---------- card ---------- */


function Card({ slide, index, ar }: { slide: Slide; index: number; ar: boolean }) {
  const ref = useRef<HTMLElement | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") { setSeen(true); return; }
    const io = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(node);
    return () => io.disconnect();
  }, []);
  return (
    <article ref={ref} data-card="1" className={styles.card} data-slide="1" data-in={seen ? "1" : "0"} style={{ ["--n" as string]: index }}>
      <div className={styles.left}>
        <div className={styles.pills}>
          <span className={styles.chapter}>{String(index + 1).padStart(2, "0")} / {String(SLIDES.length).padStart(2, "0")}</span>
          <span className={styles.audience}>{t(slide.audience, ar)}</span>
          <span className={styles.status} data-status={slide.status}>{ar ? (slide.status === "Live" ? "فعال" : slide.status === "Partial" ? "جزئي" : slide.status === "Testing" ? "قيد الاختبار" : "مخطط") : slide.status}</span>
        </div>
        <h3>{t(slide.title, ar)}</h3>
        <p>{t(slide.line, ar)}</p>
        <ul>{slide.points.map((p) => <li key={p[0]}>{t(p, ar)}</li>)}</ul>
        <Link className={styles.btn} href={slide.cta.href}>{t(slide.cta.label, ar)}<span aria-hidden="true">{ar ? "←" : "→"}</span></Link>
      </div>
      <div className={styles.panel}>
        <ol className={styles.rail} aria-hidden="true">
          {slide.rail.map((r, k) => <li key={r[0]} style={d(k)}><i>{k + 1}</i><span>{t(r, ar)}</span></li>)}
        </ol>
        {LINES}
        <div className={styles.demo}>{slide.demo(ar)}</div>
        {SAT[slide.id] && <><span className={styles.sat} data-p="1">{t(SAT[slide.id][0], ar)}</span><span className={styles.sat} data-p="2">{t(SAT[slide.id][1], ar)}</span></>}
        <small className={styles.cap}>{t(slide.caption, ar)}</small>
      </div>
    </article>
  );
}

export function HomeAdvantages() {
  const { isArabic: ar } = useLanguage();
  const wrap = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const root = wrap.current;
    if (!root) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-card]"));
    let raf = 0;
    const update = () => {
      raf = 0;
      const wide = window.matchMedia("(min-width: 861px)").matches;
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        let p = 0;
        if (wide && next) {
          const gap = next.getBoundingClientRect().top - card.getBoundingClientRect().top;
          p = Math.min(1, Math.max(0, 1 - gap / card.offsetHeight));
        }
        card.style.setProperty("--p", p.toFixed(3));
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return (
    <section className={styles.section} aria-labelledby="home-advantages-title">
      <div className={styles.intro}>
        <p className={styles.kicker}>{ar ? "قصة منتج واحدة" : "ONE PRODUCT STORY"}</p>
        <h2 id="home-advantages-title">{ar ? "من أول احتياج إلى صورة التدفق النقدي" : "From first need to cash-flow view"}</h2>
        <p>{ar ? "ثمانية فصول في مسار شراء فندقي واحد. كل مثال توضيحي وموسوم بحالته." : "Eight chapters in one hotel purchasing path. Every example is illustrative and marked with its status."}</p>
      </div>
      <div className={styles.stackWrap} ref={wrap}>
        {SLIDES.map((slide, index) => <Card key={slide.id} slide={slide} index={index} ar={ar} />)}
      </div>
    </section>
  );
}
