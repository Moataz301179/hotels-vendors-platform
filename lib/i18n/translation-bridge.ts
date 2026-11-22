import { common } from "./translations/common";
import { marketplace } from "./translations/marketplace";
import { checkout } from "./translations/checkout";
import { homepage } from "./translations/homepage";
import { secondaryPhrases, uiTranslations, type Locale } from "./translations";

type StringLeaves = Record<string, string>;

function flatten(value: unknown, prefix = "", output: StringLeaves = {}) {
  if (!value || typeof value !== "object") return output;
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof child === "string") output[path] = child;
    else flatten(child, path, output);
  }
  return output;
}

function dictionaryFromNamespaces(): Readonly<Record<string, string>> {
  const pairs: Array<Record<string, string>> = [];
  for (const namespace of [common, marketplace, checkout, homepage]) {
    const english = flatten(namespace.en);
    const arabic = flatten(namespace.ar);
    for (const [key, phrase] of Object.entries(english)) {
      if (arabic[key] && arabic[key] !== phrase) pairs.push({ [phrase]: arabic[key] });
    }
  }
  for (const [key, phrase] of Object.entries(uiTranslations.en)) {
    const arabic = uiTranslations.ar[key as keyof typeof uiTranslations.ar];
    if (arabic && arabic !== phrase) pairs.push({ [phrase]: arabic });
  }
  pairs.push(secondaryPhrases);
  return Object.assign({}, ...pairs);
}

const PHRASES = dictionaryFromNamespaces();
const NORMALIZED = new Map(
  Object.entries(PHRASES).map(([english, arabic]) => [normalize(english).toLocaleLowerCase("en"), arabic]),
);

function normalize(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function translateDynamic(value: string): string | null {
  let match = value.match(/^(\d+)\s+Suppliers\. One Registry\.$/i);
  if (match) return `${match[1]} مورداً. سجل موحد.`;
  match = value.match(/^Showing\s+(\d+)\s+of\s+(\d+)\s+Verified Suppliers$/i);
  if (match) return `عرض ${match[1]} من ${match[2]} مورداً معتمداً`;
  match = value.match(/^View All\s+(\d+)\s+Suppliers$/i);
  if (match) return `عرض جميع الموردين (${match[1]})`;
  match = value.match(/^Browse\s+(\d+)\s+Suppliers$/i);
  if (match) return `تصفح ${match[1]} مورداً`;
  match = value.match(/^(\d+)\s+verified suppliers across 07 operating areas\. ETA e-invoicing\.\s*48-hour settlement\.$/i);
  if (match) return `${match[1]} مورداً معتمداً عبر 07 قطاعات تشغيلية. فاتورة إلكترونية متوافقة مع ETA. تسوية خلال 48 ساعة.`;
  match = value.match(/^(\d+)\s+verified suppliers · 07 operating areas$/i);
  if (match) return `${match[1]} مورداً معتمداً · 07 قطاعات تشغيلية`;
  match = value.match(/^(\d+)\s+product references? photographed by their suppliers\. Request a specification or sample through your workspace\.$/i);
  if (match) return `${match[1]} مرجع منتج مصور من المورد. اطلب ورقة المواصفات أو العينة من مساحة العمل.`;
  match = value.match(/^(\d+)\s+reviewed specifications? · Choose quantities for your hotel list\.$/i);
  if (match) return `${match[1]} مواصفة مراجعة · اختر الكميات لقائمة الفندق.`;
  match = value.match(/^Open\s+(.+):\s+(\d+)\s+suppliers?$/i);
  if (match) return `فتح ${translatePhrase("ar", match[1])}: ${match[2]} مورد`;
  return null;
}

/** Translate a complete visible English phrase, preserving surrounding whitespace. */
export function translatePhrase(locale: Locale, input: string): string {
  if (locale === "en" || !input.trim()) return input;
  const leading = input.match(/^\s*/)?.[0] ?? "";
  const trailing = input.match(/\s*$/)?.[0] ?? "";
  const value = normalize(input);
  const direct = NORMALIZED.get(value.toLocaleLowerCase("en")) ?? PHRASES[value] ?? translateDynamic(value);
  if (direct) return `${leading}${direct}${trailing}`;

  // Translate labels joined with a visible middle dot without changing values.
  if (value.includes(" · ")) {
    const parts = value.split(" · ");
    const translated = parts.map((part) => NORMALIZED.get(normalize(part).toLocaleLowerCase("en")) ?? part);
    if (translated.some((part, index) => part !== parts[index])) {
      return `${leading}${translated.join(" · ")}${trailing}`;
    }
  }
  return input;
}

export function hasPhraseTranslation(input: string): boolean {
  return NORMALIZED.has(normalize(input).toLocaleLowerCase("en")) || Boolean(translateDynamic(normalize(input)));
}
