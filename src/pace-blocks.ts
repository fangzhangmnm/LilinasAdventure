// The end of the first line of every loop: what each round of it takes, "every 1 frame", "every 4 beats", or nothing. The number, the words before it and the clock are only there with something to count.
// created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { SignField } from "./controls.ts";
import { quietly } from "./procedure-blocks.ts";
import { EVERY, NO_PACE, PACE, isLoop } from "./project.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";

/** The line the menu stands on. */
export const PACE_LINE = "PACE_LINE";
const CLOCK = "CLOCK";
type Loop = Blockly.BlockSvg & { reshape?: () => void; every?: Blockly.serialization.blocks.State };

function reshape(this: Loop): void {
  const there = this.getInput(EVERY), counts = this.getFieldValue(PACE) !== NO_PACE;
  if (!!there === counts) return;
  quietly(() => {
    const first = this.inputList[0]!; // the clock is the first thing on it, as on every block that waits
    if (there) { first.removeField(CLOCK); this.every = there.connection!.getShadowState(true) ?? this.every; this.removeInput(EVERY); return; }
    first.insertFieldAt(0, new SignField("clock"), CLOCK);
    this.appendValueInput(EVERY).appendField(T.every).connection!.setShadowState(this.every ?? { type: "la_number", fields: { NUM: 1 } });
    this.moveInputBefore(EVERY, PACE_LINE);
  });
}
/** Another one is about to be picked in its menu. */
export function changePace(b: Blockly.Block | null, to: string, change: () => void): void {
  if (!b || b.isInFlyout || to !== NO_PACE) { change(); return; }
  const group = Blockly.Events.getGroup();
  if (!group) Blockly.Events.setGroup(true);
  try { setAside(b as Loop, new Set(b.inputList.map((i) => i.name).filter((q) => q !== EVERY))); change(); } finally { if (!group) Blockly.Events.setGroup(false); }
}
export const isPaced = (b: Blockly.Block | null): boolean => !!b && isLoop(b.type);
export function registerPaceBlocks(): void {
  Blockly.Extensions.register("la_pace", function (this: Blockly.Block) { const b = this as Loop; b.reshape = reshape; b.reshape(); });
}
