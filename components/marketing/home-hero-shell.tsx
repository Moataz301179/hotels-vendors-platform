"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-hero-shell.module.css";

/* Hero shell, ported from the reference implementation Main built at 14:42.
   Ground #18181B, headline on #F6F2EA, one gold button and one text link, no image,
   no eyebrow, no gradient. The logo is one SVG with fill="currentColor", so it takes
   the ink of whatever surface it sits on. Fonts come from the site's own pipeline. */
export function HomeHeroShell() {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);

  /* One header (Main, 14:53). The site's own header floats over this section in cream ink
     while the hero is in view, and goes back to its cream ground once it is not. The flag
     lives on <body> so the header's own stylesheet can see it, and is removed on unmount. */
  useEffect(() => {
    const root = document.body;
    root.dataset.heroOverlay = "true";
    const header = document.querySelector<HTMLElement>("nav[data-public-chrome]");
    const onScroll = () => {
      const headerHeight = header?.offsetHeight ?? 64;
      const section = document.getElementById("home-hero");
      const limit = (section?.offsetHeight ?? 900) - headerHeight;
      if (window.scrollY > limit) root.dataset.heroScrolled = "true";
      else delete root.dataset.heroScrolled;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      delete root.dataset.heroOverlay;
      delete root.dataset.heroScrolled;
    };
  }, []);

  return (
    <section className={styles.hero} id="home-hero" aria-labelledby="home-hero-title">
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
