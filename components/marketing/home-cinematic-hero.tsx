"use client";

import Image from "next/image";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-cinematic-hero.module.css";

/**
 * One still, one message, one action (owner premium-hospitality direction,
 * 2026-12-26). The rotating carousel and its pause control were the template
 * tell; a five-star back office leads with one composed photograph and a
 * single decision. The still sits on the right half at native portrait
 * sharpness instead of being stretched full-bleed, so it never reads soft.
 * The entrance is pure CSS (@starting-style with a prefers-reduced-motion
 * fallback), so no JS state or effect is involved.
 */
const STILL = {
  src: "/hero/source/linen-store.jpeg",
  alt: "Hotel linen store, shelves of pressed linen ready for the guest floors",
} as const;

export function HomeCinematicHero() {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, a: string) => (ar ? a : en);

  return (
    <section
      className={styles.hero}
      aria-labelledby="cinema-title"
      data-cinema-hero
    >
      <div className={styles.content}>
        <h1 id="cinema-title" className={styles.title}>
          {T("Buy hotel supplies at the lowest verified price.", "اشترِ مستلزمات الفندق بأقل سعر موثّق.")}
        </h1>

        <p className={styles.lead}>
          {T(
            "One request reaches verified suppliers. You compare real prices side by side, and payment is guaranteed so you never chase it.",
            "طلب واحد يصل إلى موردين موثّقين. تقارن الأسعار الحقيقية جنبًا إلى جنب، والدفع مضمون فلا تتابعه بنفسك.",
          )}
        </p>

        <div className={styles.actions}>
          <Link className={styles.ctaPrimary} href="/register?type=hotel">
            {T("Create hotel account", "إنشاء حساب فندق")}
          </Link>
          <Link className={styles.ctaQuiet} href="/register?type=supplier">
            {T("Join as a supplier", "انضم كمورد")}
          </Link>
        </div>
      </div>

      <figure className={styles.stillFrame} aria-hidden="false">
        <Image
          src={STILL.src}
          alt={STILL.alt}
          fill
          priority
          sizes="(max-width: 900px) 100vw, 50vw"
          className={styles.image}
        />
      </figure>
    </section>
  );
}
