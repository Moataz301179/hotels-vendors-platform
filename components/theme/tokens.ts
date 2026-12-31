/**
 * HotelsVendors Design System tokens — per DESIGN.md
 * Warm paper and neutral surfaces against charcoal; green signal accent; 4pt grid.
 * Plus Jakarta Sans locked (user override). Arabic: Cairo fallback.
 */

export const HV_THEME = {
  // ─── Dark Mode (Dashboards — warm paper / neutral / ice & cobalt) ───
  dark: {
    background: "var(--pal-ivory)",        // paper-100 (ivory #F2EEE8)
    surface: "var(--pal-charcoal)",         // paper-100 elevated / card surface
    surfaceHover: "var(--pal-stone)",
    text: {
      primary: "var(--ink)",          // deep charcoal/black typography
      secondary: "var(--pal-gray)",        // warm gray muted text
      muted: "var(--pal-gray)",            // warm gray muted text
    },
    border: {
      subtle: "rgba(0, 0, 0, 0.08)",
      visible: "rgba(0, 0, 0, 0.12)",
      accent: "rgba(10, 117, 23, 0.35)",
    },
    accent: {
      base: "var(--pal-sage)",
      hover: "var(--pal-black)",
      muted: "rgba(10, 117, 23, 0.12)",
    },
    // ─── Status ramps per DESIGN.md ───
    status: {
      positive: "rgba(34, 197, 160, 0.12)",
      positiveText: "var(--pal-sage)",
      destructive: "rgba(239, 68, 68, 0.12)",
      destructiveText: "var(--ink)",
    },
  },
  // ─── Light Mode (Marketplace / Swiss Light) ───
  light: {
    background: "var(--pal-ivory)",
    surface: "var(--pal-ivory)",
    surfaceHover: "var(--pal-ivory)",
    text: {
      primary: "var(--ink)",
      secondary: "var(--pal-gray)",
      muted: "var(--pal-gray)",
    },
    border: {
      subtle: "rgba(0, 0, 0, 0.06)",
      visible: "rgba(0, 0, 0, 0.10)",
      accent: "rgba(10, 117, 23, 0.35)",
    },
    accent: {
      base: "var(--pal-sage)",
      hover: "var(--pal-black)",
      muted: "rgba(10, 117, 23, 0.12)",
    },
    // ─── Status ramps per DESIGN.md ───
    status: {
      positive: "rgba(34, 197, 160, 0.12)",
      positiveText: "var(--pal-sage)",
      destructive: "rgba(239, 68, 68, 0.12)",
      destructiveText: "var(--ink)",
    },
  },
  // ─── Typography (Plus Jakarta Sans, user-locked) ───
  font: {
    family: '"Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
    arabic: '"Cairo", "Plus Jakarta Sans", ui-sans-serif, sans-serif',
    size: {
      xs: "0.75rem",
      sm: "0.875rem",
      base: "1rem",
      md: "1.125rem",
      lg: "1.25rem",
      xl: "1.5rem",
      "2xl": "2rem",
      "3xl": "2.5rem",
      "4xl": "3rem",
    },
    weight: {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
  },
  // ─── Spacing (4pt grid base: 0.25rem = 4px) ───
  space: {
    xs: "0.25rem",   // 4px grid unit
    sm: "0.5rem",    // 8px
    md: "1rem",      // 16px
    lg: "1.5rem",    // 24px
    xl: "2rem",      // 32px
    "2xl": "3rem",   // 48px
    "3xl": "4rem",   // 64px
    "4xl": "5rem",   // 80px
  },
  // ─── Layout ───
  layout: {
    headerHeight: "64px",
    sidebarWidth: "280px",
    containerMax: "1320px",   // DESIGN.md max
    borderWidth: "1px",
    borderRadius: {
      sm: "4px",
      md: "8px",
      lg: "12px",
      xl: "16px",
      full: "9999px",
    },
  },
} as const;
