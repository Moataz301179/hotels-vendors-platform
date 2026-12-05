import { Platform, type TextStyle, type ViewStyle } from "react-native";

/**
 * HOVIN colour values, as set by the owner in his own colour picker.
 *
 * Dark ground #0A090C, primary CTA #0A7517.
 * Light screen #DAD8D8 with #473F50 CTA.
 *
 * No blue. No lime. No invented hues: a screen that needs a colour not listed
 * here goes to the owner rather than adding one in this file.
 *
 * Where a pair fails contrast it is reported to the owner, never lightened here.
 *
 * Typeface: Plus Jakarta Sans.
 */
export const colors = {
  paper: "#0A090C",
  paperDeep: "#0A090C",
  paperMid: "#0A090C",
  paperRaised: "#0A090C",
  card: "#0A090C",
  /** Secondary pan fill when two pans share a screen. */
  cardWhite: "#DAD8D8",
  chrome: "#0A090C",
  chromeText: "#DAD8D8",
  ink: "#DAD8D8",
  inkOnWhite: "#0A090C",
  muted: "#c4c4c4",
  mutedOnWhite: "#473F50",
  line: "rgba(255,255,255,0.14)",
  lineSoft: "rgba(255,255,255,0.08)",
  lineOnWhite: "rgba(0,0,0,0.1)",
  /** Fine thin outline frame on pans (reference sample). */
  frame: "rgba(255,255,255,0.12)",
  frameOnWhite: "rgba(0,0,0,0.18)",
  blue: "#0A7517",
  blueStrong: "#0A7517",
  blueBright: "#0A7517",
  onBlue: "#000000",
  ice: "#0A7517",
  iceWash: "#0A090C",
  /** Secondary accent — special notifications only (unchanged owner rule). */
  lime: "#0A7517",
  onLime: "#000000",
  /** Pale cream from the receiving reference — special notices, minimal use. */
  cream: "#f0f0d0",
  onCream: "#000000",
  green: "#4fa87a",
  danger: "#e0705c",
  dangerSoft: "#5a2a24",
} as const;

/** Soft charcoal wash only — stays around `#303030`, never into black. */
export const paperFade = ["#0A090C", "#0A090C", "#2c2c2c", "#0A090C"] as const;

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

/** Primary pan — charcoal fill + fine thin outline frame. */
export const panStyle: ViewStyle = {
  backgroundColor: colors.card,
  borderRadius: radius.lg,
  padding: space.lg,
  borderWidth: 1,
  borderColor: colors.frame,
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
  borderColor: colors.frame,
};

export const pillCtaStyle: ViewStyle = {
  minHeight: 52,
  borderRadius: radius.pill,
  paddingHorizontal: space.lg,
  borderWidth: 0,
};

/** Regular (non-bold) black type on light-blue CTA fills. */
export const onBlueType: TextStyle = {
  fontFamily: fonts.bodyRegular,
  fontSize: 16,
  lineHeight: 22,
  fontWeight: "400",
  letterSpacing: 0.05,
  color: colors.onBlue,
};
