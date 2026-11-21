import { Platform, type TextStyle, type ViewStyle } from "react-native";

/**
 * Color allocation (owner rules + exact Dribbble receiving reference sample):
 * - Page field `#303030` soft charcoal; near-black `#101010` is reserved for
 *   the chrome/sidebar so every page keeps a permanent contrast boundary
 * - Grey pans/fields with a fine thin outline frame
 * - When a screen has two pans, the other (secondary) pan is white fill
 * - `#5090F0` for CTA fills only — regular (non-bold) black type on the fill
 * - Pale cream `#F0F0D0` is reserved for special notices only (minimal use)
 * - Blue is never used for text on grey, and never as a full content pan fill
 * - Yellow type / yellow backfill rejected
 * - Large widgets stay short — title / facts / action
 *
 * Reference palette: #F0F0F0 off-white · #303030 charcoal · #101010 frame ·
 * #5090F0 action blue · #F0F0D0 pale cream. No new hues are introduced.
 *
 * Typeface (owner rule): Plus Jakarta Sans for the whole app.
 * Titles use medium (500) and bold (700).
 */
export const colors = {
  paper: "#303030",
  paperDeep: "#303030",
  paperMid: "#3a3a3a",
  paperRaised: "#454545",
  card: "#3a3a3a",
  /** Secondary pan fill when two pans share a screen. */
  cardWhite: "#ffffff",
  chrome: "#101010",
  chromeText: "#f0f0f0",
  ink: "#f0f0f0",
  inkOnWhite: "#1a1b1c",
  muted: "#c4c4c4",
  mutedOnWhite: "#5c5e60",
  line: "rgba(255,255,255,0.14)",
  lineSoft: "rgba(255,255,255,0.08)",
  lineOnWhite: "rgba(0,0,0,0.1)",
  /** Fine thin outline frame on pans (reference sample). */
  frame: "rgba(255,255,255,0.12)",
  frameOnWhite: "rgba(0,0,0,0.18)",
  blue: "#5090f0",
  blueStrong: "#5090f0",
  blueBright: "#5090f0",
  onBlue: "#000000",
  ice: "#5090f0",
  iceWash: "#3a3a3a",
  /** Secondary accent — special notifications only (unchanged owner rule). */
  lime: "#C6F34D",
  onLime: "#000000",
  /** Pale cream from the receiving reference — special notices, minimal use. */
  cream: "#f0f0d0",
  onCream: "#000000",
  green: "#4fa87a",
  danger: "#e0705c",
  dangerSoft: "#5a2a24",
} as const;

/** Soft charcoal wash only — stays around `#303030`, never into black. */
export const paperFade = ["#3a3a3a", "#303030", "#2c2c2c", "#303030"] as const;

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
