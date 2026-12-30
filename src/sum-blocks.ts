// Σ, Π, ∫, d/dx and finding where something is 0, and the letter that counts in them. The letter on the block is a tile: dragged, it gives a piece to put into
// what is added up; tapped, it can be changed. A piece knows the block it came from by an id, not by the letter, so it
// follows when the letter changes. Saved in extraState: { index: id }, on the sum and on its pieces.
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { compact } from "./block-look.ts";
import { emptyBoards } from "./board-blocks.ts";
import { paint, roundedBox } from "./controls.ts";
import { pieceOver, pressedOn } from "./drag-piece.ts";
import { readyCalls } from "./procedure-blocks.ts";
import { renewProcedures } from "./procedures.ts";
import { type BlockState, INDEX_BLOCK, SUMS, hasLetter, indexOf, walkBlocks } from "./project.ts";
import { readySpawns } from "./spawn-blocks.ts";

const NUMBERS = ["x", "y", "z", "u", "v", "w"], LETTERS = ["i", "j", "k", "l", "m", "n", "p", "q", "r", "s", "t"];
/** What a piece says when the block it came from is gone. */
const LOST = "?";
type Indexed = Blockly.BlockSvg & { index?: string };
const isSum = (b: Blockly.Block): boolean => hasLetter(b.type);
const letterOf = (b: Blockly.Block): string => String(b.getFieldValue("INDEX"));

const TILE_LEAST = 40, TILE_PAD = 12;
class TileField extends Blockly.FieldTextInput {
  static override fromJson(options: object): TileField { return new TileField((options as { text: string }).text); }
  protected override doClassValidation_(text?: unknown): string | null { return String(text ?? "").trim() || null; }
  /** As wide as a number at least: it is there to be taken hold of. */
  protected override updateSize_(margin?: number): void {
    const text = this.textElement_ ? Blockly.utils.dom.getTextWidth(this.textElement_) : 0;
    super.updateSize_(margin ?? Math.max(TILE_PAD, (TILE_LEAST - text) / 2));
    const { width: w, height: h } = this.size_;
    if (this.fieldGroup_ && w) paint(this.fieldGroup_, roundedBox(0, 0, w, h, compact() ? 8 : h / 2), "piece", (this.getSourceBlock() as Blockly.BlockSvg).getColour());
  }
  override initView(): void { super.initView(); this.fieldGroup_?.classList.add("la-tile"); }
}

class SumDrag extends Blockly.dragging.BlockDragStrategy {
  protected override getTargetBlock(): Blockly.BlockSvg {
    const sum = this.block as Indexed;
    if (sum.isInFlyout) {
      const made = super.getTargetBlock() as Indexed; // its place in the undo list is the drag's
      const used = new Set(made.workspace.getAllBlocks(false).filter((b) => b !== made && isSum(b)).map(letterOf));
      const free = (Object.hasOwn(SUMS, made.type) ? LETTERS : NUMBERS).find((q) => !used.has(q));
      if (free) made.setFieldValue(free, "INDEX");
      return made;
    }
    const tile = sum.getField("INDEX")!.getSvgRoot();
    if (!pressedOn(tile)) return sum;
    const piece = pieceOver(tile, sum.workspace, { type: INDEX_BLOCK, extraState: { index: sum.index } });
    nameIndices(sum.workspace);
    piece.render();
    return piece;
  }
}

/** Every piece shows the letter of its block as it is now. */
export function nameIndices(ws: Blockly.Workspace): void {
  const pieces = ws.getBlocksByType(INDEX_BLOCK, false) as Indexed[];
  if (!pieces.length) return;
  const sums = new Map((ws.getAllBlocks(false) as Indexed[]).filter((b) => isSum(b) && !b.isInsertionMarker()).map((b) => [b.index, b]));
  Blockly.Events.disable(); // follows from the letter on the sum: undoing that undoes this
  try {
    for (const p of pieces) {
      const sum = sums.get(p.index), name = sum ? letterOf(sum) : LOST;
      if (p.getFieldValue("NAME") !== name) p.setFieldValue(name, "NAME");
    }
  } finally { Blockly.Events.enable(); }
}

/** A copy counts for itself: its sums, and its custom blocks, get ids of their own, and the pieces in it go with them. A board in it is empty.
    Every copy, to this sprite or another one, comes through here before it is put on a workspace. What is copied
    together goes in together: a call then belongs to the definition that was copied with it. */
export function freshCopy(states: BlockState[]): BlockState[] {
  const copy = structuredClone(states), all = [...walkBlocks(copy)], fresh = new Map<string, string>();
  for (const b of all) if (hasLetter(b.type)) fresh.set(indexOf(b)!, crypto.randomUUID());
  for (const b of all) { const id = fresh.get(indexOf(b) ?? ""); if (id) b.extraState = { ...(b.extraState as object), index: id }; }
  renewProcedures(all);
  emptyBoards(copy);
  return readySpawns(readyCalls(copy));
}
class Paster extends Blockly.clipboard.BlockPaster {
  override paste(data: Blockly.clipboard.BlockCopyData, ws: Blockly.WorkspaceSvg, at?: Blockly.utils.Coordinate): Blockly.BlockSvg | null {
    const [copy] = freshCopy([data.blockState as BlockState]);
    // one step of the undo list, with its variables and what is imported for it; Blockly gives a paste no group
    const group = Blockly.Events.getGroup();
    if (!group) Blockly.Events.setGroup(true);
    try {
      // Blockly makes the variables that are not here yet without telling anybody: made before it, the project hears of them
      for (const b of walkBlocks([copy!])) { const v = b.fields?.VAR as { id: string; name?: string; type?: string } | undefined; if (v) Blockly.Variables.getOrCreateVariablePackage(ws, v.id, v.name, v.type ?? ""); }
      const pasted = super.paste({ ...data, blockState: copy as Blockly.serialization.blocks.State }, ws, at);
      nameIndices(ws);
      return pasted;
    } finally { if (!group) Blockly.Events.setGroup(false); }
  }
}

export function registerSumBlocks(): void {
  Blockly.fieldRegistry.register("la_tile", TileField as unknown as Blockly.fieldRegistry.RegistrableField);
  const saved = {
    saveExtraState(this: Indexed) { return this.index === undefined ? null : { index: this.index }; },
    loadExtraState(this: Indexed, s: { index: string }) { this.index = s.index; },
  };
  Blockly.Extensions.registerMutator("la_index", saved);
  Blockly.Extensions.registerMutator("la_sum", saved, function (this: Indexed) {
    if (!this.isInFlyout) this.index = crypto.randomUUID(); // one from a file or the undo list then gets its own back
    this.setDragStrategy(new SumDrag(this));
  });
  Blockly.clipboard.registry.unregister(Blockly.clipboard.BlockPaster.TYPE);
  Blockly.clipboard.registry.register(Blockly.clipboard.BlockPaster.TYPE, new Paster());
}
