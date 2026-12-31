// T = every word the app says, in the language of this page. The only place that knows there is more than one language.
// The words = words/zh.ts and words/en.ts. Which one = view.ts. It holds until the page is loaded again.
// Another language: its table in words/, a line in TABLES, Blockly's own words in editor.ts.
// created 2026-12-25 by Claude Code
import { type Language, usualLanguage } from "./view.ts";
import { en } from "./words/en.ts";
import { type Words, zh } from "./words/zh.ts";

const TABLES: Readonly<Record<Language, Words>> = { zh, en };
/** On the page of the editor chosen-language.ts says it; the thread the game runs in is called by it (runtime.ts). Where nothing is said, and in the player nothing is, it is that of the browser. */
const here = globalThis as { LILINA_LANGUAGE?: string; name?: string }, said = typeof document === "undefined" ? here.name : here.LILINA_LANGUAGE;
export const LANGUAGE: Language = said === "zh" || said === "en" ? said : usualLanguage();
export const T: Words = TABLES[LANGUAGE];
export const LANGUAGES = (Object.keys(TABLES) as Language[]).map((value) => ({ value, label: TABLES[value].languageName }));

/** What is called by its name in a menu, and has nothing else written on it. */
const BY_NAME = { "op_curve:": "curves", "op_timed:": "timed" } as const;
function named(w: Words, type: string): string | undefined {
  for (const [of, table] of Object.entries(BY_NAME)) if (type.startsWith(of)) return (w[table] as Record<string, { name: string } | undefined>)[type.slice(of.length)]?.name;
  return undefined;
}
/** What the words on a block say, without the places between them. */
const label = (w: Words, type: string): string => named(w, type) ?? ((w.blocks as Record<string, string | undefined>)[type] ?? "").replace(/%[\d%]|[?:]/g, " ").replace(/\s+/g, " ").trim();
const aliases = (w: Words, type: string): string[] => w.also[type]?.split(", ") ?? [];
/** What to call a block that has no words on it, or one thing in a menu of it; empty where the words are its own, as on a custom block. */
export const calledElse = (key: string): string => label(T, key) || (aliases(T, key)[0] ?? "");
const each = (names: string[]): string[] => [...new Set(names.filter(Boolean))];
/** What else to find a block by, or one thing in a menu of it: "op_curve:relu". `shown` is there to be read: the other names in this language, and the English ones, for that is what code calls them. `all`: in every language. */
export function otherNames(type: string): { shown: string[]; all: string[] } {
  const shown = each([...aliases(T, type), ...(T === en ? [] : [label(en, type), ...aliases(en, type)])]);
  return { shown, all: each([...shown, ...Object.values(TABLES).flatMap((w) => [label(w, type), ...aliases(w, type)])]) };
}
