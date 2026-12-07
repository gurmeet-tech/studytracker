/**
 * Local-calendar date helpers.
 *
 * The app is used in the student's own timezone, so dates are represented as
 * `YYYY-MM-DD` keys computed from local time. All arithmetic is done in UTC on
 * those keys, which makes day boundaries immune to DST shifts.
 */

const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/** Local calendar date key for a Date instance. */
export function dateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Convert an ISO timestamp to the local calendar date key it falls on. */
export function dateKeyFromIso(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) throw new Error(`Invalid ISO timestamp: ${iso}`);
  return dateKey(parsed);
}

export function isValidDateKey(value: string): boolean {
  if (!KEY_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const probe = new Date(Date.UTC(y, m - 1, d));
  return probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d;
}

/** Parse a date key into a UTC-noon timestamp (safe for day arithmetic). */
export function keyToUtcMs(key: string): number {
  if (!isValidDateKey(key)) throw new Error(`Invalid date key: ${key}`);
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d, 12, 0, 0, 0);
}

export function msToKey(ms: number): string {
  const date = new Date(ms);
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

export function addDays(key: string, days: number): string {
  return msToKey(keyToUtcMs(key) + days * 86_400_000);
}

/** Whole days from `from` to `to` (positive when `to` is in the future). */
export function daysBetween(from: string, to: string): number {
  return Math.round((keyToUtcMs(to) - keyToUtcMs(from)) / 86_400_000);
}

/** ISO weekday index, Monday = 0 ... Sunday = 6. */
export function weekdayIndex(key: string): number {
  const day = new Date(keyToUtcMs(key)).getUTCDay();
  return (day + 6) % 7;
}

/** Monday of the week containing `key`. */
export function startOfWeek(key: string): string {
  return addDays(key, -weekdayIndex(key));
}

/** First day of the month containing `key`. */
export function startOfMonth(key: string): string {
  return `${key.slice(0, 7)}-01`;
}

export function endOfMonth(key: string): string {
  const [y, m] = key.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0, 12)).getUTCDate();
  return `${y}-${pad2(m)}-${pad2(last)}`;
}

export function isBefore(a: string, b: string): boolean {
  return keyToUtcMs(a) < keyToUtcMs(b);
}

export function isSameOrBefore(a: string, b: string): boolean {
  return keyToUtcMs(a) <= keyToUtcMs(b);
}

export function isAfter(a: string, b: string): boolean {
  return keyToUtcMs(a) > keyToUtcMs(b);
}

/** Inclusive list of date keys. */
export function rangeKeys(from: string, to: string): string[] {
  if (isAfter(from, to)) return [];
  const out: string[] = [];
  for (let cursor = from; isSameOrBefore(cursor, to); cursor = addDays(cursor, 1)) {
    out.push(cursor);
  }
  return out;
}

/** The last `count` day keys ending at `today` (inclusive). */
export function lastNDays(today: string, count: number): string[] {
  const safeCount = Math.max(0, Math.floor(count));
  if (safeCount === 0) return [];
  return rangeKeys(addDays(today, -(safeCount - 1)), today);
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export function formatDateKey(key: string, style: "short" | "long" | "day" = "short"): string {
  if (!isValidDateKey(key)) return "—";
  const [, m, d] = key.split("-").map(Number);
  if (style === "long") {
    const [y] = key.split("-").map(Number);
    return `${d} ${MONTHS[m - 1]} ${y}`;
  }
  if (style === "day") return DAYS[weekdayIndex(key)];
  return `${d} ${MONTHS[m - 1]}`;
}

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) return `${safe}m`;
  const hours = Math.floor(safe / 60);
  const rest = safe % 60;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

export function formatClock(totalMs: number): string {
  const safe = Math.max(0, totalMs);
  const totalSeconds = Math.floor(safe / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
}

export function minutesBetweenIso(startIso: string, endIso: string): number {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return 0;
  return Math.round((end - start) / 60_000);
}

export function toLocalDateTimeInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}
