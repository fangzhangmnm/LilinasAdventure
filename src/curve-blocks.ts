// The blocks for a response curve (CURVES in calc.ts) and for what remembers (TIMED in timed.ts): the sockets are those of what is picked in the menu, each with its name in front of it. When another
// one is picked, a socket that means the same there keeps what is in it; blocks in the others are put down next to it, and one undo brings it all back.
// created 2026-12-29 by Claude Opus 5.6 · Claude Code
import * as Blockly from "blockly/core";
import { CURVE_BLOCK } from "./calc.ts";
import { type Slot, lay, quietly } from "./procedure-blocks.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";
import { goesByMenu, parametersOf } from "./timed.ts";

type CurveBlock = Blockly.BlockSvg & { reshape?: () => void; typed?: Map<string, Blockly.serialization.blocks.State> };

/** What stands in front of each of them, in order. */
export const wordsOf = (type: string, fn: unknown): readonly string[] => ((type === CURVE_BLOCK ? T.curves : T.timed) as Record<string, { inputs: readonly string[] } | undefined>)[String(fn)]?.inputs ?? [];
const slotsOf = (type: string, fn: unknown): Slot[] => (parametersOf(type, fn) ?? []).map(({ name, start }, i) => ({
  name, label: wordsOf(type, fn)[i]!, ...(typeof start === "number" ? { blank: { type: "la_number", fields: { NUM: start } } } : { asks: true }),
}));

function reshape(this: CurveBlock): void {
  quietly(() => lay(this, slotsOf(this.type, this.getFieldValue("FN")), (name) => name !== "")); // the menu stands on a line without a name
}
/** Another one is about to be picked. */
export function changeCurve(b: Blockly.Block | null, to: string, change: () => void): void {
  if (!b || !goesByMenu(b.type) || b.isInFlyout) { change(); return; }
  const group = Blockly.Events.getGroup();
  if (!group) Blockly.Events.setGroup(true);
  try { setAside(b as CurveBlock, new Set(slotsOf(b.type, to).map((s) => s.name))); change(); } finally { if (!group) Blockly.Events.setGroup(false); }
}
export function registerCurveBlocks(): void {
  Blockly.Extensions.register("la_curve", function (this: Blockly.Block) { const b = this as CurveBlock; b.reshape = reshape; b.reshape(); });
}
