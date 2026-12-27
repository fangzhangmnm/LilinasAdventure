// A variable dragged onto the text of a template goes into the text, where it is let go: a hole with its name, and the
// variable in the slot of that hole; over a hole that is there, into that one. So do the other blocks that are only a name: a parameter, the letter of a sum.
// Anything else, and a variable that is not over the text, goes into slots as ever.
// Reaches into Blockly's drag strategy, as block-lines.ts does; a missing part stops the page at once. Written against 13.5.1.
// created 2026-12-27 by Claude Code
import * as Blockly from "blockly/core";
import { SourceField, cameFrom, foldNames, isName } from "./source-field.ts";

type Point = { x: number; y: number };
interface Drag { block: Blockly.BlockSvg }
interface Strategy {
  drag(this: Drag, to: Blockly.utils.Coordinate, e?: Event): void;
  getClosestCandidate(this: Drag, ...a: unknown[]): unknown;
  endDrag(this: Drag, e: unknown, how: Blockly.DragDisposition): void;
  revertDrag(this: Drag): void;
}

/** The text under the hand. Several blocks can hang on one hand: only the one it holds counts. */
function under(p: Point, held: Blockly.BlockSvg): SourceField | null {
  const root = held.getSvgRoot(), r = root.getBoundingClientRect();
  if (p.x < r.left || p.x > r.right || p.y < r.top || p.y > r.bottom) return null;
  const first = document.elementsFromPoint(p.x, p.y).find((q) => !root.contains(q));
  if (!first) return null;
  for (const b of held.workspace.getBlocksByType("op_format", false)) {
    const f = b.getField("TEMPLATE");
    if (f instanceof SourceField && !b.isInsertionMarker() && f.getSvgRoot()?.contains(first)) return f;
  }
  return null;
}

let done = false;
export function letVariablesIntoText(): void {
  if (done) return;
  done = true;
  const drag = Blockly.dragging.BlockDragStrategy.prototype as unknown as Strategy;
  for (const n of ["drag", "getClosestCandidate", "endDrag", "revertDrag"] as const) if (typeof drag[n] !== "function") throw new Error(`source-drop: this Blockly has no ${n}`);
  const { drag: move, getClosestCandidate: closest, endDrag: end, revertDrag: revert } = drag;
  const aims = new WeakMap<Drag, { field: SourceField; at: Point }>();
  const forget = (d: Drag): void => { aims.get(d)?.field.unmark(); aims.delete(d); d.block.getSvgRoot()?.classList.remove("la-over-text"); };

  const hands = new WeakMap<Drag, Point>();
  drag.drag = function (to, e) {
    if (e instanceof PointerEvent && isName(this.block)) hands.set(this, { x: e.clientX, y: e.clientY }); else hands.delete(this);
    move.call(this, to, e);
  };
  // asked once the block is where the hand is, before anything makes room for it
  drag.getClosestCandidate = function (...a) {
    const at = hands.get(this), field = at ? under(at, this.block) : null;
    if (aims.get(this)?.field !== field) forget(this);
    if (!field) return closest.apply(this, a);
    aims.set(this, { field, at: at! });
    field.mark(at!);
    this.block.getSvgRoot().classList.add("la-over-text");
    return null; // not into a slot as well
  };
  drag.endDrag = function (e, how) {
    const aim = aims.get(this), from = cameFrom.get(this.block);
    forget(this);
    cameFrom.delete(this.block);
    end.call(this, e, how);
    if (aim && how === Blockly.DragDisposition.COMMIT) aim.field.insert(aim.at, this.block, from?.field === aim.field ? from.from : null);
  };
  drag.revertDrag = function () { forget(this); cameFrom.delete(this.block); revert.call(this); foldNames(this.block.workspace); };
}
