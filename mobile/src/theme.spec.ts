import { describe, expect, it } from "vitest";
import {
  DEFAULT_THEME_ID,
  getActiveThemeId,
  getTheme,
  primitive,
  setActiveThemeId,
  theme as flatTheme,
  themedStyles,
  THEMES,
  THEME_IDS,
  TOUCH_TARGET,
  type ThemeId,
  type ThemeTokens,
} from "./theme";

/**
 * Executable contract for the three-theme system.
 *
 * Three owner-stated rules are enforced here, not in prose:
 *   1. never dark text on a dark ground, never light text on a light ground
 *      (WCAG 2.2 AA, >= 4.5:1 for text);
 *   2. the pure OLED layer is always on top and always opaque;
 *   3. no glassmorphism — no translucent fills anywhere in the token set.
 */

const SOLID = /^#[0-9a-fA-F]{6}$/;

function toRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function channelLuminance(value: number): number {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function luminance(hex: string): number {
  if (!SOLID.test(hex)) throw new Error(`expected a solid 6-digit hex, got "${hex}"`);
  const [r, g, b] = toRgb(hex);
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

/** Contrast ratio between two solid colours, 1 → 21. */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const AA_TEXT = 4.5;
const AA_CHART = 3.0;

/**
 * Grounds that body text legitimately sits on.
 *
 * `headerBackground` and `overlay` are excluded on purpose: they are the OLED
 * layer, and nothing writes body ink on them — the header carries its own
 * `headerText` / `headerTextMuted` pair, tested separately below. Pairing
 * `textPrimary` with the OLED layer is exactly the dark-on-dark mistake the
 * rule forbids, so the contract refuses to let those two meet silently.
 */
const TEXT_GROUNDS: Array<keyof ThemeTokens> = [
  "background",
  "surface",
  "surfaceElevated",
  "surfaceHover",
  "tableHeader",
  "tableRow",
  "navigationBackground",
];

/** Roles that must never carry alpha — the anti-glassmorphism rule. */
const OPAQUE_ROLES: Array<keyof ThemeTokens> = [
  "oled",
  "background",
  "surface",
  "surfaceElevated",
  "surfaceHover",
  "headerBackground",
  "navigationBackground",
  "overlay",
  "overlayBorder",
  "inputBackground",
  "brandPrimary",
  "successSoft",
  "warningSoft",
  "dangerSoft",
  "infoSoft",
  "selected",
  "disabled",
];

describe("HOVIN theme tokens", () => {
  it("defines exactly three themes: white, black, checkmate", () => {
    expect(THEME_IDS).toEqual(["white", "black", "checkmate"]);
    expect(Object.keys(THEMES).sort()).toEqual(["black", "checkmate", "white"]);
  });

  it("defaults to white, the brand-standard theme", () => {
    expect(DEFAULT_THEME_ID).toBe("white");
    expect(getTheme(null)).toBe(THEMES.white);
    expect(getTheme("bogus" as ThemeId)).toBe(THEMES.white);
    expect(getTheme("black")).toBe(THEMES.black);
    expect(getTheme("checkmate")).toBe(THEMES.checkmate);
  });

  it.each(THEME_IDS)("%s keeps the pure OLED ground at #000000", (id) => {
    expect(getTheme(id).oled).toBe("#000000");
  });

  it("keeps white on the measured website palette", () => {
    const w = THEMES.white;
    expect(w.background).toBe(primitive.paper);
    expect(w.surface).toBe(primitive.surface);
    expect(w.surfaceElevated).toBe(primitive.card);
    expect(w.textPrimary).toBe(primitive.ink);
    expect(w.brandPrimary).toBe(primitive.cobalt);
  });

  it("keeps the dark theme built on the same brand cobalt, not a new hue", () => {
    // BLACK must read as the same brand in the dark, so its hue family is the
    // lifted cobalt; only luminance changes.
    expect(THEMES.black.chartPalette[0]).toBe(THEMES.black.brandPrimary);
  });

  it("resolves a live active theme id", () => {
    const before = getActiveThemeId();
    try {
      setActiveThemeId("checkmate");
      expect(getActiveThemeId()).toBe("checkmate");
      expect(flatTheme.cobalt).toBe(THEMES.checkmate.brandPrimary);
      expect(flatTheme.paper).toBe(THEMES.checkmate.background);
      setActiveThemeId("black");
      expect(flatTheme.ink).toBe(THEMES.black.textPrimary);
    } finally {
      setActiveThemeId(before);
    }
  });

  it("rebuilds themedStyles when the theme changes", () => {
    const before = getActiveThemeId();
    try {
      const styles = themedStyles((t) => ({ card: { backgroundColor: t.surfaceElevated } }));
      setActiveThemeId("white");
      const white = styles.card.backgroundColor as string;
      setActiveThemeId("black");
      const black = styles.card.backgroundColor as string;
      expect(white).toBe(THEMES.white.surfaceElevated);
      expect(black).toBe(THEMES.black.surfaceElevated);
      expect(white).not.toBe(black);
    } finally {
      setActiveThemeId(before);
    }
  });
});

describe("rule 1 — no dark text on dark ground, no light text on light ground", () => {
  const textRoles: Array<keyof ThemeTokens> = ["textPrimary", "textSecondary", "textMuted"];

  it.each(THEME_IDS)("%s: every text role clears AA on every ground", (id) => {
    const t = getTheme(id);
    for (const fg of textRoles) {
      for (const bg of TEXT_GROUNDS) {
        const r = contrastRatio(t[fg] as string, t[bg] as string);
        expect(r, `${id}: ${String(fg)} on ${String(bg)} = ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(AA_TEXT);
      }
    }
  });

  it.each(THEME_IDS)("%s: accent fills carry readable text", (id) => {
    const t = getTheme(id);
    expect(
      contrastRatio(t.textOnAccent, t.brandPrimary),
      `${id}: textOnAccent on brandPrimary`,
    ).toBeGreaterThanOrEqual(AA_TEXT);
    expect(
      contrastRatio(t.navigationSelectedText, t.navigationSelected),
      `${id}: nav selected text on nav selected`,
    ).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(THEME_IDS)("%s: status colours clear AA on the page and on their own tint", (id) => {
    const t = getTheme(id);
    const pairs: Array<[keyof ThemeTokens, keyof ThemeTokens]> = [
      ["success", "successSoft"],
      ["warning", "warningSoft"],
      ["danger", "dangerSoft"],
      ["info", "infoSoft"],
    ];
    for (const [fg, soft] of pairs) {
      for (const bg of ["background", "surface", "surfaceElevated"] as Array<keyof ThemeTokens>) {
        expect(
          contrastRatio(t[fg] as string, t[bg] as string),
          `${id}: ${String(fg)} on ${String(bg)}`,
        ).toBeGreaterThanOrEqual(AA_TEXT);
      }
      expect(
        contrastRatio(t[fg] as string, t[soft] as string),
        `${id}: ${String(fg)} on ${String(soft)}`,
      ).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  it.each(THEME_IDS)("%s: chart series stay legible against the page", (id) => {
    const t = getTheme(id);
    t.chartPalette.forEach((colour, index) => {
      expect(contrastRatio(colour, t.background), `${id}: chart[${index}] ${colour}`).toBeGreaterThanOrEqual(AA_CHART);
    });
  });
});

describe("rule 2 — the pure OLED layer is always on top", () => {
  it.each(THEME_IDS)("%s: top chrome and every overlay are pure #000000", (id) => {
    const t = getTheme(id);
    expect(t.headerBackground, `${id}.headerBackground`).toBe("#000000");
    expect(t.overlay, `${id}.overlay`).toBe("#000000");
    expect(t.oled, `${id}.oled`).toBe("#000000");
  });

  it.each(THEME_IDS)("%s: the header carries light text on the OLED layer", (id) => {
    const t = getTheme(id);
    expect(contrastRatio(t.headerText, t.headerBackground), `${id}: headerText`).toBeGreaterThanOrEqual(AA_TEXT);
    expect(
      contrastRatio(t.headerTextMuted, t.headerBackground),
      `${id}: headerTextMuted`,
    ).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(THEME_IDS)("%s: status-bar content is readable on the ground it sits on", (id) => {
    const t = getTheme(id);
    // The safe-area strip above the header paints `background`, NOT the OLED
    // header — so bar content is tested against that ground. Forcing
    // "light-content" on a light ground is the white-on-white mistake.
    const whiteOnGround = contrastRatio("#FFFFFF", t.background);
    const blackOnGround = contrastRatio("#000000", t.background);
    expect(
      t.statusBarStyle,
      `${id}: ground ${t.background} gives white ${whiteOnGround.toFixed(2)}:1 / black ${blackOnGround.toFixed(2)}:1`,
    ).toBe(blackOnGround >= whiteOnGround ? "dark-content" : "light-content");
    const chosen = t.statusBarStyle === "dark-content" ? blackOnGround : whiteOnGround;
    expect(chosen, `${id}: chosen bar content = ${chosen.toFixed(2)}:1`).toBeGreaterThanOrEqual(AA_TEXT);
  });
});

describe("rule 3 — no glassmorphism", () => {
  it.each(THEME_IDS)("%s: no role carries alpha", (id) => {
    const t = getTheme(id);
    for (const role of OPAQUE_ROLES) {
      const value = t[role] as string;
      expect(SOLID.test(value), `${id}.${String(role)} = "${value}" must be an opaque 6-digit hex`).toBe(true);
    }
  });

  it.each(THEME_IDS)("%s: no rgba() or percentage-alpha survives in any string role", (id) => {
    const t = getTheme(id) as unknown as Record<string, unknown>;
    for (const [role, value] of Object.entries(t)) {
      if (typeof value !== "string") continue;
      expect(value.includes("rgba"), `${id}.${role} = "${value}"`).toBe(false);
      expect(/ at \d+%/.test(value), `${id}.${role} = "${value}"`).toBe(false);
    }
  });

  it("exposes no blur or translucency token", () => {
    for (const id of THEME_IDS) {
      const keys = Object.keys(getTheme(id));
      expect(keys.filter((k) => /blur|glass|translucent|opacity/i.test(k))).toEqual([]);
    }
  });
});

describe("ergonomics", () => {
  it("touch targets meet the 44pt minimum", () => {
    expect(TOUCH_TARGET).toBeGreaterThanOrEqual(44);
  });
});
