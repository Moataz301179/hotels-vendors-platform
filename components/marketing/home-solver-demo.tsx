"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@/lib/i18n/language-context";
import { SOLVER_DEMO_RUN } from "./solver-demo-run";
import styles from "./home-solver-demo.module.css";

const money = (value: string) => {
  const n = Number(value);
  return Number.isFinite(n) ? `EGP ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : value;
};
const piastres = (value: number) => value.toLocaleString("en-US");

const LAST = 2;

export function HomeSolverDemo() {
  const { isArabic: ar } = useLanguage();
  const still = !!useReducedMotion();
  const [view, setView] = useState(0);
  const run = SOLVER_DEMO_RUN;

  const labels = ar
    ? ["القرار", "البنود التي اختارها المحرّك", "الشهادة والملاحظة"]
    : ["The decision", "The lines it chose", "The certificate and note"];
  const announce = ar
    ? `عرض ${view + 1} من ${LAST + 1}: ${labels[view]}`
    : `View ${view + 1} of ${LAST + 1}: ${labels[view]}`;

  const advance = () => setView((v) => (v < LAST ? v + 1 : v));

  return (
    <section className={styles.section} aria-labelledby="solver-demo-title">
      <div className={styles.shell}>
        <div className={styles.head}>
          <span className={styles.badge}>{ar ? "عرض توضيحي محاكى" : "Simulated demo"}</span>
          <h2 id="solver-demo-title">{ar ? "قرار واحد، مُثبت." : "One decision, proven."}</h2>
          <p className={styles.lede}>
            {ar
              ? "عرض توضيحي محاكى: المدخلات سيناريو مولّد، وليست بيانات فندق حقيقي. الأرقام أدناه من تشغيل واحد مسجّل للمحرّك."
              : "Simulated demo: the input is a seeded scenario, not a real hotel\u2019s data. The numbers below come from one recorded run of the engine."}
          </p>
        </div>

        <p aria-live="polite" className={styles.srOnly}>{announce}</p>

        <div
          className={styles.stage}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a,button")) return;
            advance();
          }}
          data-view={view}
        >
          <div className={styles.stageHead}>
            <span className={styles.stageLabel}>{labels[view]}</span>
            <span className={styles.stageStep}>{view + 1}/{LAST + 1}</span>
          </div>

          {view === 0 ? (
            <motion.div key="v0" {...(still ? {} : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, ease: "easeOut" as const } })}>
              <dl className={styles.figures}>
                <div><dt>{ar ? "الإنفاق الاسمي" : "Nominal spend"}</dt><dd>{money(run.nominalSpendEgp)}</dd></div>
                <div><dt>{ar ? "قيمة الهدف" : "Objective"}</dt><dd>{money(run.objectiveEgp)}</dd></div>
                <div><dt>{ar ? "فجوة المثالية" : "Optimality gap"}</dt><dd className={styles.gap}>{run.certificate.gap}</dd></div>
                <div><dt>{ar ? "فحوصات القيود" : "Constraint checks"}</dt><dd>{run.checks}</dd></div>
              </dl>
              <p className={styles.caption}>
                {ar
                  ? "المحرّك يقرر خطة واحدة ويصدر شهادة عليها. الخطوة التالية: البنود."
                  : "The engine decides one plan and issues a certificate for it. Next: the lines it chose."}
              </p>
            </motion.div>
          ) : null}

          {view === 1 ? (
            <motion.div key="v1" {...(still ? {} : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, ease: "easeOut" as const } })}>
              <div className={styles.table}>
                <div className={styles.tableHead}>
                  <span>{ar ? "بنود التخصيص" : "Allocation lines"}</span>
                  <span>{run.allocation.length}</span>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th scope="col">{ar ? "الصنف" : "SKU"}</th>
                      <th scope="col">{ar ? "الكمية" : "Qty"}</th>
                      <th scope="col">{ar ? "الفترة" : "Period"}</th>
                      <th scope="col">{ar ? "المورد" : "Supplier"}</th>
                      <th scope="col">{ar ? "سعر الوحدة" : "Unit price"}</th>
                      <th scope="col">{ar ? "إجمالي البند" : "Line total"}</th>
                      <th scope="col">{ar ? "مهلة السداد" : "Pay delay"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {run.allocation.map((line) => (
                      <tr key={`${line.sku}-${line.period}-${line.supplier_ref}`}>
                        <td>{line.sku}</td>
                        <td>{line.qty}</td>
                        <td>{line.period}</td>
                        <td>{line.supplier_ref}</td>
                        <td>{money(line.unit_price_egp)}</td>
                        <td>{money(line.line_total_egp)}</td>
                        <td>{line.pay_delay_days}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          ) : null}

          {view === 2 ? (
            <motion.div key="v2" className={styles.proof} {...(still ? {} : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, ease: "easeOut" as const } })}>
              <div className={styles.cert}>
                <div className={styles.certHead}>
                  <span className={styles.verdict}>{ar ? "الحكم" : "Verdict"} <b>{run.certificate.verdict}</b></span>
                  <span className={styles.certLine}>
                    {ar ? "الحد = القيمة المعلنة = المحسوبة" : "Bound = claimed = recomputed"} <b>{piastres(run.certificate.bound_p)}</b>
                  </span>
                </div>
                <ul className={styles.certFacts}>
                  <li>{ar ? "الفجوة" : "Gap"} <b>{run.certificate.gap}</b></li>
                  <li>{ar ? "المخالفات" : "Violations"} <b>{run.certificate.violation_count}</b></li>
                  <li>{ar ? "السجلات المقبولة" : "Records admitted"} <b>{run.counts.admitted}</b></li>
                  <li>{ar ? "المحجوزة" : "Quarantined"} <b>{run.counts.quarantined}</b></li>
                  <li>{ar ? "الطريقة" : "Method"} <b>{run.method}</b></li>
                </ul>
              </div>
              <div className={styles.note}>
                <p className={styles.noteLabel}>{ar ? "ملاحظة المحرّك كما أصدرها (بالإنجليزية)" : "Engine note, as emitted"}</p>
                <p className={styles.engineNote} dir="ltr" lang="en">{run.explanation.hotel}</p>
                <p className={styles.noteSecond}>
                  {ar
                    ? "قيمة الهدف تضيف تكلفة توقيت السداد، وغرامة الموثوقية، ورسوم التوصيل المجمّعة إلى إجمالي البنود، وفق نموذج المحرّك."
                    : "The objective adds payment timing, the reliability penalty and consolidated delivery fees to the line totals, per the engine\u2019s model."}
                </p>
              </div>
            </motion.div>
          ) : null}

          <div className={styles.controls}>
            {view < LAST ? (
              <button type="button" className={styles.control} onClick={advance}>
                {ar ? "الخطوة التالية" : "Next view"} <span aria-hidden="true">→</span>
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
