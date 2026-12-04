"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { Globe2, Menu, Moon, Search, Sun, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type Ref } from "react";

import { useTheme } from "@/components/theme/theme-provider";
import { useLanguage } from "@/lib/i18n/language-context";
import { Brand } from "@/components/v2/brand";
import styles from "./public-nav.module.css";

const solutionLinks = [
  { href: "/solutions/hotels", label: "nav.forHotels" },
  { href: "/solutions/suppliers", label: "nav.forSuppliers" },
  { href: "/solutions/carriers", label: "nav.logisticsCarriers" },
  { href: "/solutions/funders", label: "nav.funders" },
] as const;

const moreLinks = [
  { href: "/about", label: "nav.about" },
  { href: "/contact", label: "nav.contact" },
  { href: "/support", label: "nav.support" },
  { href: "/investors", label: "nav.investors" },
] as const;

const productLabels: Record<string, readonly [string, string]> = {
  autopilot: ["Procurement autopilot", "التخطيط الآلي للمشتريات"],
  properties: ["Multi-property ordering", "مشتريات عدة فنادق"],
  solver: ["Solver & pre-spend budgets", "Solver والميزانية قبل الشراء"],
  inventory: ["Inventory & waste control", "المخزون والتحكم في الهدر"],
  accounting: ["Accounting & audit trail", "المحاسبة ومسار التدقيق"],
  cashflow: ["Cash-flow planning", "تخطيط التدفقات النقدية"],
};

const platformLinks = [
  ...Object.keys(productLabels).map((key) => ({ href: `/#product-${key}`, label: key })),
  { href: "/#product-hovin", label: "nav.hovin" },
  { href: "/eta-connect", label: "nav.eInvoicing" },
  { href: "/platform", label: "nav.howItWorks" },
];

const unavailableMoreLinks = [
  { label: "nav.marketInsights", reason: "nav.marketInsightsUnavailable" },
] as const;

const drawerSections = [
  {
    label: "nav.platform",
    links: [
      { href: "/marketplace", label: "nav.catalogue" },
      ...platformLinks,
    ],
  },
  {
    label: "nav.networkRoles",
    links: [
      ...solutionLinks,
    ],
  },
  {
    label: "nav.company",
    links: [
      ...moreLinks,
    ],
  },
] as const;

type Translate = (key: string) => string;

type SearchFormProps = {
  id: string;
  labelId: string;
  hintId: string;
  t: Translate;
  inputRef?: Ref<HTMLInputElement>;
  compact?: boolean;
  onNavigate?: () => void;
};

function SearchForm({
  id,
  labelId,
  hintId,
  t,
  inputRef,
  compact = false,
  onNavigate,
}: SearchFormProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const value = new FormData(event.currentTarget).get("q");
    if (typeof value !== "string" || !value.trim()) {
      event.preventDefault();
      return;
    }
    if (onNavigate) window.requestAnimationFrame(onNavigate);
  }

  return (
    <form
      role="search"
      action="/suppliers/registry"
      method="get"
      className={`${styles.searchForm}${compact ? ` ${styles.searchFormCompact}` : ""}`}
      onSubmit={handleSubmit}
      data-nav-search="form"
    >
      <label id={labelId} className="sr-only" htmlFor={id}>
        {t("nav.searchLabel")}
      </label>
      <Search className={styles.searchIcon} size={16} aria-hidden="true" />
      <input
        ref={inputRef}
        id={id}
        name="q"
        type="search"
        autoComplete="off"
        placeholder={t("nav.search")}
        aria-labelledby={labelId}
        aria-describedby={hintId}
      />
      <button type="submit" aria-label={t("nav.searchSubmit")}>
        {t("nav.searchSubmit")}
      </button>
      <span id={hintId} className="sr-only">
        {t("nav.searchHint")}
      </span>
    </form>
  );
}

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const titleId = useId();
  const desktopSearchId = useId();
  const desktopSearchLabelId = useId();
  const desktopSearchHintId = useId();
  const drawerSearchId = useId();
  const drawerSearchLabelId = useId();
  const drawerSearchHintId = useId();
  const desktopThemeStateId = useId();
  const drawerThemeStateId = useId();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const solutionsRef = useRef<HTMLDetailsElement>(null);
  const moreRef = useRef<HTMLDetailsElement>(null);
  const platformRef = useRef<HTMLDetailsElement>(null);
  const { isLoaded, isSignedIn } = useAuth();
  const { locale, toggleLocale, t } = useLanguage();
  const { setMode } = useTheme();
  const pathname = usePathname();
  const navLabel = (key: string) => productLabels[key]?.[locale === "ar" ? 1 : 0] ?? t(key);
  const signedIn = isLoaded && isSignedIn;
  const [effectiveMode, setEffectiveMode] = useState<"light" | "dark">("light");

  useEffect(() => {
    const syncTheme = () => {
      const current = document.documentElement.getAttribute("data-theme");
      setEffectiveMode(current === "dark" ? "dark" : "light");
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  function togglePublicTheme() {
    const current = document.documentElement.getAttribute("data-theme");
    setMode(current === "dark" ? "light" : "dark");
  }

  function renderThemeToggle(stateId: string) {
    const isDark = effectiveMode === "dark";
    const action = isDark ? t("theme.switchLight") : t("theme.switchDark");
    const ThemeIcon = isDark ? Sun : Moon;
    return (
      <button
        type="button"
        className={`${styles.utilityButton} ${styles.themeToggle}`}
        onClick={togglePublicTheme}
        aria-label={action}
        aria-describedby={stateId}
        title={action}
        data-nav-utility="theme"
        data-theme-state={effectiveMode}
      >
        <ThemeIcon className={styles.utilityIcon} size={16} aria-hidden="true" />
        <span id={stateId} className="sr-only">
          {isDark ? t("theme.dark") : t("theme.light")} · {t("theme.active")}
        </span>
      </button>
    );
  }

  useEffect(() => {
    if (solutionsRef.current) solutionsRef.current.open = false;
    if (moreRef.current) moreRef.current.open = false;
  }, [pathname]);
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
    const focusFrame = requestAnimationFrame(() =>
      (searchInputRef.current ?? getFocusableElements()[0])?.focus(),
    );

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

  useEffect(() => {
    function closeOpenDropdownOnEscape(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return;
      for (const dropdown of [platformRef.current, solutionsRef.current, moreRef.current]) {
        if (!dropdown?.open) continue;
        dropdown.open = false;
        dropdown.querySelector("summary")?.focus();
        event.preventDefault();
      }
    }
    document.addEventListener("keydown", closeOpenDropdownOnEscape);
    return () => document.removeEventListener("keydown", closeOpenDropdownOnEscape);
  }, []);

  return (
    <nav className={styles.nav} aria-label={t("nav.mainNavigation")} data-public-chrome>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand} aria-label="HOTELSVENDORS home" data-i18n-skip>
          <Brand />
        </Link>

        <div className={styles.desktop}>
          <details ref={platformRef} className={styles.dropdown}>
            <summary>{t("nav.platform")} <span aria-hidden="true">▾</span></summary>
            <div className={styles.dropdownPanel}>
              {platformLinks.map((link) => (
                <Link key={link.href} href={link.href} onClick={() => { if (platformRef.current) platformRef.current.open = false; }}>{navLabel(link.label)}</Link>
              ))}
            </div>
          </details>
          <Link href="/marketplace">{t("nav.catalogue")}</Link>
          <details ref={solutionsRef} className={styles.dropdown}>
            <summary>{t("nav.solutions")} <span aria-hidden="true">▾</span></summary>
            <div className={styles.dropdownPanel}>
              {solutionLinks.map((link) => (
                <Link key={link.href} href={link.href}>{t(link.label)}</Link>
              ))}
            </div>
          </details>
          <Link href="/hovin">{t("nav.hovin")}</Link>
          <details ref={moreRef} className={styles.dropdown}>
            <summary>{t("nav.company")} <span aria-hidden="true">▾</span></summary>
            <div className={styles.dropdownPanel}>
              {unavailableMoreLinks.map((item) => (
                <span
                  key={item.label}
                  className={styles.unavailableMoreItem}
                  role="note"
                  aria-label={`${t(item.label)}: ${t(item.reason)}`}
                  title={t(item.reason)}
                  data-nav-item="market-insights-unavailable"
                >
                  {t(item.label)} <small>{t("nav.unavailable")}</small>
                </span>
              ))}
              {moreLinks.map((link) => (
                <Link key={link.href} href={link.href}>{t(link.label)}</Link>
              ))}
            </div>
          </details>
        </div>

        <SearchForm
          id={desktopSearchId}
          labelId={desktopSearchLabelId}
          hintId={desktopSearchHintId}
          t={t}
        />

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.searchTrigger}
            aria-label={t("nav.search")}
            title={t("nav.search")}
            data-nav-search="trigger"
            onClick={() => setOpen(true)}
          >
            <Search className={styles.utilityIcon} size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`${styles.utilityButton} ${styles.language}`}
            onClick={toggleLocale}
            aria-label={locale === "en" ? t("language.switchArabic") : t("language.switchEnglish")}
            title={locale === "en" ? t("language.switchArabic") : t("language.switchEnglish")}
            data-nav-utility="language"
          >
            <Globe2 className={styles.utilityIcon} size={16} aria-hidden="true" />
            <span>{locale === "en" ? "العربية" : "English"}</span>
          </button>

          {renderThemeToggle(desktopThemeStateId)}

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
              <div className={styles.drawerSearch}>
                <p className={styles.drawerSearchLabel}>{t("nav.searchLabel")}</p>
                <SearchForm
                  id={drawerSearchId}
                  labelId={drawerSearchLabelId}
                  hintId={drawerSearchHintId}
                  t={t}
                  inputRef={searchInputRef}
                  compact
                  onNavigate={closeMenu}
                />
              </div>

              {drawerSections.map((section) => (
                <section className={styles.drawerSection} key={section.label}>
                  <h2>{t(section.label)}</h2>
                  <div className={styles.drawerLinks}>
                    {section.label === "nav.company"
                      ? unavailableMoreLinks.map((item) => (
                          <span
                            key={item.label}
                            className={styles.unavailableMoreItem}
                            role="note"
                            aria-label={`${t(item.label)}: ${t(item.reason)}`}
                            title={t(item.reason)}
                            data-nav-item="market-insights-unavailable"
                          >
                            {t(item.label)} <small>{t("nav.unavailable")}</small>
                          </span>
                        ))
                      : null}
                    {section.links.map((link) => (
                      <Link key={link.href} href={link.href} onClick={closeMenu}>
                        {navLabel(link.label)}
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className={`${styles.drawerActions}${signedIn ? ` ${styles.drawerActionsSignedIn}` : ""}`}>
              <button
                type="button"
                className={`${styles.utilityButton} ${styles.language}`}
                onClick={toggleLocale}
                aria-label={locale === "en" ? t("language.switchArabic") : t("language.switchEnglish")}
                data-nav-utility="language"
              >
                <Globe2 className={styles.utilityIcon} size={16} aria-hidden="true" />
                <span>{locale === "en" ? "العربية" : "English"}</span>
              </button>
              {renderThemeToggle(drawerThemeStateId)}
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
