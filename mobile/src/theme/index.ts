import { Platform, type TextStyle, type ViewStyle } from "react-native";

/**
 * Color allocation (owner direction 2026-12-25, matched to the live HV tokens):
 * - Purple + black base — exactly as the current HOVIN logo (`#7A4E9C` on
 *   rich-black `#111111`); the live site already carries the same purple
 *   family (`#A18AA3` border, `#846F86` button on hotelsvendors.com)
 * - Ivory `#F2EEE8` from DESIGN.md — light surfaces and text on dark
 * - The HV action green `#0A7517` stays the CTA overlay fill
 * - White fonts on dark grounds (owner rule, 2026-12-25)
 * - Charcoal for panels inside the black ground
 *
 * OLED ground (owner direction 2026-12-26): the page ground is true black
 * `#000000` — on an OLED iPhone every black pixel is off, so the base reads
 * as ink rather than grey and the screen saves power. Depth comes from a
 * surface ladder above it (`#0A0A0B` shade → `#0E0E10` sunken → `#141416`
 * panel → `#161619` raised) plus the ivory hairline frames, never from
 * lighter grey fills. The old `#111111` ground read as grey in daylight and
 * is retired.
 *
 * Typeface (owner rule): Plus Jakarta Sans for the whole app.
 * Titles use medium (500) and bold (700).
 */
export const colors = {
  /** Page ground — dark charcoal almost matte black (owner direction 2026-12-29). */
  paper: "#111111",
  paperDeep: "#111111",
  /** Sunken shade inside the ground. */
  paperMid: "#0D0D0D",
  /** Raised charcoal surface. */
  paperRaised: "#1A1A1A",
  /** Plain card fill — raised charcoal (black OLED widgets use panStyle). */
  card: "#161616",
  /** Pure white pan (catalog / notifications allow white with black font). */
  cardWhite: "#FFFFFF",
  chrome: "#111111",
  chromeText: "#FFFFFF",
  ink: "#FFFFFF",
  inkOnWhite: "#111111",
  muted: "#B9B3A7",
  mutedOnWhite: "#6F685D",
  line: "rgba(242,238,232,0.14)",
  lineSoft: "rgba(242,238,232,0.08)",
  lineOnWhite: "rgba(0,0,0,0.1)",
  /** Fine thin outline frame on pans. */
  frame: "rgba(242,238,232,0.16)",
  frameOnWhite: "rgba(0,0,0,0.18)",
  /** HOVIN tick purple — kept for the logo tick and accents. */
  blue: "#7A4E9C",
  blueStrong: "#7A4E9C",
  blueBright: "#7A4E9C",
  onBlue: "#ffffff",
  ice: "#7A4E9C",
  iceWash: "#1C1C1C",
  /** Secondary accent — special notifications only (unchanged owner rule). */
  lime: "#C6F34D",
  onLime: "#000000",
  /** Pale cream from the receiving reference — special notices, minimal use. */
  cream: "#f0f0d0",
  onCream: "#000000",
  /** HV action green — the CTA overlay fill. */
  green: "#0A7517",
  danger: "#ff8a7a",
  dangerSoft: "#5a2a24",
} as const;

/** OLED shade wash — near-black steps only, no grey lift. */
export const paperFade = ["#0D0D0D", "#111111", "#161616", "#111111"] as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 20,
  xl: 32,
} as const;

/** Apple system font (SF Pro on iOS; system-ui on web; Roboto on Android). */
const SYSTEM_FONT = Platform.select({ ios: "System", android: "sans-serif", default: "system-ui" }) as string;

export const fonts = {
  displayRegular: SYSTEM_FONT,
  displayMedium: SYSTEM_FONT,
  displaySemibold: SYSTEM_FONT,
  displayBold: SYSTEM_FONT,
  displayExtraBold: SYSTEM_FONT,
  bodyRegular: SYSTEM_FONT,
  bodyMedium: SYSTEM_FONT,
  bodySemibold: SYSTEM_FONT,
  bodyBold: SYSTEM_FONT,
  regular: SYSTEM_FONT,
  medium: SYSTEM_FONT,
  semibold: SYSTEM_FONT,
  bold: SYSTEM_FONT,
} as const;

export const type = {
  hero: {
    fontFamily: fonts.displayBold,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: Platform.OS === "web" ? ("700" as const) : undefined,
    letterSpacing: -0.6,
  },
  title: {
    fontFamily: fonts.displayBold,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: Platform.OS === "web" ? ("700" as const) : undefined,
    letterSpacing: -0.35,
  },
  headline: {
    fontFamily: fonts.displayMedium,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: Platform.OS === "web" ? ("500" as const) : undefined,
    letterSpacing: -0.15,
  },
  body: {
    fontFamily: fonts.bodyRegular,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "400",
    letterSpacing: -0.05,
  },
  label: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "400",
    letterSpacing: 0.1,
  },
  caption: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "400",
    letterSpacing: 0.2,
  },
} as const satisfies Record<string, TextStyle>;

export const radius = {
  sm: 12,
  md: 16,
  lg: 20,
  pill: 999,
} as const;

/**
 * OLED widget system (owner direction 2026-12-29):
 * - the page ground stays sand beige with white space;
 * - boxes/widgets are black OLED panels with white text;
 * - frames carry a thin animated-look neon radiance, allowed colours only:
 *   yellow, orange, purple, turquoise. Similar behaviours share a colour,
 *   variants may use a different neon colour — never a row of mixed neon;
 * - no light-purple background fills; dark purple is only a layered effect
 *   under white text.
 */
export const neon = {
  purple: "#BF5AF2",
  yellow: "#FFD60A",
  orange: "#FF9F0A",
  turquoise: "#40E0D0",
  // Note: literal colours below are confined to this file (theme tokens).
  frame: "rgba(191,90,242,0.38)",
  iconFrame: "rgba(191,90,242,0.5)",
  // Restrained bloom (owner direction 2026-12-29): a thin radiant hairline,
  // not a nightclub glow. Low opacity, short radius, minimal elevation.
  glow: {
    shadowColor: "#BF5AF2",
    shadowOpacity: 0.14,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
    elevation: 1,
  } as ViewStyle,
  iconGlow: {
    shadowColor: "#BF5AF2",
    shadowOpacity: 0.2,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 0 },
    elevation: 2,
  } as ViewStyle,
} as const;

/** Neon frame helpers for the allowed colours (same behaviour -> same colour). */
export const neonFrame = (color: string) => ({
  shadowColor: color,
  shadowOpacity: 0.14,
  shadowRadius: 4,
  shadowOffset: { width: 0, height: 0 },
  elevation: 1,
}) as ViewStyle;

/** Shared icon tile: black OLED ground, thin neon outline and its bloom. */
export const neonIconTile: ViewStyle = {
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: "#0A0A0A",
  borderWidth: 1,
  borderColor: neon.iconFrame,
  ...neon.iconGlow,
};

/** Primary pan — charcoal fill + fine thin outline frame with neon hairline. */
export const panStyle: ViewStyle = {
  backgroundColor: "#000000",
  borderRadius: radius.lg,
  padding: space.lg,
  borderWidth: 1,
  borderColor: neon.frame,
  ...neon.glow,
};

/** Secondary pan — white fill + fine thin outline (when two pans share a screen). */
export const panWhiteStyle: ViewStyle = {
  backgroundColor: colors.cardWhite,
  borderRadius: radius.lg,
  padding: space.lg,
  borderWidth: 1,
  borderColor: colors.frameOnWhite,
};

export const chipStyle: ViewStyle = {
  backgroundColor: colors.card,
  borderRadius: radius.pill,
  paddingHorizontal: space.md,
  paddingVertical: 10,
  borderWidth: 1,
  borderColor: neon.frame,
  ...neon.glow,
};

export const pillCtaStyle: ViewStyle = {
  minHeight: 52,
  borderRadius: radius.pill,
  paddingHorizontal: space.lg,
  borderWidth: 0,
};

/** Light type on green CTA fills. */
export const onBlueType: TextStyle = {
  fontFamily: fonts.bodyRegular,
  fontSize: 16,
  lineHeight: 22,
  fontWeight: "400",
  letterSpacing: 0.05,
  color: colors.onBlue,
};
