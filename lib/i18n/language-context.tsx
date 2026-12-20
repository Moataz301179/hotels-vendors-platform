"use client";

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import type { Locale, TranslationKey } from "./translations";
import { isRTL, translateUiKey, uiTranslations } from "./translations";
import { translatePhrase } from "./translation-bridge";

interface LanguageContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  dir: "ltr" | "rtl";
  isRTL: boolean;
  isArabic: boolean;
  t: (key: TranslationKey | string, values?: Record<string, string | number>) => string;
  tx: (text: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = "hv_locale";

function getInitialLocale(): Locale {
  if (typeof window !== "undefined") {
    // The server renders the document locale from the trusted public path
    // (see proxy.ts and app/layout.tsx). A saved UI preference must not
    // override it after hydration: that would flip lang/dir on a crawlable
    // /ar page and break its hreflang and accessibility contract.
    const serverLocale = document.documentElement.lang;
    if (serverLocale === "ar" || serverLocale === "en") return serverLocale;
    const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
    if (saved === "ar" || saved === "en") return saved;
  }
  return "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Deliberately deferred to the client: resolving the locale during render
    // would hydrate a different locale than the server rendered. The state
    // update is a one-time hydration handoff, not a reactive effect chain.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocaleState(getInitialLocale());
    setMounted(true);
  }, []);

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, newLocale);
      document.documentElement.lang = newLocale;
      document.documentElement.dir = isRTL(newLocale) ? "rtl" : "ltr";
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "en" ? "ar" : "en");
  }, [locale, setLocale]);

  // Sync on mount
  useEffect(() => {
    if (mounted && typeof window !== "undefined") {
      document.documentElement.lang = locale;
      document.documentElement.dir = isRTL(locale) ? "rtl" : "ltr";
      document.documentElement.dataset.locale = locale;
    }
  }, [locale, mounted]);

  const value: LanguageContextValue = {
    locale,
    setLocale,
    toggleLocale,
    dir: isRTL(locale) ? "rtl" : "ltr",
    isRTL: isRTL(locale),
    isArabic: locale === "ar",
    t: (key, values) => {
      if (Object.prototype.hasOwnProperty.call(uiTranslations.en, key)) {
        return translateUiKey(locale, key as TranslationKey, values);
      }
      return translatePhrase(locale, key);
    },
    tx: (text) => translatePhrase(locale, text),
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return ctx;
}
