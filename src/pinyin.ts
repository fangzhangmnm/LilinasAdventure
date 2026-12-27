// Chinese words found by the letters of their sounds: chongfu, chf, cf, chongf. created 2026-12-26 by Claude Code
import { SOUNDS } from "./pinyin-table.ts";

let table: Map<string, string[]> | null = null;
function soundsOf(c: string): readonly string[] {
  if (!table) {
    table = new Map();
    for (const line of SOUNDS.split("\n")) {
      const sound = /^[a-z]+/.exec(line)![0];
      for (const h of line.slice(sound.length)) { const all = table.get(h); if (all) all.push(sound); else table.set(h, [sound]); }
    }
  }
  return table.get(c) ?? [];
}

/** Whether the letters are used up by the characters from here on. The last sound may be cut short, the ones before it
    are whole or only their beginning (c or ch). What is not a Chinese character has to be there itself. */
function goes(typed: string, chars: string[], i: number): boolean {
  if (!typed) return true;
  const c = chars[i];
  if (c === undefined) return false;
  if (typed.startsWith(c)) return goes(typed.slice(c.length), chars, i + 1);
  return soundsOf(c).some((s) => s.startsWith(typed)
    || [s, s[0]!, ...(/^[zcs]h/.test(s) ? [s.slice(0, 2)] : [])].some((part) => typed.startsWith(part) && goes(typed.slice(part.length), chars, i + 1)));
}

/** At which character it begins to sound like the letters typed; -1 if nowhere. */
export function soundsLike(typed: string, words: string): number {
  if (!/[a-z]/.test(typed)) return -1;
  const chars = [...words];
  return chars.findIndex((_, i) => goes(typed, chars, i));
}
