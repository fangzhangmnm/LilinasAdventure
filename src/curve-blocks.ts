// The block for a response curve (CURVES in calc.ts): its sockets are those of the curve that is picked in its menu, each with its name in front of it. When another
// curve is picked, a socket that means the same there keeps what is in it; blocks in the others are put down next to it, and one undo brings it all back.
// created 2026-12-29 by Claude Opus 5.6 · Claude Code
import * as Blockly from "blockly/core";
import { CURVES, CURVE_BLOCK, isCurve } from "./calc.ts";
import { type Slot, lay, quietly } from "./procedure-blocks.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";

type CurveBlock = Blockly.BlockSvg & { reshape?: () => void; typed?: Map<string, Blockly.serialization.blocks.State> };

const slotsOf = (name: unknown): Slot[] => (isCurve(name)
  ? CURVES[name].inputs.map(([input, start], i) => ({ name: input, label: T.curves[name].inputs[i]!, blank: { type: "la_number", fields: { NUM: start } } })) : []);

function reshape(this: CurveBlock): void {
  quietly(() => lay(this, slotsOf(this.getFieldValue("FN")), (name) => name !== "")); // the menu stands on a line without a name
}
/** Another curve is about to be picked. */
export function changeCurve(b: Blockly.Block | null, to: string, change: () => void): void {
  if (b?.type !== CURVE_BLOCK || b.isInFlyout) { change(); return; }
  const group = Blockly.Events.getGroup();
  if (!group) Blockly.Events.setGroup(true);
  try { setAside(b as CurveBlock, new Set(slotsOf(to).map((s) => s.name))); change(); } finally { if (!group) Blockly.Events.setGroup(false); }
}
export function registerCurveBlocks(): void {
  Blockly.Extensions.register("la_curve", function (this: Blockly.Block) { const b = this as CurveBlock; b.reshape = reshape; b.reshape(); });
}
