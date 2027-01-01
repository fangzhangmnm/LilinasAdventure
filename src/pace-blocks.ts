// What a round of a loop takes, said as one says it. The loop without an end is called by it: "every frame", "every 4 beats"; the menu is that word, and its list has the other loops too (WAY in swap-groups.ts).
// Of the others nothing is said as long as no round waits. What can be picked is in their drawer (drawer.ts), and then the sentence goes on: "repeat 10 times, once every 4 frames". The number is a socket in the sentence.
// created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { SignField } from "./controls.ts";
import { PACE_ASIDE, keepShut } from "./drawer.ts";
import { quietly } from "./procedure-blocks.ts";
import { EVERY, NO_PACE, PACE, counted, isLoop } from "./project.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";

/** Where the words about it stand, the number in front. */
export const PACE_LINE = "PACE_LINE";
const CLOCK = "CLOCK", SAID = "PACE_SAID";
type Loop = Blockly.BlockSvg & { reshape?: () => void; every?: Blockly.serialization.blocks.State };

function reshape(this: Loop): void {
  const pace = String(this.getFieldValue(PACE)), line = this.getInput(PACE_LINE), aside = this.getInput(PACE_ASIDE);
  if (!line) return;
  quietly(() => {
    const first = this.inputList[0]!, there = this.getInput(EVERY), clock = this.getField(CLOCK); // the clock is the first thing on it, as on every block that waits
    if (pace === NO_PACE) { if (clock) first.removeField(CLOCK); } else if (!clock) first.insertFieldAt(0, new SignField("clock"), CLOCK);
    if (there && !counted(pace)) { this.every = there.connection!.getShadowState(true) ?? this.every; this.removeInput(EVERY); }
    if (!there && counted(pace)) {
      this.appendValueInput(EVERY).appendField(aside ? T.pace.onceEvery : T.pace.every).connection!.setShadowState(this.every ?? { type: "la_number", fields: { NUM: 2 } });
      this.moveInputBefore(EVERY, PACE_LINE);
    }
    if (!aside) return;
    const words = T.pace.once[pace] ?? "", said = this.getField(SAID);
    if (said?.getText() === words) return;
    if (said) line.removeField(SAID);
    if (words) line.insertFieldAt(0, words, SAID);
  });
}
/** Another one is about to be picked in its menu. */
export function changePace(b: Blockly.Block | null, to: string, change: () => void): void {
  if (!b || b.isInFlyout || counted(to)) { change(); return; }
  const group = Blockly.Events.getGroup();
  if (!group) Blockly.Events.setGroup(true);
  try { setAside(b as Loop, new Set(b.inputList.map((i) => i.name).filter((q) => q !== EVERY))); change(); } finally { if (!group) Blockly.Events.setGroup(false); }
}
export const isPaced = (b: Blockly.Block | null): boolean => !!b && isLoop(b.type);
export function registerPaceBlocks(): void {
  Blockly.Extensions.register("la_pace", function (this: Blockly.Block) {
    const b = this as Loop;
    b.reshape = reshape; b.reshape();
    if (b.getInput(PACE_ASIDE)) { b.getInput(PACE_ASIDE)!.insertFieldAt(0, T.pace.ask); keepShut(b); }
  });
}
