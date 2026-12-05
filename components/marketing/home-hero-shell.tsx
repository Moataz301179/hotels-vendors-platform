"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n/language-context";
import { BrandMark } from "@/components/v2/brand-mark";
import styles from "./home-hero-shell.module.css";

/* Hero shell, ported from the reference implementation Main built at 14:42.
   Ground #18181B, headline on #F6F2EA, one gold button and one text link, no image,
   no eyebrow, no gradient. The logo is one SVG with fill="currentColor", so it takes
   the ink of whatever surface it sits on. Fonts come from the site's own pipeline. */
export function HomeHeroShell() {
  const { isArabic: ar, toggleLocale } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);


  return (
    <section className={styles.hero} id="home-hero" aria-labelledby="home-hero-title">
      <div className={styles.top}>
        <Link href="/" className={styles.logo} aria-label="HOTELSVENDORS home" data-i18n-skip>
          <BrandMark className={styles.logoMark} />
        </Link>
        <nav className={styles.nav} aria-label={T("Primary", "التنقل الرئيسي")}>
          <Link href="/solutions/hotels">{T("Hotels", "الفنادق")}</Link>
          <Link href="/solutions/suppliers">{T("Suppliers", "الموردون")}</Link>
          <Link href="/how-it-works" className={styles.hideSmall}>{T("How it works", "كيف يعمل")}</Link>
          <button type="button" className={styles.navAr} onClick={toggleLocale}>
            {T("العربية", "English")}
          </button>
        </nav>
      </div>

      <div className={styles.body}>
        <h1 id="home-hero-title">
          {T(
            "The full procurement system built for Egyptian hotels.",
            "نظام المشتريات الكامل المبني للفنادق المصرية."
          )}
        </h1>
        <p className={styles.sub}>
          {T(
            "Approve your orders in one tap from your mobile app. Integrated with your ERP.",
            "اعتمد طلباتك بلمسة واحدة من تطبيق الموبايل. متكامل مع نظام الـ ERP لديك."
          )}
        </p>
        <div className={styles.acts}>
          <Link href="/sign-up" className={styles.btn}>{T("Create account", "إنشاء حساب")}</Link>
          <Link href="/sign-in" className={styles.alt}>{T("Sign in", "تسجيل الدخول")}</Link>
        </div>
      </div>
    </section>
  );
}
