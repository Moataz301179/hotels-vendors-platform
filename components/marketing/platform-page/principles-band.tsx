"use client";

import { useReducedMotion } from "framer-motion";
import { useLanguage } from "@/lib/i18n/language-context";
import { StaggerIndex, StaggerIndexItem } from "@/components/marketing/motion-primitives";
import styles from "./principles-band.module.css";

/**
 * Operating rules of the product record — moved from /about to /platform
 * (How It Works) on owner direction 2026-12-31: these are product rules, not
 * company story. Taupe band with charcoal proof cards, ivory type and sage
 * indices, per the colour allocation template.
 */

type Bi = readonly [en: string, ar: string];

const PRINCIPLES = {
  eyebrow: ["Operating rules", "قواعد التشغيل"] as Bi,
  title: ["Rules the product keeps.", "قواعد يلتزم بها المنتج."] as Bi,
  lead: [
    "Operating rules of the record itself, enforced by permissions rather than promises.",
    "قواعد تشغيل في السجل نفسه، تفرضها الصلاحيات لا الوعود.",
  ] as Bi,
  items: [
    {
      title: ["Identity arrives at award", "الهوية تصل عند الإسناد"] as Bi,
      body: [
        "Until the award, a buyer compares columns of price, specification and delivery. The supplier's name enters the record at the award, and execution happens between named parties.",
        "قبل الإسناد، يقارن المشتري أعمدة السعر والمواصفة والتسليم. ويدخل اسم المورد السجل عند الإسناد، ويجري التنفيذ بين أطراف مسمّاة.",
      ] as Bi,
    },
    {
      title: ["Finance keeps its own decision", "قرار التمويل يبقى للشريك"] as Bi,
      body: [
        "The record organises evidence for the finance partner; assessing credit, and holding funds, stay on the partner's side.",
        "ينظّم السجل الأدلة لشريك التمويل، ويبقى تقييم الائتمان والأموال في جانبه هو.",
      ] as Bi,
    },
    {
      title: ["A binding response lives inside its request", "الرد الملزم يعيش داخل طلبه"] as Bi,
      body: [
        "A binding response exists only inside the request it answers. Public pages describe the network; the record is where terms are exchanged.",
        "الرد الملزم يوجد داخل الطلب الذي يجيب عنه وحده. الصفحات العامة تصف الشبكة، والسجل هو الذي يتبادل الشروط.",
      ] as Bi,
    },
    {
      title: ["Every statement points at its document", "كل عبارة تشير إلى مستندها"] as Bi,
      body: [
        "A line on the record carries the document behind it. The page you are reading follows the same rule.",
        "العبارة على السجل تشير إلى المستند وراءها. والصفحة التي تقرؤها الآن تسير على القاعدة نفسها.",
      ] as Bi,
    },
  ] as ReadonlyArray<{ title: Bi; body: Bi }>,
};

export function PrinciplesBand() {
  const { isArabic } = useLanguage();
  const reduce = useReducedMotion();
  const bi = (value: Bi) => value[isArabic ? 1 : 0];

  return (
    <section className={styles.band} aria-labelledby="platform-principles-title">
      <div className={styles.shell}>
        <header className={styles.head}>
          <div>
            <p className={styles.eyebrow}>{bi(PRINCIPLES.eyebrow)}</p>
            <h2 id="platform-principles-title" className={styles.title}>
              {bi(PRINCIPLES.title)}
            </h2>
          </div>
          <p className={styles.lead}>{bi(PRINCIPLES.lead)}</p>
        </header>

        {reduce ? (
          <div className={styles.grid}>
            {PRINCIPLES.items.map((item, index) => (
              <article key={item.title[0]} className={styles.card}>
                <span className={styles.index} aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className={styles.cardTitle}>{bi(item.title)}</h3>
                <p className={styles.cardBody}>{bi(item.body)}</p>
              </article>
            ))}
          </div>
        ) : (
          <StaggerIndex className={styles.grid}>
            {PRINCIPLES.items.map((item, index) => (
              <StaggerIndexItem key={item.title[0]} as="article" className={styles.card}>
                <span className={styles.index} aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className={styles.cardTitle}>{bi(item.title)}</h3>
                <p className={styles.cardBody}>{bi(item.body)}</p>
              </StaggerIndexItem>
            ))}
          </StaggerIndex>
        )}
      </div>
    </section>
  );
}
