// Visual theme constants from the Momentum design.
// ACCENT is the main theme color; GLOW is its lighter, slightly cooler partner
// used for highlights, gradients and glows. These are the single source of
// truth: app/layout.tsx exposes them to CSS as --accent / --glow (and
// --accent-rgb / --glow-rgb for alpha), which globals.css and Tailwind use.
export const ACCENT = "#73AEEB";
export const GLOW = "#A6D4FF";
// Page background and raised-card surface: a lifted slate-navy in the same
// hue family as ACCENT (ACCENT on BACKGROUND ≈ 6.9:1 contrast).
export const BACKGROUND = "#1A2233";
export const SURFACE = "#232D42";

function hexToRgb(hex: string): [number, number, number] {
  const n = hex.replace("#", "");
  return [
    parseInt(n.slice(0, 2), 16),
    parseInt(n.slice(2, 4), 16),
    parseInt(n.slice(4, 6), 16),
  ];
}

/** `#rrggbb` + alpha → `rgba(r,g,b,a)`. */
export function hexA(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

/** Theme accent at the given opacity. */
export const accentA = (a: number) => hexA(ACCENT, a);
/** Theme glow at the given opacity. */
export const glowA = (a: number) => hexA(GLOW, a);

/** CSS custom properties applied on <html> so stylesheets share the palette. */
export const THEME_CSS_VARS = {
  "--accent": ACCENT,
  "--glow": GLOW,
  "--accent-rgb": hexToRgb(ACCENT).join(" "),
  "--glow-rgb": hexToRgb(GLOW).join(" "),
  "--background": BACKGROUND,
  "--background-rgb": hexToRgb(BACKGROUND).join(" "),
  "--surface": SURFACE,
} as Record<string, string>;
export const PULSE_ON_COMPLETE = true;

export const MOOD_COLORS = [
  null,       // 0 — unused; absence of a rating renders as the "empty" style
  "#2A1A2E",  // 1  worst (kept distinct from BACKGROUND)
  "#33203C",  // 2
  "#4E2B54",  // 3
  "#6B3D62",  // 4
  "#7C5C70",  // 5  neutral / meh
  "#9E7B84",  // 6
  "#BE9A8C",  // 7
  "#D8B694",  // 8
  "#EDD3A0",  // 9
  "#F7EFA8",  // 10 best — pastel yellow
] as const;

export const DEFAULT_MOOD = 5;

export const MOOD_LABELS = [
  null, "AWFUL", "BAD", "ROUGH", "LOW", "MEH",
  "OK", "GOOD", "GREAT", "EXCELLENT", "BEST",
] as const;
