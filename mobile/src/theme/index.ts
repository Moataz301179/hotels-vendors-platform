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
  /** Page ground — true OLED black. */
  paper: "#000000",
  paperDeep: "#000000",
  /** Sunken shade inside the ground (gradient top, wells). */
  paperMid: "#0E0E10",
  /** Raised surface — the top step of the ladder. */
  paperRaised: "#161619",
  /** Panel fill — one clear step above the ground. */
  card: "#141416",
  /** Secondary pan fill when two pans share a screen — ivory from DESIGN.md. */
  cardWhite: "#F2EEE8",
  chrome: "#000000",
  chromeText: "#ffffff",
  ink: "#ffffff",
  inkOnWhite: "#111111",
  muted: "#9B9A9A",
  mutedOnWhite: "#5c5e60",
  line: "rgba(242,238,232,0.14)",
  lineSoft: "rgba(242,238,232,0.08)",
  lineOnWhite: "rgba(0,0,0,0.1)",
  /** Fine thin outline frame on pans. */
  frame: "rgba(242,238,232,0.12)",
  frameOnWhite: "rgba(0,0,0,0.18)",
  /** Brand purple — exactly the logo color. */
  blue: "#7A4E9C",
  blueStrong: "#7A4E9C",
  blueBright: "#7A4E9C",
  onBlue: "#ffffff",
  ice: "#7A4E9C",
  iceWash: "#0E0E10",
  /** Secondary accent — special notifications only (unchanged owner rule). */
  lime: "#C6F34D",
  onLime: "#000000",
  /** Pale cream from the receiving reference — special notices, minimal use. */
  cream: "#f0f0d0",
  onCream: "#000000",
  /** HV action green — the CTA overlay fill. */
  green: "#0A7517",
  danger: "#e0705c",
  dangerSoft: "#5a2a24",
} as const;

/** OLED shade wash — near-black steps only, no grey lift. */
export const paperFade = ["#0A0A0B", "#000000", "#050505", "#000000"] as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 20,
  xl: 32,
} as const;

export const fonts = {
  displayRegular: "PlusJakartaSans_400Regular",
  displayMedium: "PlusJakartaSans_500Medium",
  displaySemibold: "PlusJakartaSans_600SemiBold",
  displayBold: "PlusJakartaSans_700Bold",
  displayExtraBold: "PlusJakartaSans_700Bold",
  bodyRegular: "PlusJakartaSans_400Regular",
  bodyMedium: "PlusJakartaSans_500Medium",
  bodySemibold: "PlusJakartaSans_600SemiBold",
  bodyBold: "PlusJakartaSans_700Bold",
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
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
 * Thin neon hairline (owner direction 2026-12-29): the widget frame and icon
 * border carry a faint brand-purple glow — almost invisible on the OLED ground,
 * but always present as a thin layer that separates the polished surfaces.
 */
export const neon = {
  /** Widget / pan frame: a thin purple-tinted hairline over the ivory frame. */
  frame: "rgba(122, 78, 156, 0.42)",
  /** Icon border: a step brighter so the glyph tile still reads as a frame. */
  iconFrame: "rgba(122, 78, 156, 0.62)",
  /** Soft outer bloom for widget frames. */
  glow: {
    shadowColor: colors.blue,
    shadowOpacity: 0.32,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 2,
  } as ViewStyle,
  /** Slightly stronger bloom for icon tiles and accent cards. */
  iconGlow: {
    shadowColor: colors.blue,
    shadowOpacity: 0.5,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 3,
  } as ViewStyle,
} as const;

/** Shared icon tile: purple wash, thin neon outline and its bloom. */
export const neonIconTile: ViewStyle = {
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: "rgba(122,78,156,0.16)",
  borderWidth: 1,
  borderColor: neon.iconFrame,
  ...neon.iconGlow,
};

/** Primary pan — charcoal fill + fine thin outline frame with neon hairline. */
export const panStyle: ViewStyle = {
  backgroundColor: colors.card,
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
