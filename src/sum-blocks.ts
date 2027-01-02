// Σ, Π, ∫, d/dx and finding where something is 0, and what counts in them. That is a tile on the block: dragged, it gives a piece to put into
// what is added up; tapped, it can be given a name. It has none to begin with, and is an animal then, by a number none of the others here has. A piece knows the block it came from by an id.
// Saved in extraState: { index: id }, on the sum and on its pieces, and the number on a sum without a name. How they look, and that pieces follow: dummies.ts.
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { LinesDrag } from "./block-lines.ts";
import { emptyBoards } from "./board-blocks.ts";
import { pieceOver, pressedOn } from "./drag-piece.ts";
import { DummyInput, type Giver, type Piece, nameDummies } from "./dummies.ts";
import { freeNumber } from "./dummy-looks.ts";
import { plotOf } from "./plot.ts";
import { readyCalls } from "./procedure-blocks.ts";
import { outsOf } from "./outputs.ts";
import { renewProcedures } from "./procedures.ts";
import { AXIS_NAME, BIRTH_NAME, birthIds, GIVE, isSpawn, type BlockState, FOREACH, isBinding, SUBS, FROM, INDEX_BLOCK, LETTERED, SCOPE, SIZE, STRIDE, TO, WHERE, WHERE_NAME, axesOf, hasLetter, indexOf, linesOf, numberOf, numbersIn, walkBlocks } from "./project.ts";
import { readySpawns } from "./spawn-blocks.ts";

/** An oscilloscope has it with the rest of what it is. */
export type Sum = Blockly.BlockSvg & Giver & { index?: string; number?: number; shape?: { number?: number } };
type Index = Blockly.BlockSvg & Piece & { index?: string };

/** The numbers of those that have no name now. */
export const numbersOn = (ws: Blockly.Workspace, but?: Blockly.Block): Set<number> =>
  new Set([...LETTERED, SCOPE].flatMap((type) => ws.getBlocksByType(type, false) as Sum[]).flatMap((b) => (b === but || b.isInsertionMarker() || b.getFieldValue("INDEX") ? [] : b.number ?? b.shape?.number ?? [])));

class TileField extends DummyInput {
  static override fromJson(options: object): TileField { return new TileField((options as { text: string }).text); }
  protected override colour(): string { return (this.getSourceBlock() as Blockly.BlockSvg).getColour(); }
  /** The number it had stays, unless another one got it in the meantime. */
  protected override unnamed(): void {
    const sum = this.getSourceBlock() as Sum | null, taken = sum && numbersOn(sum.workspace, sum);
    if (sum && taken && (sum.number === undefined || taken.has(sum.number))) sum.number = freeNumber(taken);
  }
}

/** Dragged by one of its tiles, a block stays and a piece comes off. */
export class TileDrag extends LinesDrag {
  protected override getTargetBlock(): Blockly.BlockSvg {
    const block = this.block as Blockly.BlockSvg & Giver;
    if (block.isInFlyout) return super.getTargetBlock();
    for (const d of block.dummies?.() ?? []) {
      const tile = (d.tile as unknown as Blockly.Field).getSvgRoot();
      if (!tile || !pressedOn(tile)) continue;
      const piece = pieceOver(tile, block.workspace, { type: INDEX_BLOCK, extraState: { index: d.id } });
      nameDummies(block.workspace);
      piece.render();
      return piece;
    }
    return block;
  }
}

/** A copy counts for itself: its sums, the lines of its formulas, the axes of its tables and loops, the outputs of its blocks, its scopes, and its custom blocks, get ids of their own, and the pieces in it go with them. A board in it is empty.
    Every copy, to this sprite or another one, comes through here before it is put on a workspace. What is copied
    together goes in together: a call then belongs to the definition that was copied with it. `taken`: the numbers of the nameless where it goes;
    what is copied keeps its own unless it is one of those. */
export function freshCopy(states: BlockState[], taken: ReadonlySet<number>): BlockState[] {
  const copy = structuredClone(states), all = [...walkBlocks(copy)], fresh = new Map<string, string>(), used = new Set(taken);
  // The copied hat owns fresh locals, including self-spawns wired to its own parameters.
  for (const b of all) {
    const ids = birthIds(b);
    if (!ids.length) continue;
    const birth = ids.map((id) => {
      const next = crypto.randomUUID();
      fresh.set(id, next);
      b.fields![BIRTH_NAME + next] = b.fields![BIRTH_NAME + id];
      delete b.fields![BIRTH_NAME + id];
      return next;
    });
    b.extraState = { ...(b.extraState as object), birth };
  }
  for (const b of all) if (isSpawn(b.type) && b.fields?.TARGET === "_self_" && b.inputs) {
    const to = (k: string) => k.startsWith(GIVE) && fresh.has(k.slice(GIVE.length)) ? GIVE + fresh.get(k.slice(GIVE.length)) : k;
    b.inputs = Object.fromEntries(Object.entries(b.inputs).map(([k, v]) => [to(k), v]));
    const x = b.extraState as { breaks?: string[] } | undefined;
    if (x?.breaks) x.breaks = x.breaks.map(to);
  }
  for (const b of all) if (hasLetter(b.type) || b.type === FOREACH || isBinding(b.type)) fresh.set(indexOf(b)!, crypto.randomUUID());
  for (const b of all) {
    const own = b.type === SUBS ? linesOf(b) : axesOf(b);
    if (!own.length) continue;
    const to = (name: string): string => { for (const lead of [WHERE, WHERE_NAME, SIZE, AXIS_NAME, FROM, TO, STRIDE]) if (name.startsWith(lead)) return lead + (fresh.get(name.slice(lead.length)) ?? name.slice(lead.length)); return name; };
    for (const id of own) fresh.set(id, crypto.randomUUID());
    const { breaks } = b.extraState as { breaks?: string[] };
    b.extraState = { ...(b.extraState as object), [b.type === SUBS ? "where" : "axes"]: own.map((id) => fresh.get(id)!), ...(breaks ? { breaks: breaks.map(to) } : {}) };
    for (const part of ["inputs", "fields"] as const) if (b[part]) (b as Record<string, unknown>)[part] = Object.fromEntries(Object.entries(b[part]!).map(([k, v]) => [to(k), v]));
  }
  for (const b of all) {
    const outs = Object.entries(outsOf(b)).map(([name, was]) => { const id = crypto.randomUUID(); fresh.set(was, id); return [name, id] as const; });
    if (outs.length) b.extraState = { ...(b.extraState as object), outs: Object.fromEntries(outs) };
  }
  for (const b of all) if (b.type === SCOPE) fresh.set(plotOf(b)!, crypto.randomUUID());
  for (const b of all) { const plot = fresh.get(plotOf(b) ?? ""); if (plot) b.extraState = { ...(b.extraState as object), plot }; } // a button copied without its scope stays one of that scope
  for (const b of all) { const id = fresh.get(indexOf(b) ?? ""); if (id) b.extraState = { ...(b.extraState as object), index: id }; }
  for (const b of all) {
    const had = numberOf(b);
    if (had === undefined) continue;
    const number = used.has(had) ? freeNumber(used) : had;
    used.add(number);
    b.extraState = { ...(b.extraState as object), number };
  }
  renewProcedures(all);
  emptyBoards(copy);
  return readySpawns(readyCalls(copy));
}
/** For copies that are put on this workspace later, one after the other. */
export function copier(ws: Blockly.Workspace): (b: BlockState) => BlockState {
  const taken = numbersOn(ws);
  return (b) => { const copy = freshCopy([b], taken); for (const n of numbersIn(copy)) taken.add(n); return copy[0]!; };
}
/** In the palette, before it is copied out of there: each copy has an id of its own, and the pieces in it go along, which are written after this. There it gets a number nobody has; here it stays what it is. */
function forCopy(b: Sum): { index: string; number: number } {
  const to = crypto.randomUUID();
  for (const q of b.getDescendants(false) as Index[]) if (q !== b && b.index !== undefined && q.index === b.index) q.index = to;
  b.index = to;
  return { index: to, number: freeNumber(numbersOn(b.workspace.targetWorkspace ?? b.workspace)) };
}
class Paster extends Blockly.clipboard.BlockPaster {
  override paste(data: Blockly.clipboard.BlockCopyData, ws: Blockly.WorkspaceSvg, at?: Blockly.utils.Coordinate): Blockly.BlockSvg | null {
    const [copy] = freshCopy([data.blockState as BlockState], numbersOn(ws));
    // one step of the undo list, with its variables and what is imported for it; Blockly gives a paste no group
    const group = Blockly.Events.getGroup();
    if (!group) Blockly.Events.setGroup(true);
    try {
      // Blockly makes the variables that are not here yet without telling anybody: made before it, the project hears of them
      for (const b of walkBlocks([copy!])) { const v = b.fields?.VAR as { id: string; name?: string; type?: string } | undefined; if (v) Blockly.Variables.getOrCreateVariablePackage(ws, v.id, v.name, v.type ?? ""); }
      const pasted = super.paste({ ...data, blockState: copy as Blockly.serialization.blocks.State }, ws, at);
      nameDummies(ws);
      return pasted;
    } finally { if (!group) Blockly.Events.setGroup(false); }
  }
}

/** What a block with a letter that counts has of it, and how that is saved. */
export function giveLetter(b: Sum): void {
  if (!b.isInFlyout) { b.index = crypto.randomUUID(); b.number = freeNumber(numbersOn(b.workspace, b)); } // one from a file or the undo list then gets its own back
  b.dummies = () => (b.index === undefined ? [] : [{ id: b.index, name: String(b.getFieldValue("INDEX")), number: b.number, tile: b.getField("INDEX") as TileField, within: "EACH" }]);
  b.setDragStrategy(new TileDrag(b));
}
/** In the palette it is a copy that is asked for. */
export const letterOf = (b: Sum): { index: string; number?: number } | null => (b.isInFlyout ? forCopy(b) : b.index === undefined ? null : { index: b.index, ...(b.getFieldValue("INDEX") ? {} : { number: b.number }) });

export function registerSumBlocks(): void {
  Blockly.fieldRegistry.register("la_tile", TileField as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.Extensions.registerMutator("la_index", {
    saveExtraState(this: Index) { return this.index === undefined ? null : { index: this.index }; },
    loadExtraState(this: Index, s: { index: string }) { this.index = s.index; },
  }, function (this: Index) { this.dummyId = () => this.index ?? null; });
  Blockly.Extensions.registerMutator("la_sum", {
    saveExtraState(this: Sum) { return letterOf(this); },
    loadExtraState(this: Sum, s: { index: string; number?: number }) { this.index = s.index; this.number = s.number; },
  }, function (this: Sum) { giveLetter(this); });
  Blockly.clipboard.registry.unregister(Blockly.clipboard.BlockPaster.TYPE);
  Blockly.clipboard.registry.register(Blockly.clipboard.BlockPaster.TYPE, new Paster());
}
