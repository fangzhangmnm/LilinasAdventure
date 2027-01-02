// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
/** A reading of the wall clock in a named zone. Keep the instant in Unix seconds. */
export const DATE_PARTS = ["year", "month", "day", "hour", "minute", "second"] as const;
type Part = typeof DATE_PARTS[number];
type Reading = Record<Part, number>;
const formats = new Map<string, Intl.DateTimeFormat>();

/** Range of the host Date, in seconds. */
export const validInstant = (seconds: number): boolean => Math.abs(seconds) <= 8_640_000_000_000;

export function inZone(seconds: number, zone: string): Reading | null {
  if (!validInstant(seconds) || !zone) return null;
  let format = formats.get(zone);
  if (!format) {
    try {
      format = new Intl.DateTimeFormat("en-US", {
        timeZone: zone, calendar: "gregory", numberingSystem: "latn", hourCycle: "h23",
        era: "short", year: "numeric", month: "numeric", day: "numeric",
        hour: "numeric", minute: "numeric", second: "numeric",
      });
    } catch { return null; } // unknown zone or no host support
    // Names can come from a running script. Keep only a small working set.
    if (formats.size >= 32) formats.delete(formats.keys().next().value!);
    formats.set(zone, format);
  }
  const reading = {} as Reading;
  let bc = false;
  // The calendar second containing the instant, even a fraction before the epoch.
  for (const { type, value } of format.formatToParts(Math.floor(seconds) * 1000)) {
    if (type === "era") bc = value === "BC";
    else if (type !== "literal") reading[type as Part] = Number(value);
  }
  if (bc) reading.year = 1 - reading.year;
  return reading;
}

export function dateText({ year, month, day, hour, minute, second }: Reading): string {
  const two = (n: number): string => String(n).padStart(2, "0");
  const y = (year < 0 ? "-" : "") + String(Math.abs(year)).padStart(4, "0");
  return `${y}-${two(month)}-${two(day)} ${two(hour)}:${two(minute)}:${two(second)}`;
}
