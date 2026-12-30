// How a number is written when it becomes text: the one place that knows. A number in, text out; it does not know who asks or where it will stand.
// For now as on a Casio 991 (Norm 1). Never read back: whatever goes on reckoning has the number itself.
// created 2026-12-29 by Claude Code
const DIGITS = 10, SMALL = 0.01, LARGE = 1e10;

/** Ten digits at most, and × 10 to a power below 0.01 and from 10^10 on. */
export function numberText(n: number): string {
  if (n === 0 || !Number.isFinite(n)) return String(n);
  const x = Number(n.toPrecision(DIGITS)), size = Math.abs(x);
  if (size >= SMALL && size < LARGE) return String(x);
  const [digits, power] = x.toExponential().split("e") as [string, string];
  return `${digits}×10${[...power.replace("+", "")].map((c) => (c === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)])).join("")}`;
}
