import { OPERATING_GROUPS } from "@/lib/directory/operating-category";

const GROUP_LABELS: Record<string, string> = {
  "Restaurants & bars": "Food & beverage",
};

const FOOD_ARABIC: Record<string, string> = {
  "Long-grain white rice": "أرز أبيض طويل الحبة",
  "Wheat flour, all purpose": "دقيق قمح متعدد الاستخدام",
  "White crystal sugar": "سكر أبيض",
  "Iodized table salt": "ملح طعام مدعم باليود",
  "Sunflower cooking oil": "زيت دوار الشمس للطبخ",
  "Tomato paste": "معجون طماطم",
  "Dry durum pasta": "مكرونة قمح قاسي",
  "UHT whole milk": "حليب كامل الدسم طويل الأجل",
  "Salted butter": "زبدة مملحة",
  "Fresh shell eggs": "بيض طازج",
  "Frozen chicken breast": "صدور دجاج مجمدة",
  "Frozen beef cubes": "مكعبات لحم بقري مجمدة",
  "Frozen white fish fillet": "فيليه سمك أبيض مجمد",
  "Black tea leaves": "أوراق شاي أسود",
  "Roasted coffee beans": "بن محمص",
  "Still mineral water, 330 ml": "مياه معدنية ساكنة، ٣٣٠ مل",
  "Orange juice": "عصير برتقال",
  "White vinegar": "خل أبيض",
  "Ground black pepper": "فلفل أسود مطحون",
  "Sliced white bread": "خبز أبيض شرائح",
};

const EDIBLE_SUBCATEGORIES = new Set([
  "Dry grocery",
  "Cooking fats",
  "Dairy",
  "Protein",
  "Beverage",
  "Bakery",
  "Food, beverage & kitchen operations",
]);

export function groupLabel(group: string) {
  return GROUP_LABELS[group] ?? group;
}

export function canonicalOperatingGroup(value: string) {
  const trimmed = value.trim();
  if (/^food\s*&\s*beverage$/i.test(trimmed)) return "Restaurants & bars";
  return trimmed;
}

export function orderedOperatingGroups(groups: Iterable<string>) {
  const present = new Set(groups);
  return [
    ...OPERATING_GROUPS.filter((group) => present.has(group)),
    ...[...present].filter((group) => !OPERATING_GROUPS.includes(group as (typeof OPERATING_GROUPS)[number])).sort(),
  ];
}

export function edibleRank(subcategory: string | null | undefined) {
  return subcategory && EDIBLE_SUBCATEGORIES.has(subcategory) ? 0 : 1;
}

function directoryImageUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048 || trimmed.startsWith("//")) return null;
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const url = new URL(trimmed);
    if ((url.protocol !== "https:" && url.protocol !== "http:") || !url.hostname || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

const MEDIA_ATTRIBUTE_KEY = /(?:image|images|logo|logos|photo|photos|media|thumbnail|picture|hero)/i;

function firstImageValue(value: unknown, nestedMediaKey = false): string | null {
  const direct = directoryImageUrl(value);
  if (direct && nestedMediaKey) return direct;
  if (Array.isArray(value)) {
    for (const item of value) {
      const match = firstImageValue(item, nestedMediaKey);
      if (match) return match;
    }
    return null;
  }
  if (!value || typeof value !== "object") return null;
  for (const [key, child] of Object.entries(value)) {
    const mediaContext = nestedMediaKey || MEDIA_ATTRIBUTE_KEY.test(key);
    if (!mediaContext) continue;
    const match = firstImageValue(child, true);
    if (match) return match;
  }
  return null;
}

/** An explicitly stored DirectoryProfile image. No product-name or category inference is performed. */
export function firstDirectoryImage(images: unknown, attributes?: unknown): string | null {
  return firstImageValue(images, true) ?? firstImageValue(attributes, false);
}

export function listingArabicName(name: string, nameAr?: string | null) {
  return nameAr?.trim() || FOOD_ARABIC[name] || null;
}
