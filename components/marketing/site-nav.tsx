"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { Globe2, Menu, Moon, Sun, X } from "@/components/ui/editorial-marks";
import { useEffect, useId, useRef, useState } from "react";

import { useLanguage } from "@/lib/i18n/language-context";
import type { TranslationKey } from "@/lib/i18n/translations";
import { Brand } from "@/components/v2/brand";
import { useTheme } from "@/components/theme/theme-provider";
import styles from "./public-nav.module.css";

const primaryLinks = [
  { href: "/marketplace", label: "nav.catalogue" },
  { href: "/suppliers/registry", label: "nav.suppliers" },
  { href: "/platform", label: "nav.howItWorks" },
  { href: "/solutions", label: "nav.marketInsights" },
  { href: "/about", label: "nav.about" },
] as const;

const drawerSections = [
  {
    label: "nav.platform",
    links: [
      { href: "/marketplace", label: "nav.catalogue" },
      { href: "/suppliers/registry", label: "nav.suppliers" },
      { href: "/platform", label: "nav.howItWorks" },
      { href: "/solutions", label: "nav.marketInsights" },
      { href: "/eta-connect", label: "nav.eInvoicing" },
    ],
  },
  {
    label: "nav.networkRoles",
    links: [
      { href: "/solutions/hotels", label: "nav.forHotels" },
      { href: "/solutions/suppliers", label: "nav.forSuppliers" },
      { href: "/carriers", label: "nav.logisticsCarriers" },
      { href: "/funders", label: "nav.settlementFunders" },
    ],
  },
  {
    label: "nav.company",
    links: [
      { href: "/about", label: "nav.about" },
      { href: "/investors", label: "nav.investors" },
      { href: "/support", label: "nav.support" },
      { href: "/contact", label: "nav.contact" },
    ],
  },
] as const;

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const titleId = useId();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const { isLoaded, isSignedIn } = useAuth();
  const { mode, toggleMode } = useTheme();
  const { locale, toggleLocale, t } = useLanguage();
  const pathname = usePathname();
  const signedIn = isLoaded && isSignedIn;
  const joinClassName = `${styles.join}${pathname === "/hovin" ? ` ${styles.hovinJoin}` : ""}`;

  function closeMenu() {
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;

    const drawer = drawerRef.current;
    const previousOverflow = document.body.style.overflow;
    const focusableSelector =
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

    function getFocusableElements() {
      return drawer
        ? Array.from(drawer.querySelectorAll<HTMLElement>(focusableSelector))
        : [];
    }

    function handleDocumentKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (event.key !== "Tab") return;
      const focusable = getFocusableElements();
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleDocumentKeyDown);
    const focusFrame = requestAnimationFrame(() => getFocusableElements()[0]?.focus());

    return () => {
      cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleDocumentKeyDown);
      menuButtonRef.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1025px)");
    const closeAtDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    media.addEventListener("change", closeAtDesktop);
    return () => media.removeEventListener("change", closeAtDesktop);
  }, []);

  return (
    <nav className={styles.nav} aria-label={t("nav.mainNavigation")}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand} aria-label="HOTELSVENDORS home" data-i18n-skip>
          <Brand />
        </Link>

        <div className={styles.desktop}>
          {primaryLinks.map((link) => (
            <Link key={link.label} href={link.href}>
              {t(link.label)}
            </Link>
          ))}
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.themeToggle}
            onClick={toggleMode}
            aria-label={mode === "light" ? t("theme.switchDark") : t("theme.switchLight")}
          >
            {mode === "light" ? (
              <Sun size={16} aria-hidden="true" />
            ) : (
              <Moon size={16} aria-hidden="true" />
            )}
            <span>{mode === "light" ? t("theme.light") : t("theme.dark")}</span>
          </button>

          <button
            type="button"
            className={`${styles.themeToggle} ${styles.language}`}
            onClick={toggleLocale}
            aria-label={locale === "en" ? t("language.switchArabic") : t("language.switchEnglish")}
          >
            <Globe2 size={16} aria-hidden="true" />
            <span>{locale === "en" ? "EN · عربي" : "عربي · EN"}</span>
          </button>

          {signedIn ? (
            <Link href="/auth/continue" className={joinClassName}>
              {t("nav.openWorkspace")}
            </Link>
          ) : (
            <>
              <Link href="/login" className={styles.signIn}>
                {t("nav.signIn")}
              </Link>
              <Link href="/register" className={joinClassName}>
                {t("nav.join")}
              </Link>
            </>
          )}

          <button
            ref={menuButtonRef}
            type="button"
            className={styles.toggle}
            aria-controls={menuId}
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-label={open ? t("nav.closeMenu") : t("nav.openMenu")}
            onClick={() => setOpen((current) => !current)}
          >
            {open ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className={styles.drawerLayer}>
          <button
            type="button"
            className={styles.drawerBackdrop}
            tabIndex={-1}
            aria-label={t("nav.closeMenu")}
            onClick={closeMenu}
          />
          <aside
            ref={drawerRef}
            className={styles.mobile}
            id={menuId}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
          >
            <div className={styles.drawerHeader}>
              <div>
                <span>HOTELSVENDORS</span>
                <strong id={titleId}>{t("nav.networkNavigation")}</strong>
              </div>
              <button type="button" onClick={closeMenu} aria-label={t("nav.closeMenu")}>
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className={styles.drawerBody}>
              {drawerSections.map((section) => (
                <section className={styles.drawerSection} key={section.label}>
                  <h2>{t(section.label)}</h2>
                  <div className={styles.drawerLinks}>
                    {section.links.map((link) => (
                      <Link key={link.href} href={link.href} onClick={closeMenu}>
                        {t(link.label)}
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className={styles.drawerActions}>
              {signedIn ? (
                <Link href="/auth/continue" className={joinClassName} onClick={closeMenu}>
                  {t("nav.openWorkspace")}
                </Link>
              ) : (
                <>
                  <Link href="/login" className={styles.signIn} onClick={closeMenu}>
                    {t("nav.signIn")}
                  </Link>
                  <Link href="/register" className={joinClassName} onClick={closeMenu}>
                    {t("nav.join")}
                  </Link>
                </>
              )}
            </div>
          </aside>
        </div>
      ) : null}
    </nav>
  );
}
