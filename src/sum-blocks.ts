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
import { type BlockState, FORMULA, INDEX_BLOCK, SUMS, WHERE, WHERE_NAME, hasLetter, indexOf, linesOf, walkBlocks } from "./project.ts";
import { readySpawns } from "./spawn-blocks.ts";

const NUMBERS = ["x", "y", "z", "u", "v", "w"], LETTERS = ["i", "j", "k", "l", "m", "n", "p", "q", "r", "s", "t"];
/** What a piece says when the block it came from is gone. */
const LOST = "?";
type Indexed = Blockly.BlockSvg & { index?: string; where?: readonly string[] };
const isSum = (b: Blockly.Block): boolean => hasLetter(b.type);
/** The letters that belong to a block: the id that is on their pieces, and the field they are written in. */
const lettersOn = (b: Indexed): { id: string | undefined; field: string }[] => (isSum(b) ? [{ id: b.index, field: "INDEX" }] : b.type === FORMULA ? (b.where ?? []).map((id) => ({ id, field: WHERE_NAME + id })) : []);
/** One that no other block here uses. */
export function freeLetter(of: Blockly.BlockSvg, among: readonly string[] = NUMBERS): string {
  const used = new Set((of.workspace.getAllBlocks(false) as Indexed[]).filter((b) => b !== of || b.type === FORMULA).flatMap((b) => lettersOn(b).map((q) => String(b.getFieldValue(q.field)))));
  return among.find((q) => !used.has(q)) ?? among[0]!;
}

const TILE_LEAST = 40, TILE_PAD = 12;
export class TileField extends Blockly.FieldTextInput {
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

export class LetterDrag extends Blockly.dragging.BlockDragStrategy {
  protected override getTargetBlock(): Blockly.BlockSvg {
    const block = this.block as Indexed;
    if (block.isInFlyout) {
      const made = super.getTargetBlock() as Indexed; // its place in the undo list is the drag's
      if (isSum(made)) made.setFieldValue(freeLetter(made, Object.hasOwn(SUMS, made.type) ? LETTERS : NUMBERS), "INDEX");
      return made;
    }
    const letter = lettersOn(block).find((q) => pressedOn(block.getField(q.field)!.getSvgRoot())), tile = letter && block.getField(letter.field)!.getSvgRoot();
    if (!letter || !tile) return block;
    const piece = pieceOver(tile, block.workspace, { type: INDEX_BLOCK, extraState: { index: letter.id } });
    nameIndices(block.workspace);
    piece.render();
    return piece;
  }
}

/** Every piece shows the letter of its block as it is now. */
export function nameIndices(ws: Blockly.Workspace): void {
  const pieces = ws.getBlocksByType(INDEX_BLOCK, false) as Indexed[];
  if (!pieces.length) return;
  const names = new Map((ws.getAllBlocks(false) as Indexed[]).filter((b) => !b.isInsertionMarker()).flatMap((b) => lettersOn(b).map(({ id, field }) => [id, String(b.getFieldValue(field))] as const)));
  Blockly.Events.disable(); // follows from the letter on the sum: undoing that undoes this
  try {
    for (const p of pieces) {
      const name = names.get(p.index) ?? LOST;
      if (p.getFieldValue("NAME") !== name) p.setFieldValue(name, "NAME");
    }
  } finally { Blockly.Events.enable(); }
}

/** A copy counts for itself: its sums and the lines of its formulas, and its custom blocks, get ids of their own, and the pieces in it go with them. A board in it is empty.
    Every copy, to this sprite or another one, comes through here before it is put on a workspace. What is copied
    together goes in together: a call then belongs to the definition that was copied with it. */
export function freshCopy(states: BlockState[]): BlockState[] {
  const copy = structuredClone(states), all = [...walkBlocks(copy)], fresh = new Map<string, string>();
  for (const b of all) if (hasLetter(b.type)) fresh.set(indexOf(b)!, crypto.randomUUID());
  for (const b of all) {
    if (b.type !== FORMULA || !linesOf(b).length) continue;
    const to = (name: string): string => { for (const lead of [WHERE, WHERE_NAME]) if (name.startsWith(lead)) return lead + fresh.get(name.slice(lead.length)); return name; };
    for (const id of linesOf(b)) fresh.set(id, crypto.randomUUID());
    b.extraState = { ...(b.extraState as object), where: linesOf(b).map((id) => fresh.get(id)!) };
    for (const part of ["inputs", "fields"] as const) if (b[part]) (b as Record<string, unknown>)[part] = Object.fromEntries(Object.entries(b[part]!).map(([k, v]) => [to(k), v]));
  }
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
    this.setDragStrategy(new LetterDrag(this));
  });
  Blockly.clipboard.registry.unregister(Blockly.clipboard.BlockPaster.TYPE);
  Blockly.clipboard.registry.register(Blockly.clipboard.BlockPaster.TYPE, new Paster());
}
