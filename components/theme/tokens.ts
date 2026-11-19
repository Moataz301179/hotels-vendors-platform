/**
 * HotelsVendors Design System tokens — per DESIGN.md
 * Warm paper & cool mist surfaces against charcoal; ice blue/cobalt signals; 4pt grid.
 * Plus Jakarta Sans locked (user override). Arabic: Cairo fallback.
 */

export const HV_THEME = {
  // ─── Dark Mode (Dashboards — warm paper / neutral / ice & cobalt) ───
  dark: {
    background: "#FAFAFA",        // paper-100
    surface: "#F5F5F5",            // paper-100 elevated / card surface
    surfaceHover: "#E5E5E5",
    text: {
      primary: "#111827",          // slate-950 (on paper bg)
      secondary: "#6B7280",        // slate-500
      muted: "#9CA3AF",            // slate-400
    },
    border: {
      subtle: "rgba(0, 0, 0, 0.08)",
      visible: "rgba(0, 0, 0, 0.12)",
      accent: "rgba(96, 165, 250, 0.35)",   // ice-400
    },
    accent: {
      base: "#06B6D4",             // ice-400
      hover: "#0891B2",            // ice-500
      muted: "rgba(96, 165, 250, 0.12)",
    },
    // ─── Status ramps per DESIGN.md ───
    status: {
      positive: "rgba(34, 197, 160, 0.12)",   // emerald-100 / verified
      positiveText: "#10B981",               // emerald-500
      destructive: "rgba(239, 68, 68, 0.12)", // red-100 / error
      destructiveText: "#EF4444",            // red-500
    },
  },
  // ─── Light Mode (Marketplace / Swiss Light) ───
  light: {
    background: "#FFFFFF",
    surface: "#FFFFFF",
    surfaceHover: "#F9FAFB",
    text: {
      primary: "#111827",          // slate-950
      secondary: "#6B7280",        // slate-500
      muted: "#9CA3AF",            // slate-400
    },
    border: {
      subtle: "rgba(0, 0, 0, 0.06)",
      visible: "rgba(0, 0, 0, 0.10)",
      accent: "rgba(96, 165, 250, 0.35)",
    },
    accent: {
      base: "#06B6D4",             // ice-400
      hover: "#0891B2",            // ice-500
      muted: "rgba(96, 165, 250, 0.12)",
    },
    // ─── Status ramps per DESIGN.md ───
    status: {
      positive: "rgba(34, 197, 160, 0.12)",
      positiveText: "#10B981",
      destructive: "rgba(239, 68, 68, 0.12)",
      destructiveText: "#EF4444",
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