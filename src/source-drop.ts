// A variable dragged onto the text of a template goes into the text, where it is let go: a hole with its name, and the
// variable in the slot of that hole; over a hole that is there, into that one. So do the other blocks that are only a name: a parameter, the letter of a sum.
// Anything else, and a variable that is not over the text, goes into slots as ever.
// created 2026-12-27 by Claude Code
import * as Blockly from "blockly/core";
import { LinesDrag } from "./block-lines.ts";
import { SourceField, cameFrom, foldNames, isName } from "./source-field.ts";
import { isTable, tableHand } from "./table-blocks.ts";

type Point = { x: number; y: number };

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

/** What drags a block that is only a name. */
class NameDrag extends LinesDrag {
  private at: Point | null = null;
  private aim: { field: SourceField; at: Point } | null = null;
  private forget(): void { this.aim?.field.unmark(); this.aim = null; this.block.getSvgRoot()?.classList.remove("la-over-text"); }

  override drag(to: Blockly.utils.Coordinate, e?: PointerEvent | KeyboardEvent): void {
    this.at = e instanceof PointerEvent ? { x: e.clientX, y: e.clientY } : null;
    super.drag(to, e);
  }
  /** Asked once the block is where the hand is, before anything makes room for it. */
  protected override getClosestCandidate(...a: Parameters<LinesDrag["getClosestCandidate"]>): ReturnType<LinesDrag["getClosestCandidate"]> {
    const { at } = this, field = at ? under(at, this.block) : null;
    if (this.aim?.field !== field) this.forget();
    if (!field) return super.getClosestCandidate(...a);
    this.aim = { field, at: at! };
    field.mark(at!);
    this.block.getSvgRoot().classList.add("la-over-text");
    return null; // not into a slot as well
  }
  override endDrag(e: PointerEvent | KeyboardEvent | undefined, how: Blockly.DragDisposition): void {
    const { aim } = this, from = cameFrom.get(this.block);
    this.forget();
    cameFrom.delete(this.block);
    super.endDrag(e, how);
    if (aim && how === Blockly.DragDisposition.COMMIT) aim.field.insert(aim.at, this.block, from?.field === aim.field ? from.from : null);
  }
  override revertDrag(): void { this.forget(); cameFrom.delete(this.block); super.revertDrag(); foldNames(this.block.workspace); }
}

export const handOf = (b: Blockly.BlockSvg): LinesDrag => (isName(b) ? new NameDrag(b) : isTable(b) ? tableHand(b) : new LinesDrag(b));
