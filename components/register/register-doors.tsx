"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./register.module.css";

const COPY = {
  en: {
    h1: "Join Hotels Vendors",
    line: "Choose how you will use it.",
    hotel: "Hotel",
    supplier: "Supplier",
    hotelHref: "/hotels/signup",
    supplierHref: "/register/supplier",
  },
  ar: {
    h1: "انضم إلى Hotels Vendors",
    line: "اختر طريقة استخدامك.",
    hotel: "فندق",
    supplier: "مورد",
    hotelHref: "/hotels/signup",
    supplierHref: "/register/supplier",
  },
};

export function RegisterDoors() {
  const { language } = useLanguage();
  const t = COPY[language === "ar" ? "ar" : "en"];
  return (
    <main className={styles.page} dir={language === "ar" ? "rtl" : "ltr"} lang={language}>
      <div className={styles.shell}>
        <div className={styles.head}>
          <h1 className={styles.h1}>{t.h1}</h1>
          <p className={styles.line}>{t.line}</p>
        </div>
        <div className={styles.doors}>
          <Link className={styles.door} href={t.hotelHref}>
            <span className={styles.doorLabel}>{t.hotel}</span>
            <span className={styles.doorGo} aria-hidden="true">→</span>
          </Link>
          <Link className={styles.door} href={t.supplierHref}>
            <span className={styles.doorLabel}>{t.supplier}</span>
            <span className={styles.doorGo} aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
