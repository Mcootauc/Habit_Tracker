// Visual theme constants from the Momentum design.
export const ACCENT = "#3B82F6";
export const GLOW = "#2DD4FF";
export const PULSE_ON_COMPLETE = true;

export const MOOD_COLORS = [
  null,       // 0 — unused; absence of a rating renders as the "empty" style
  "#1C1620",  // 1  worst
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
