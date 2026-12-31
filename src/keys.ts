// What scripts call a key. created 2026-12-30 by Claude Code, out of runtime.ts
type Key = Pick<KeyboardEvent, "key" | "code">;

const NAMED: Record<string, string> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", " ": "space" };
/** What scripts call that key; null: they have no name for it. */
export function keyName(e: Key): string | null {
  const named = NAMED[e.key] ?? (e.code === "Space" ? "space" : undefined);
  if (named) return named;
  const k = e.key.toLowerCase();
  if (/^[a-z0-9]$/.test(k)) return k;
  return /^(?:Key([A-Z])|Digit(\d))$/.exec(e.code)?.slice(1).find(Boolean)?.toLowerCase() ?? null; // an input method swallowed the letter
}
/** A page that is left to itself moves with this one. */
export const scrolls = (e: Key): boolean => e.key in NAMED;
