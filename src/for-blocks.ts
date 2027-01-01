// The loop that goes through numbers, along one axis or several: a line for each, "i from 1 to 10", the last one fastest. By how much it goes on is in the drawer (drawer.ts), and is said at the end of the line when it is not 1. The two signs at the end of the first line add a line and take the last one away, as those of a
// table do (made-tables.ts); what was in it is put down next to the block, and one undo brings it back. A letter is a tile: dragged, it gives a piece to use inside, or in the lines further down.
// Saved in extraState: see project.ts. What it does: vm.ts. created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { PACE_ASIDE, SaidField, putAside } from "./drawer.ts";
import { PACE_LINE } from "./pace-blocks.ts";
import { NameField } from "./subs-blocks.ts";
import type { Giver } from "./dummies.ts";
import { HEAD, Sign, type Sized, change, clear, freeLetter, renew, socket } from "./made-tables.ts";
import { quietly } from "./procedure-blocks.ts";
import { AXIS_NAME, EVERY, FROM, MOST_AXES, STRIDE, TO } from "./project.ts";
import { T } from "./strings.ts";
import { TileDrag } from "./sum-blocks.ts";

/** The end of a line, with nothing on it. */
const END = "END_", BY = "BY_";
/** "by 2", once it is not 1. What a block makes of it has no number here. */
function byOf(b: Blockly.Block, id: string): string {
  const held = b.getInput(STRIDE + id)?.connection?.targetBlock();
  return !held ? "" : held.type !== "la_number" ? T.forBy("…") : Number(held.getFieldValue("NUM")) === 1 ? "" : T.forBy(held.getField("NUM")!.getText());
}
const socketsOf = (axes: readonly string[]): string[] => axes.flatMap((id) => [FROM + id, TO + id, STRIDE + id]);

function draw(b: Sized): void {
  const { axes } = b, lines = /^(FROM|TO|STEP|END|BY)_/, want = new Set(socketsOf(axes));
  clear(b, new Set(b.inputList.map((i) => i.name).filter((q) => (lines.test(q) ? want.has(q) : q !== HEAD))));
  const signs = b.appendEndRowInput(HEAD).appendField(new Sign("＋", T.forMore, (q) => (q as Sized).axes.length < MOST_AXES, (q) => setAxes(q as Sized, [...(q as Sized).axes, crypto.randomUUID()])))
    .appendField(new Sign("−", T.forLess, (q) => (q as Sized).axes.length > 1, (q) => setAxes(q as Sized, (q as Sized).axes.slice(0, -1))));
  // what a round takes is said after the last of them, for it is the last one that goes on
  for (const [n, id] of axes.entries()) {
    const last = n === axes.length - 1;
    socket(b, FROM + id, 1, [new NameField(b.called.get(AXIS_NAME + id) ?? freeLetter(b)), AXIS_NAME + id], T.forFrom);
    socket(b, TO + id, 10, T.forTo);
    b.appendDummyInput(BY + id).appendField(new SaidField((q) => byOf(q, id)));
    if (last) for (const q of [EVERY, PACE_LINE]) if (b.getInput(q)) b.moveInputBefore(q, null);
    if (n === 0) b.moveInputBefore(signs.name, null); else if (!last) b.appendEndRowInput(END + id);
  }
  for (const id of axes) {
    socket(b, STRIDE + id, 1, [new SaidField((q) => (axes.length > 1 ? T.forStepOf(String(q.getFieldValue(AXIS_NAME + id))) : T.forStep)), "STEP_SAID_" + id]);
    putAside(b.getInput(STRIDE + id)!);
  }
  for (const q of [PACE_ASIDE, "DO"]) b.moveInputBefore(q, null);
}
function setAxes(b: Sized, to: readonly string[]): void { change(b, new Set(["DO", EVERY, ...socketsOf(to)]), () => { b.axes = to; draw(b); }); }

/** The loop that goes through a list: what the one it is at is called is a tile on it, there always is a name. Saved as the letter of a sum is. */
type Each = Blockly.BlockSvg & Giver & { index?: string };
class EachField extends NameField {
  static override fromJson(options: object): EachField { return new EachField((options as { text: string }).text); }
}

export function registerForBlocks(): void {
  Blockly.fieldRegistry.register("la_each", EachField as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.Extensions.registerMutator("la_foreach", {
    saveExtraState(this: Each) { return this.index === undefined ? null : { index: this.index }; },
    loadExtraState(this: Each, s: { index: string }) { this.index = s.index; },
  }, function (this: Each) {
    if (!this.isInFlyout) this.index = crypto.randomUUID(); // one from a file or the undo list then gets its own back
    this.dummies = () => (this.index === undefined ? [] : [{ id: this.index, name: String(this.getFieldValue("INDEX")), tile: this.getField("INDEX") as unknown as NameField, within: "DO", style: "control_dummy" }]);
    this.setDragStrategy(new TileDrag(this));
  });
  Blockly.Extensions.registerMutator("la_for", {
    saveExtraState(this: Sized) { if (this.isInFlyout) renew(this); return { axes: [...this.axes] }; },
    loadExtraState(this: Sized, s: { axes: string[] }) { this.axes = [...s.axes]; quietly(() => draw(this)); },
  }, function (this: Sized) {
    this.typed = new Map(); this.called = new Map();
    this.axes = [crypto.randomUUID()];
    this.dummies = () => this.axes.map((id) => ({ id, name: String(this.getFieldValue(AXIS_NAME + id)), tile: this.getField(AXIS_NAME + id) as unknown as NameField, within: "DO", style: "control_dummy" }));
    this.setDragStrategy(new TileDrag(this));
    quietly(() => draw(this));
  });
}
