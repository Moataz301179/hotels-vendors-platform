/**
 * HOVIN design tokens — three-theme semantic token system.
 *
 * THREE BINDING RULES (owner-stated, enforced by src/theme.spec.ts):
 *   1. "not to apply dark text over dark background, nor the opposite,
 *      not a light font over light background"
 *      → every text role is contrast-tested against every ground it can sit
 *        on (WCAG 2.2 AA, >= 4.5:1 for body text).
 *   2. "use always a polished visual pure oled layer on top"
 *      → `oled` is #000000 in all three themes and the top chrome
 *        (`headerBackground`) plus every overlay (`overlay`) are SOLID, opaque
 *        #000000 — the polished OLED layer replaces any floating surface.
 *   3. "and no glassmorphism"
 *      → no surface, sheet, scrim or navigation token may carry alpha. Every
 *        one is a 6-digit opaque hex; the spec fails on any rgba()/alpha value.
 *
 * WHITE is the standard brand theme and carries the current web app colours,
 * measured (Pillow-extracted) from the owner-supplied website reference:
 *   paper #FDFDFB · surface #F4F3ED · card #FFFFFF · ink #212325
 *   chrome #312E2F · cobalt #276AA9 · muted #6B6C6D · border #E5E5E7
 *
 * BLACK is the same brand palette laid over a pure OLED ground. Status steps
 * are lifted toward light until each clears 4.5:1 on the darkest surface it
 * can sit on.
 *
 * CHECKMATE ramps are the publicly documented Appetite UI foundation colours
 * (154 colours, read from their Figma file on 2 Oct 2026) — adopted as palette
 * values only, not as a component library. Every value carries its token name.
 * Appetite's own translucent `bg/glass`, `bg/scrim` and `glass/*` steps are
 * deliberately NOT used: they are glass, and glass is banned here.
 */

/** Layer 1 — primitives (raw brand colour values, measured). */
export const primitive = {
  paper: "#FDFDFB",
  surface: "#F4F3ED",
  card: "#FFFFFF",
  ink: "#212325",
  chrome: "#312E2F",
  cobalt: "#276AA9",
  cobaltSoft: "#E8F0F7",
  muted: "#6B6C6D",
  mutedSoft: "#A9A9A8",
  border: "#E5E5E7",
  borderStrong: "#C9C9C7",
  success: "#2F6B4F",
  successSoft: "#E7F1EB",
  warning: "#7A5F1A",
  warningSoft: "#F4ECDA",
  danger: "#A33A34",
  dangerSoft: "#F7E9E8",
  onDark: "#F5F5F4",
  onDarkMuted: "#A9A9A8",
  /** Pure OLED. Opaque — the polished top layer, never a scrim over content. */
  oled: "#000000",
} as const;

/** Appetite UI foundation steps used by CHECKMATE (documented values). */
export const appetite = {
  gray0: "#FFFFFF",
  gray50: "#F4F5F5",
  gray100: "#E9E9EA",
  gray200: "#D1D1D6",
  gray300: "#C7C7CC",
  gray400: "#AEAEB2",
  gray500: "#8E8E93",
  gray600: "#636366",
  gray700: "#48484A",
  gray950: "#0E0E0F",
  blue50: "#EFF6FF",
  blue500: "#155DFC",
  blue700: "#193CB8",
  blue950: "#132150",
  red50: "#FEF2F2",
  red700: "#C10007",
  orange50: "#FFF7ED",
  orange700: "#CA3500",
  green50: "#F0FDF4",
  green700: "#15803D",
  yellow500: "#FE9A00",
  purple500: "#7D52F4",
  pink500: "#FB4BA3",
  pink700: "#D0257A",
  teal500: "#22D3BB",
  teal700: "#178C7D",
  yellow700: "#BB4D00",
  sky800: "#1F7EAD",
  /** static/static-black-1000 — the only value that never switches mode. */
  staticBlack1000: "#000000",
} as const;

export type ThemeId = "white" | "black" | "checkmate";

/** Layer 2 — semantic roles. Components bind to these, never to primitives. */
export interface ThemeTokens {
  id: ThemeId;
  label: string;
  /** True when the theme sits on a dark ground. Drives status-bar content. */
  isDark: boolean;
  statusBarStyle: "light-content" | "dark-content";
  /** Pure OLED ground. Always #000000 — the deepest layer of the stack. */
  oled: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceHover: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  /** Text used on top of brand/accent fills. */
  textOnAccent: string;
  border: string;
  borderStrong: string;
  inputBackground: string;
  brandPrimary: string;
  brandSecondary: string;
  accent: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  focus: string;
  selected: string;
  disabled: string;
  /** The pure OLED layer on top: header chrome. Opaque #000000 in all themes. */
  headerBackground: string;
  headerText: string;
  headerTextMuted: string;
  /** Modal/sheet scrim — opaque, never a translucent wash. */
  overlay: string;
  overlayBorder: string;
  shadowColor: string;
  navigationBackground: string;
  navigationSelected: string;
  navigationSelectedText: string;
  tableHeader: string;
  tableRow: string;
  chartPalette: readonly string[];
}

/**
 * Theme 1 — WHITE. The standard brand theme (current web app colours).
 * Default. Light grounds, dark ink, OLED header.
 */
const white: ThemeTokens = {
  id: "white",
  label: "White",
  isDark: false,
  // The safe-area strip above the header shows the page colour, not the OLED
  // layer, so the bar carries dark content on a light ground.
  statusBarStyle: "dark-content",
  oled: primitive.oled,
  background: primitive.paper,
  surface: primitive.surface,
  surfaceElevated: primitive.card,
  surfaceHover: "#EDEBE4",
  textPrimary: primitive.ink,
  textSecondary: "#5A5B5C",
  // Brand muted (#6B6C6D) misses AA by 0.09 on the hover surface, so muted
  // text steps one notch darker. Everything else keeps the measured value.
  textMuted: "#67686A",
  textOnAccent: "#FFFFFF",
  border: primitive.border,
  borderStrong: primitive.borderStrong,
  inputBackground: primitive.card,
  brandPrimary: primitive.cobalt,
  brandSecondary: primitive.cobaltSoft,
  accent: primitive.cobalt,
  success: primitive.success,
  successSoft: primitive.successSoft,
  warning: primitive.warning,
  warningSoft: primitive.warningSoft,
  danger: primitive.danger,
  dangerSoft: primitive.dangerSoft,
  info: primitive.cobalt,
  infoSoft: primitive.cobaltSoft,
  focus: primitive.cobalt,
  selected: primitive.cobaltSoft,
  disabled: primitive.borderStrong,
  headerBackground: primitive.oled,
  headerText: primitive.onDark,
  headerTextMuted: primitive.onDarkMuted,
  overlay: primitive.oled,
  overlayBorder: primitive.oled,
  shadowColor: primitive.oled,
  navigationBackground: primitive.card,
  navigationSelected: primitive.cobalt,
  navigationSelectedText: "#FFFFFF",
  tableHeader: primitive.surface,
  tableRow: primitive.card,
  chartPalette: [
    primitive.cobalt,
    primitive.ink,
    primitive.success,
    primitive.warning,
    primitive.danger,
    primitive.muted,
    "#48484A",
    "#7A7A8C",
  ],
};

/**
 * Theme 2 — BLACK. The same brand palette over a pure OLED ground (#000000).
 * Surfaces step up from the ground so a card stays distinguishable from black;
 * status steps are lifted until each clears 4.5:1 on the darkest surface.
 */
const black: ThemeTokens = {
  id: "black",
  label: "Black",
  isDark: true,
  statusBarStyle: "light-content",
  oled: primitive.oled,
  background: "#000000",
  surface: "#0B0B0E",
  surfaceElevated: "#15151A",
  surfaceHover: "#1C1C22",
  textPrimary: primitive.onDark,
  textSecondary: primitive.onDarkMuted,
  // Lifted from brand muted (#6B6C6D) until it clears AA on #15151A.
  textMuted: "#9090A8",
  textOnAccent: "#0A0A0C",
  border: "#24242B",
  borderStrong: "#35353E",
  inputBackground: "#0B0B0E",
  // Brand cobalt lifted for legible contrast against a pure OLED ground.
  brandPrimary: "#5C9BD1",
  brandSecondary: "#14283A",
  accent: "#5C9BD1",
  success: "#4F9A74",
  successSoft: "#0F1F18",
  warning: "#C2A03A",
  warningSoft: "#1E1A0D",
  danger: "#D4635C",
  dangerSoft: "#1F0F0E",
  info: "#5C9BD1",
  infoSoft: "#14283A",
  focus: "#5C9BD1",
  selected: "#14283A",
  disabled: "#2A2A31",
  headerBackground: primitive.oled,
  headerText: primitive.onDark,
  headerTextMuted: primitive.onDarkMuted,
  overlay: primitive.oled,
  overlayBorder: "#24242B",
  shadowColor: primitive.oled,
  navigationBackground: "#0B0B0E",
  navigationSelected: "#5C9BD1",
  navigationSelectedText: "#0A0A0C",
  tableHeader: "#15151A",
  tableRow: "#0B0B0E",
  chartPalette: [
    "#5C9BD1",
    primitive.onDark,
    "#4F9A74",
    "#C2A03A",
    "#D4635C",
    "#A9A9A8",
    "#9090A8",
    "#6E7BA8",
  ],
};

/**
 * Theme 3 — CHECKMATE. A deliberately different palette sourced from the
 * external reference libraries (Appetite UI published ramps, token names in
 * comments). Status steps use each family's `dark-950`/700 step so text stays
 * readable on the light grounds — the vivid `base-500` steps remain in the
 * chart palette, where 3:1 is the bar.
 */
const checkmate: ThemeTokens = {
  id: "checkmate",
  label: "Checkmate",
  isDark: false,
  // The safe-area strip above the header shows the page colour, not the OLED
  // layer, so the bar carries dark content on a light ground.
  statusBarStyle: "dark-content",
  oled: primitive.oled,
  background: appetite.gray50, // bg/weak-50
  surface: appetite.gray0, // bg/white-0
  surfaceElevated: appetite.gray0, // bg/raised
  surfaceHover: appetite.gray100, // gray/100
  textPrimary: appetite.gray950, // text/strong-950
  textSecondary: appetite.gray700, // text/sub-700
  textMuted: appetite.gray600, // gray/600
  textOnAccent: "#FFFFFF", // text/on-color/strong
  border: appetite.gray200, // border/sub-200
  borderStrong: appetite.gray400, // gray/400
  inputBackground: appetite.gray0,
  brandPrimary: appetite.blue500, // brand/base
  brandSecondary: appetite.blue50, // brand/lighter
  accent: appetite.blue500,
  success: appetite.green700, // green/700 — text-safe on light grounds
  successSoft: appetite.green50, // state/success/lighter-50
  warning: appetite.orange700, // orange/700 — orange, never gold
  warningSoft: appetite.orange50, // state/warning/lighter-50
  danger: appetite.red700, // state/error/dark-700
  dangerSoft: appetite.red50, // state/error/lighter-50
  info: appetite.blue700, // brand/dark
  infoSoft: appetite.blue50,
  focus: appetite.blue500,
  selected: appetite.blue50,
  disabled: appetite.gray300, // gray/300
  headerBackground: primitive.oled, // static/static-black-1000
  headerText: appetite.gray0,
  headerTextMuted: appetite.gray400,
  overlay: primitive.oled, // static/static-black-1000 — opaque, not bg/scrim
  overlayBorder: appetite.gray0,
  shadowColor: appetite.gray950,
  navigationBackground: appetite.gray0,
  navigationSelected: appetite.blue500,
  navigationSelectedText: "#FFFFFF",
  tableHeader: appetite.gray50,
  tableRow: appetite.gray0,
  chartPalette: [
    appetite.blue500, // chart/series-1
    appetite.purple500, // chart/series-2
    // Appetite's own series-3/4 (teal/500, yellow/500) sit below 3:1 on this
    // background, so the deeper ramp steps carry the series instead. The hue
    // is theirs; only the step moves.
    appetite.teal700, // teal/700
    appetite.yellow700, // yellow/700
    appetite.sky800, // sky/800
    appetite.pink700, // pink/700
    appetite.orange700, // orange/700
    appetite.gray600, // gray/600
  ],
};

/** Layer 3 — the three named themes. */
export const THEMES = { white, black, checkmate } as const;

export const THEME_IDS = ["white", "black", "checkmate"] as const;

export const DEFAULT_THEME_ID: ThemeId = "white";

/** The theme the running app is currently bound to. */
let activeThemeId: ThemeId = DEFAULT_THEME_ID;

export function getActiveThemeId(): ThemeId {
  return activeThemeId;
}

/** Called by the provider when the operator switches theme. */
export function setActiveThemeId(id: ThemeId): void {
  activeThemeId = id;
}

/** Resolve a theme id to its token set, falling back to the default. */
export function getTheme(id: ThemeId | string | null | undefined): ThemeTokens {
  if (id === "black" || id === "checkmate" || id === "white") return THEMES[id];
  return THEMES[DEFAULT_THEME_ID];
}

/**
 * Layer 3b — theme-reactive stylesheets.
 *
 * `styles.foo` is read at render time, so the value follows the active theme
 * instead of being frozen at module evaluation. The built sheet is cached per
 * theme id, so switching rebuilds once per stylesheet, not once per access.
 *
 * Deliberately does not call StyleSheet.create — plain objects are valid RN
 * styles, and keeping react-native out of this module lets the token contract
 * be executed by a plain Node test runner.
 */
export function themedStyles<const T extends Record<string, unknown>>(factory: (theme: ThemeTokens) => T): T {
  let cache: { id: ThemeId; value: T } | null = null;

  const build = (): T => {
    const id = getActiveThemeId();
    if (!cache || cache.id !== id) {
      cache = { id, value: factory(getTheme(id)) };
    }
    return cache.value;
  };

  return new Proxy({} as T, {
    get(_target, key) {
      if (typeof key !== "string") return undefined;
      const value = build() as Record<string, unknown>;
      return value[key];
    },
    has(_target, key) {
      return typeof key === "string" && key in (build() as Record<string, unknown>);
    },
    ownKeys() {
      return Reflect.ownKeys(build() as Record<string, unknown>);
    },
    getOwnPropertyDescriptor(_target, key) {
      const value = build() as Record<string, unknown>;
      if (!(key in value)) return undefined;
      return { enumerable: true, configurable: true, writable: true, value: value[key as string] };
    },
  });
}

/**
 * Live token view for a screen that named its colours before the semantic
 * roles existed.
 *
 * A screen with its own local names (`canvas`, `accentWash`, …) maps them onto
 * the semantic roles here and gets back a proxy that follows the active theme —
 * the same guarantee as `themedStyles`, without renaming every usage.
 */
export function liveTokens<M extends Record<string, keyof ThemeTokens>>(mapping: M): Record<keyof M, string> {
  return new Proxy({} as Record<keyof M, string>, {
    get(_target, key) {
      if (typeof key !== "string") return undefined;
      const role = mapping[key] as keyof ThemeTokens | undefined;
      if (!role) return undefined;
      return getTheme(getActiveThemeId())[role] as unknown as string;
    },
  });
}

/**
 * Legacy flat token names, mapped onto the semantic roles of the ACTIVE theme.
 *
 * Existing screens read `theme.paper`, `theme.cobalt`, … — those names stay,
 * but they now resolve live, so a screen written before theming exists still
 * follows the theme without being rewritten.
 */
const FLAT_ALIASES: Record<string, keyof ThemeTokens> = {
  paper: "background",
  surface: "surface",
  card: "surfaceElevated",
  ink: "textPrimary",
  chrome: "headerBackground",
  cobalt: "brandPrimary",
  cobaltSoft: "brandSecondary",
  muted: "textSecondary",
  mutedSoft: "textMuted",
  border: "border",
  borderStrong: "borderStrong",
  success: "success",
  successSoft: "successSoft",
  warning: "warning",
  warningSoft: "warningSoft",
  danger: "danger",
  dangerSoft: "dangerSoft",
  onDark: "headerText",
  onDarkMuted: "headerTextMuted",
  scrim: "overlay",
  accent: "brandPrimary",
  accentSoft: "brandSecondary",
  accentInk: "textOnAccent",
};

export const theme = new Proxy({} as Record<string, string>, {
  get(_target, key) {
    if (typeof key !== "string") return undefined;
    const tokens = getTheme(getActiveThemeId()) as unknown as Record<string, unknown>;
    const role = (FLAT_ALIASES[key] ?? key) as string;
    const value = tokens[role];
    return typeof value === "string" ? value : undefined;
  },
});

export type Theme = typeof theme;

/** Minimum comfortable touch target (pt). */
export const TOUCH_TARGET = 44;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
} as const;

export const typography = {
  eyebrow: { fontSize: 10, letterSpacing: 1.2, textTransform: "uppercase" as const },
  title: { fontSize: 24, lineHeight: 30 },
  section: { fontSize: 17, lineHeight: 22 },
  body: { fontSize: 14, lineHeight: 20 },
  meta: { fontSize: 12, lineHeight: 17 },
  action: { fontSize: 15, lineHeight: 20 },
} as const;

/**
 * Motion — shared across all themes. Kept short so the interface stays a tool,
 * not a toy.
 */
export const motion = {
  durationFast: 120,
  durationBase: 180,
  durationSlow: 260,
  easing: "cubic-bezier(0.2, 0, 0.2, 1)" as const,
} as const;

/** Icon sizes — paired with TOUCH_TARGET for hit areas. */
export const iconSize = {
  sm: 16,
  md: 20,
  lg: 24,
} as const;

/** Shadow steps — elevation only, never used as a background fill. */
export const shadow = {
  sm: { elevation: 1, shadowOpacity: 0.06, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  md: { elevation: 3, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  lg: { elevation: 6, shadowOpacity: 0.1, shadowRadius: 16, shadowOffset: { width: 0, height: 4 } },
} as const;
