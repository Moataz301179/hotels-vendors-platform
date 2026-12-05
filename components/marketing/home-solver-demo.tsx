"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useLanguage } from "@/lib/i18n/language-context";
import { SOLVER_DEMO_RUN } from "./solver-demo-run";
import { SOLVER_DEMO_COMPETITION, COMPETITION_REASONS } from "./solver-demo-competition";
import styles from "./home-solver-demo.module.css";

const egp = (value: string | number) => {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? `EGP ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : String(value);
};
const piastres = (value: number) => `${value.toLocaleString("en-US")} piastres`;
const SUPPLIER_LETTERS_EN = ["A", "B", "C", "D", "E", "F"];
const SUPPLIER_LETTERS_AR = ["أ", "ب", "ج", "د", "هـ", "و"];

const LAST = 2;

export function HomeSolverDemo() {
  const { isArabic: ar } = useLanguage();
  const still = !!useReducedMotion();
  const [view, setView] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, { once: true, amount: 0.3 });
  const played = still || inView;
  const run = SOLVER_DEMO_RUN;

  const supplierLabel = (ref: string) => {
    const i = run.suppliers.findIndex((s) => s.supplierRef === ref);
    const letter = (ar ? SUPPLIER_LETTERS_AR : SUPPLIER_LETTERS_EN)[i] ?? String(i + 1);
    return ar ? `المورد ${letter}` : `Supplier ${letter}`;
  };

  const labels = ar
    ? ["الطلب والمنافسة والقرار", "كل صنف يُغلق عند حدّه الأدنى", "شهادة المحرّك وملاحظته"]
    : ["The request, the competition, the plan", "Every item closes at its par level", "The engine's certificate and its note"];
  const announce = ar ? `حالة ${view + 1} من ${LAST + 1}: ${labels[view]}` : `State ${view + 1} of ${LAST + 1}: ${labels[view]}`;

  const awardedBySku = new Map<string, { qty: number }>();
  for (const line of run.allocation) {
    const prev = awardedBySku.get(line.sku) ?? { qty: 0 };
    awardedBySku.set(line.sku, { qty: prev.qty + line.qty });
  }

  const supplierFees = new Map<string, { fee: number; items: number }>();
  for (const item of SOLVER_DEMO_COMPETITION) {
    const seen = new Set<string>();
    for (const offer of item.offers) {
      if (seen.has(offer.supplier)) continue;
      seen.add(offer.supplier);
      const prev = supplierFees.get(offer.supplier) ?? { fee: offer.deliveryFee, items: 0 };
      supplierFees.set(offer.supplier, { fee: offer.deliveryFee, items: prev.items + 1 });
    }
  }
  const feeSuppliers = new Set<string>();
  for (const item of SOLVER_DEMO_COMPETITION) {
    for (const offer of item.offers) {
      if (offer.won || offer.reason === "delivery_fee") feeSuppliers.add(offer.supplier);
    }
  }
  const feeNote = [...supplierFees.entries()]
    .filter(([supplier, v]) => v.fee > 0 && feeSuppliers.has(supplier))
    .map(([supplier, v]) =>
      ar
        ? `${supplierLabel(supplier)}: ${egp(v.fee)} مرة واحدة على ${v.items} أصناف`
        : `${supplierLabel(supplier)}: one delivery fee of ${egp(v.fee)} across ${v.items} items`,
    )
    .join(" · ");

  const advance = () => setView((v) => (v < LAST ? v + 1 : v));

  return (
    <section className={styles.section} aria-labelledby="solver-demo-title">
      <div className={styles.shell}>
        <div className={styles.head}>
          <span className={styles.badge}>{ar ? "عرض توضيحي محاكى" : "Simulated demo"}</span>
          <h2 id="solver-demo-title">{ar ? "قرار واحد، مُثبت." : "One decision, proven."}</h2>
          <p className={styles.lede}>
            {ar
              ? "عرض توضيحي محاكى: المدخلات سيناريو مولّد، وليست بيانات فندق حقيقي، والأسماء هنا أسماء أصناف عامة لا كتالوج حقيقي. الأرقام من تشغيل واحد مسجّل للمحرّك."
              : "Simulated demo: the input is a seeded scenario, not a real hotel\u2019s data, and the item names here are plain product names, not a real catalogue. The numbers come from one recorded run of the engine."}
          </p>
        </div>

        <p aria-live="polite" className={styles.srOnly}>{announce}</p>

        <div
          ref={stageRef}
          className={styles.composition}
          data-view={view}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a,button")) return;
            advance();
          }}
        >
          <div className={styles.stageHead}>
            <span className={styles.stageLabel}>{labels[view]}</span>
            <span className={styles.stageStep}>{view + 1}/{LAST + 1}</span>
          </div>

          <div className={styles.grid}>
            {/* The request */}
            <div className={styles.zone}>
              <p className={styles.zoneLabel}>{ar ? "الطلب" : "The request"}</p>
              <div className={`${styles.reqHead} ${styles.reqGrid}`}>
                <span>{ar ? "الصنف" : "Item"}</span>
                <span>{ar ? "الطلب" : "Demand"}</span>
                <span>{ar ? "الرصيد" : "Opening"}</span>
                <span>{ar ? "الحد الأدنى" : "Par"}</span>
              </div>
              {run.request.map((row) => (
                <div className={`${styles.reqRow} ${styles.reqGrid}`} key={row.sku}>
                  <span className={styles.itemName}>
                    <b>{ar ? row.nameAr : row.nameEn}</b>
                    <small>{row.sku}</small>
                  </span>
                  <span>{row.demandTotal}</span>
                  <span>{row.opening}</span>
                  <span>{row.parMin}</span>
                </div>
              ))}
              <p className={styles.zoneFoot}>
                {ar
                  ? `سقف الميزانية: ${run.budgets.map((b) => `${b.category} ${Number(b.capEgp).toLocaleString("en-US")} جنيه`).join(" · ")}`
                  : `Budget cap: ${run.budgets.map((b) => `${b.category} EGP ${Number(b.capEgp).toLocaleString("en-US")}`).join(" · ")}`}
              </p>
            </div>

            {/* The competition, item by item */}
            <div className={styles.zone}>
              <p className={styles.zoneLabel}>{ar ? "المنافسة، صنفًا بصنف" : "The competition, item by item"}</p>
              <div className={styles.compList}>
                {SOLVER_DEMO_COMPETITION.map((item, i) => {
                  const named = run.request.find((row) => row.sku === item.sku);
                  return (
                  <motion.div
                    key={item.sku}
                    className={styles.compItem}
                    initial={still ? false : { opacity: 0, y: 10 }}
                    animate={played ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                    transition={{ duration: 0.25, delay: 0.03 * i, ease: "easeOut" }}
                  >
                    <div className={styles.compHead}>
                      <b>{ar ? named?.nameAr ?? item.nameAr : named?.nameEn ?? item.nameEn}</b>
                      <small>{item.qty} × {egp(item.unit)} = {egp(item.lineTotal)}</small>
                    </div>
                    {item.offers.map((offer) => (
                      <div
                        key={`${item.sku}-${offer.supplier}`}
                        className={`${styles.compOffer} ${offer.won ? styles.compWon : styles.compOut}`}
                      >
                        <span>{supplierLabel(offer.supplier)}</span>
                        <span className={styles.num}>{offer.unit === null ? "\u2014" : egp(offer.unit)}</span>
                        <span>
                          {offer.won
                            ? ar ? "أُرسي" : "won"
                            : offer.reason
                              ? COMPETITION_REASONS[offer.reason][ar ? "ar" : "en"]
                              : ar ? "أعلى سعرًا عند نفس الكمية" : "higher price at the same quantity"}
                        </span>
                      </div>
                    ))}
                  </motion.div>
                  );
                })}
              </div>
              <p className={styles.zoneFoot}>
                {ar
                  ? "سعر الوحدة عند الشريحة التي بلغتها الكمية المُرساة لكل عرض."
                  : "Unit price at the tier each offer reaches for the awarded quantity."}
              </p>
              <p className={styles.zoneFoot}>{feeNote}</p>
              <p className={styles.zoneFoot}>
                {ar
                  ? "أسماء الموردين مُخفاة في هذا العرض، وفق نموذج طلب العرض المُخفى."
                  : "Supplier names are masked in this view, as in the masked RFQ model."}
              </p>
            </div>

            {/* The outcome */}
            <div className={styles.zone}>
              <p className={styles.zoneLabel}>{ar ? "خطة واحدة" : "One plan"}</p>
              <div className={`${styles.awardHead} ${styles.awardGrid}`}>
                <span>{ar ? "الصنف" : "Item"}</span>
                <span>{ar ? "الكمية" : "Qty"}</span>
                <span>{ar ? "سعر الوحدة" : "Unit"}</span>
                <span>{ar ? "إجمالي البند" : "Line total"}</span>
              </div>
              <div className={styles.awards}>
                {run.allocation.map((line, i) => (
                  <motion.div
                    key={`${line.sku}-${line.supplier_ref}`}
                    className={`${styles.award} ${styles.awardGrid}`}
                    initial={still ? false : { opacity: 0, x: -12 }}
                    animate={played ? { opacity: 1, x: 0 } : { opacity: 0, x: -12 }}
                    transition={{ duration: 0.28, delay: 0.22 + i * 0.05, ease: "easeOut" }}
                  >
                    <span className={styles.itemName}>
                      <b>{ar ? line.nameAr : line.nameEn}</b>
                      <small>{line.sku} · {supplierLabel(line.supplier_ref)}</small>
                    </span>
                    <span className={styles.num}>{line.qty}</span>
                    <span className={styles.num}>{egp(line.unit_price_egp)}</span>
                    <span className={styles.num}>{egp(line.line_total_egp)}</span>
                  </motion.div>
                ))}
              </div>
              <p className={styles.zoneFoot}>
                {ar
                  ? "كل صنف يُطلب ليصل إلى حدّه الأدنى بالضبط، ولا يزيد."
                  : "Every item is ordered to land exactly on its par floor, no more."}
              </p>
              <motion.div
                className={styles.stamp}
                style={{ borderRadius: "50%", width: 96, height: 96 }}
                initial={still ? false : { opacity: 0, scale: 1.6, rotate: -14 }}
                animate={played ? { opacity: 1, scale: 1, rotate: -6 } : { opacity: 0, scale: 1.6, rotate: -14 }}
                transition={{ type: "spring", stiffness: 200, damping: 18, delay: 0.72 }}
                aria-hidden="true"
              >
                <span>{run.certificate.verdict}</span>
                <small>{ar ? "فجوة" : "gap"} {run.certificate.gap}</small>
              </motion.div>
            </div>
          </div>

          {view >= 1 ? (
            <motion.div
              className={styles.recon}
              initial={still ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <p className={styles.zoneLabel}>{ar ? "الرصيد + المشترى = الطلب + الحد الأدنى" : "Opening + awarded = demand + par"}</p>
              <div className={styles.reconRows}>
                {run.request.map((row) => {
                  const aw = awardedBySku.get(row.sku);
                  const left = row.opening + (aw?.qty ?? 0);
                  const right = row.demandTotal + row.parMin;
                  return (
                    <div className={styles.reconRow} key={row.sku}>
                      <span>{ar ? row.nameAr : row.nameEn}</span>
                      <span>{row.opening} + {aw?.qty ?? 0} = {left}</span>
                      <span>{row.demandTotal} + {row.parMin} = {right}</span>
                      <span className={left === right ? styles.ok : styles.bad}>{left === right ? "=" : "≠"}</span>
                    </div>
                  );
                })}
              </div>
              <p className={styles.zoneFoot}>
                {ar
                  ? "كل بند: سعر الوحدة × الكمية = إجمالي البند، ومجموع البنود الثمانية هو الإنفاق الاسمي."
                  : "Each line: unit price × quantity = line total, and the eight line totals sum to the nominal spend."}
              </p>
            </motion.div>
          ) : null}

          {view >= 2 ? (
            <motion.div
              className={styles.openSeal}
              initial={still ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className={styles.openSealHead}>
                <span>{ar ? "شهادة المحرّك، أعاد المحرّك حسابها بنفسه" : "The engine's own certificate, recomputed inside the engine"}</span>
                <span>{run.certificate.verdict} · {ar ? "فجوة" : "gap"} {run.certificate.gap}</span>
              </div>
              <p className={styles.openSealLine}>
                {ar ? "المعلنة" : "Claimed"} <b>{egp(Number(run.certificate.objective_claimed_p) / 100)}</b>
                {" · "}{ar ? "المحسوبة" : "Recomputed"} <b>{egp(Number(run.certificate.objective_recomputed_p) / 100)}</b>
                {" · "}{ar ? "الحد" : "Bound"} <b>{egp(Number(run.certificate.bound_p) / 100)}</b>
                <span className={styles.pSmall}> ({piastres(run.certificate.bound_p)})</span>
              </p>
              <p className={styles.openSealLine}>
                {ar
                  ? "أبلغ المحرّك عن حدّه عند قيمة هدفه أو أعلى منها، والقيمتان متطابقتان؛ لذلك الفجوة صفر بالإنشاء."
                  : "The solver reported its bound at or above its own objective and the two agree, so the gap is zero by construction."}
              </p>
              <p className={styles.noteLabel}>{ar ? "ملاحظة المحرّك كما أصدرها (بالإنجليزية)" : "Engine note, as emitted"}</p>
              <p className={styles.engineNote} dir="ltr" lang="en">{run.explanation.hotel}</p>
              <p className={styles.openSealLine}>
                {ar
                  ? "قيمة الهدف تضيف تكلفة توقيت السداد، وغرامة الموثوقية، ورسوم التوصيل المجمّعة إلى إجمالي البنود، وفق نموذج المحرّك."
                  : "The objective adds payment timing, the reliability penalty and consolidated delivery fees to the line totals, per the engine\u2019s model."}
              </p>
            </motion.div>
          ) : null}

          <dl className={styles.strip}>
            <div><dt>{ar ? "الإنفاق الاسمي" : "Nominal spend"}</dt><dd>{egp(run.nominalSpendEgp)}</dd></div>
            <div><dt>{ar ? "فجوة المثالية" : "Optimality gap"}</dt><dd>{run.certificate.gap}</dd></div>
            <div><dt>{ar ? "فحوصات القيود" : "Constraint checks"}</dt><dd>{run.checks}</dd></div>
            <div><dt>{ar ? "السجلات" : "Records"}</dt><dd>{run.counts.admitted}/{run.counts.input}</dd></div>
          </dl>

          <div className={styles.controls}>
            {view < LAST ? (
              <button type="button" className={styles.control} onClick={advance}>
                {ar ? "الحالة التالية" : "Next state"} <span aria-hidden="true">→</span>
              </button>
            ) : (
              <Link href="/register" className={styles.control}>
                {ar ? "أنشئ حسابك" : "Create your account"} <span aria-hidden="true">→</span>
              </Link>
            )}
            {view > 0 ? (
              <button type="button" className={styles.controlGhost} onClick={() => setView(0)}>
                {ar ? "من البداية" : "Back to start"}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
