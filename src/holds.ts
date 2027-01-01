// What a variable was said to hold, when it was said, and what then belongs in it. Nothing is kept out by it: what does not belong goes in as it is, and that is said (vm.ts).
// It belongs when it can be read as one, by the rules that go for every block: words that are a number are a number. No Blockly in here.
// created 2026-12-30 by Claude Code
import { type Value, classify, readNumber } from "./values.ts";

/** In the order they are offered. Each is the name of its picture in control-looks.ts as well, and of its words in T.holds. */
export const HOLDS = ["number", "text", "boolean"] as const;
export type Holds = (typeof HOLDS)[number];
export const isHolds = (v: unknown): v is Holds => (HOLDS as readonly unknown[]).includes(v);

export function belongs(v: Value, holds: Holds): boolean {
  switch (holds) {
    case "number": return readNumber(v) !== null;
    case "boolean": { const { kind } = classify(v); return kind === "boolean" || kind === "number"; }
    case "text": return true; // everything can be written down
  }
}
