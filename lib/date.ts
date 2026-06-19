// Pure date utilities shared by server and client code.
// All "date keys" are YYYY-MM-DD strings in the America/Los_Angeles calendar,
// so dates can be compared with plain string comparison.

const TZ = "America/Los_Angeles";

const DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MON = [
  "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
  "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
];
export const MONTH_NAMES = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
];

/** Today's date key (YYYY-MM-DD) in America/Los_Angeles. */
export function todayPT(): string {
  return toPTDateKey(new Date());
}

/** Convert any Date (or ISO timestamp string) to its PT calendar date key. */
export function toPTDateKey(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Human-readable "WED, JUN 18   14:32:07 PT" string for the header clock. */
export function fmtNow(d: Date = new Date()): string {
  const date = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    weekday: "short",
    month: "short",
    day: "2-digit",
  })
    .format(d)
    .toUpperCase();
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(d);
  return `${date}   ${time} PT`;
}

// Anchor each key at noon UTC so day arithmetic never crosses a DST boundary.
function atNoon(key: string): number {
  return new Date(key + "T12:00:00Z").getTime();
}

export function addDays(key: string, n: number): string {
  return new Date(atNoon(key) + n * 86400000).toISOString().slice(0, 10);
}

/** First day (Sunday) of the week containing `key`. */
export function weekStartOf(key: string): string {
  return addDays(key, -new Date(atNoon(key)).getUTCDay());
}

/** First-of-month key (YYYY-MM-01) offset by `n` months. */
export function addMonth(firstKey: string, n: number): string {
  const [y, m] = firstKey.split("-").map(Number);
  return (
    new Date(Date.UTC(y, m - 1 + n, 1, 12)).toISOString().slice(0, 7) + "-01"
  );
}

export function monthFirstKey(key: string): string {
  return key.slice(0, 7) + "-01";
}

export function dowName(key: string): string {
  return DOW[new Date(atNoon(key)).getUTCDay()];
}

export function monName(key: string): string {
  return MON[new Date(atNoon(key)).getUTCMonth()];
}

export function dayNum(key: string): number {
  return new Date(atNoon(key)).getUTCDate();
}
