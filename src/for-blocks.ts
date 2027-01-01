// The loop that goes through numbers, along one axis or several: a line for each, "i from 1 to 10 by 1", the last one fastest. The two signs after the first line add a line and take the last one away, as those of a
// table do (made-tables.ts); what was in it is put down next to the block, and one undo brings it back. A letter is a tile: dragged, it gives a piece to use inside, or in the lines further down.
// Saved in extraState: see project.ts. What it does: vm.ts. created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { NameField } from "./formula-blocks.ts";
import type { Giver } from "./dummies.ts";
import { HEAD, Sign, type Sized, change, clear, freeLetter, renew, socket } from "./made-tables.ts";
import { quietly } from "./procedure-blocks.ts";
import { AXIS_NAME, EVERY, FROM, MOST_AXES, STRIDE, TO } from "./project.ts";
import { T } from "./strings.ts";
import { TileDrag } from "./sum-blocks.ts";

/** The end of a line, with nothing on it. */
const END = "END_";
const socketsOf = (axes: readonly string[]): string[] => axes.flatMap((id) => [FROM + id, TO + id, STRIDE + id]);

function draw(b: Sized): void {
  const { axes } = b, lines = /^(FROM|TO|STEP|END)_/, want = new Set(socketsOf(axes));
  clear(b, new Set(b.inputList.map((i) => i.name).filter((q) => (lines.test(q) ? want.has(q) : q !== HEAD))));
  b.appendEndRowInput(HEAD).appendField(new Sign("＋", T.forMore, (q) => (q as Sized).axes.length < MOST_AXES, (q) => setAxes(q as Sized, [...(q as Sized).axes, crypto.randomUUID()])))
    .appendField(new Sign("−", T.forLess, (q) => (q as Sized).axes.length > 1, (q) => setAxes(q as Sized, (q as Sized).axes.slice(0, -1))));
  for (const id of axes) {
    socket(b, FROM + id, 1, [new NameField(b.called.get(AXIS_NAME + id) ?? freeLetter(b)), AXIS_NAME + id], T.forFrom);
    socket(b, TO + id, 10, T.forTo);
    socket(b, STRIDE + id, 1, T.forStep);
    b.appendEndRowInput(END + id);
  }
  b.moveInputBefore("DO", null);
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
