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
    const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
    if (saved === "ar" || saved === "en") return saved;
  }
  return "en";
}

type TextState = { source: string; rendered: string };
type AttributeState = Record<string, { source: string; rendered: string }>;

const TRANSLATED_ATTRIBUTES = ["placeholder", "aria-label", "title", "alt"] as const;
const SKIP_SELECTOR = "script,style,code,pre,kbd,textarea,[data-i18n-skip],[contenteditable='true']";

/**
 * Client-side bridge for server-rendered pages. Explicit component keys remain
 * the source of truth. This bridge completes coverage where a server page emits
 * reviewed English copy and cannot call a React hook directly.
 */
function DocumentTranslationBridge({ locale }: { locale: Locale }) {
  useEffect(() => {
    if (typeof document === "undefined") return;
    const textStates = new WeakMap<Text, TextState>();
    const attributeStates = new WeakMap<Element, AttributeState>();
    let observer: MutationObserver | null = null;

    function translateText(node: Text) {
      const parent = node.parentElement;
      if (!parent || parent.closest(SKIP_SELECTOR)) return;
      const current = node.nodeValue ?? "";
      const state = textStates.get(node);
      const source = !state || current !== state.rendered ? current : state.source;
      const rendered = locale === "ar" ? translatePhrase(locale, source) : source;
      if (rendered !== current) node.nodeValue = rendered;
      textStates.set(node, { source, rendered });
    }

    function translateAttributes(element: Element) {
      if (element.closest(SKIP_SELECTOR)) return;
      const states = attributeStates.get(element) ?? {};
      for (const name of TRANSLATED_ATTRIBUTES) {
        const current = element.getAttribute(name);
        if (!current) continue;
        const state = states[name];
        const source = !state || current !== state.rendered ? current : state.source;
        const rendered = locale === "ar" ? translatePhrase(locale, source) : source;
        if (rendered !== current) element.setAttribute(name, rendered);
        states[name] = { source, rendered };
      }
      attributeStates.set(element, states);
    }

    function translateRoot(root: ParentNode) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) translateText(walker.currentNode as Text);
      if (root instanceof Element) translateAttributes(root);
      root.querySelectorAll?.("*").forEach(translateAttributes);
    }

    function applyTranslations() {
      observer?.disconnect();
      translateRoot(document.body);
      observer?.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: [...TRANSLATED_ATTRIBUTES],
      });
    }

    document.documentElement.lang = locale;
    document.documentElement.dir = isRTL(locale) ? "rtl" : "ltr";
    document.documentElement.dataset.locale = locale;
    observer = new MutationObserver(applyTranslations);
    applyTranslations();
    return () => observer?.disconnect();
  }, [locale]);

  return null;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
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
      <DocumentTranslationBridge locale={locale} />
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
