import { Platform, type TextStyle, type ViewStyle } from "react-native";

/**
 * HOVIN mobile uses the same owner tokens as the web application's dark theme.
 * Existing receiving screens keep their semantic aliases during migration.
 * Geometry is intentionally square to match the website's architectural UI.
 */
export const themeTokens = {
  bgCanvas: "#716E6A",
  bgSurface: "#1F1F1F",
  bgElevated: "#1F1F1F",
  bgHeader: "#1E1A15",
  borderSubtle: "#81899C",
  textPrimary: "#FFFFFF",
  textSecondary: "#E5E7EB",
  textMuted: "#94A3B8",
  buttonBg: "#FFFFFF",
  buttonText: "#0D0F12",
  statusVerified: "#22C55E",
  danger: "#B0432F",
  badgeBg: "#E8D8A6",
  badgeText: "#000000",
  overlay: "rgba(0, 0, 0, 0.64)",
  accentWash: "rgba(255, 255, 255, 0.08)",
  verifiedWash: "rgba(34, 197, 94, 0.12)",
  dangerWash: "rgba(176, 67, 47, 0.16)",
} as const;

export const colors = {
  paper: themeTokens.bgCanvas,
  paperDeep: themeTokens.bgCanvas,
  paperMid: themeTokens.bgSurface,
  paperRaised: themeTokens.bgElevated,
  card: themeTokens.bgSurface,
  cardWhite: themeTokens.bgSurface,
  chrome: themeTokens.bgHeader,
  chromeText: themeTokens.textPrimary,
  ink: themeTokens.textPrimary,
  inkOnWhite: themeTokens.textPrimary,
  muted: themeTokens.textSecondary,
  mutedOnWhite: themeTokens.textSecondary,
  line: themeTokens.borderSubtle,
  lineSoft: themeTokens.borderSubtle,
  lineOnWhite: themeTokens.borderSubtle,
  frame: themeTokens.borderSubtle,
  frameOnWhite: themeTokens.borderSubtle,
  blue: themeTokens.buttonBg,
  blueStrong: themeTokens.buttonBg,
  blueBright: themeTokens.buttonBg,
  onBlue: themeTokens.buttonText,
  ice: themeTokens.buttonBg,
  iceWash: themeTokens.accentWash,
  lime: themeTokens.statusVerified,
  onLime: themeTokens.buttonText,
  cream: themeTokens.badgeBg,
  onCream: themeTokens.badgeText,
  green: themeTokens.statusVerified,
  danger: themeTokens.danger,
  dangerSoft: themeTokens.dangerWash,
  accentWash: themeTokens.accentWash,
  verifiedWash: themeTokens.verifiedWash,
  dangerWash: themeTokens.dangerWash,
  overlay: themeTokens.overlay,
  scrimTop: "rgba(31, 31, 31, 0.05)",
  scrimMid: "rgba(31, 31, 31, 0.88)",
  scrimBottom: "rgba(31, 31, 31, 0.98)",
} as const;

/** Layered website surfaces; no unrelated charcoal hue is introduced. */
export const paperFade = [themeTokens.bgHeader, themeTokens.bgSurface, themeTokens.bgCanvas, themeTokens.bgSurface] as const;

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
  sm: 0,
  md: 0,
  lg: 0,
  pill: 0,
} as const;

/** Primary pan — website surface token + thin outline frame. */
export const panStyle: ViewStyle = {
  backgroundColor: colors.card,
  borderRadius: radius.lg,
  padding: space.lg,
  borderWidth: 1,
  borderColor: colors.frame,
};

/** Secondary panel — the same semantic surface and outline treatment. */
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
