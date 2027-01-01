// The outputs of a block (outputs.ts) on the workspace: a row of tiles along its lower edge, on a line of their own and level with what is written above it. There is no mouth: what comes after the block stands under it as
// under any other. Dragged by a tile, the block stays and a piece comes off, as with the letter of a loop; how both look, and which dot tells two of the same name apart, is in dummies.ts.
// A piece belongs to one output of one block, and is only of use after that block, in the same stack or in what is inside of it. While it is in the hand it goes into no other socket. Whatever else takes the block away
// from over it, a move, a deletion, a copy to somebody else, takes the piece out of its socket: that one alone, and what is around it stays; it is said, and is a part of the same step of the undo list.
// Blocks that were put aside, under no hat, keep their pieces for as long as the block they are of is anywhere on the workspace: they are on their way somewhere.
// created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { step } from "./board-blocks.ts";
import { choose, toast } from "./dialogs.ts";
import { DummyField, type Dummy, type Giver, type Piece } from "./dummies.ts";
import { type Outs, SEVERAL, freshOuts, outsOf } from "./outputs.ts";
import { type Option, offer, optionsChanged } from "./options.ts";
import type { Param } from "./procedures.ts";
import { type BlockState, FOREACH, INDEX_BLOCK, indexOf, walkBlocks } from "./project.ts";
import { T } from "./strings.ts";
import { type Sum, TileDrag, giveLetter, letterOf } from "./sum-blocks.ts";

export type Source = Blockly.BlockSvg & Giver & { outs?: Outs };

const ROW = "OUTS", TILE = "OUT_";

/** Every id that was ever seen to be that of an output, on any workspace: a piece whose block is gone is known by it, and is not taken for a letter. */
const seen = new Set<string>();
/** By id: the block that gives it. */
function sourcesOn(ws: Blockly.Workspace): Map<string, Source> {
  const all = new Map<string, Source>();
  for (const type of SEVERAL.keys()) for (const b of ws.getBlocksByType(type, false) as Source[]) if (!b.isInsertionMarker()) for (const id of Object.values(b.outs ?? {})) { all.set(id, b); seen.add(id); }
  return all;
}
/** Outputs reach the stack below their source. A loop piece reaches its body instead. */
export function reaches(source: Blockly.Block, b: Blockly.Block, within: string | null = null): boolean {
  for (let inner = b, p = b.getParent(); p; inner = p, p = p.getParent()) if (p === source) return (p.getInputWithBlock(inner)?.name ?? null) === within;
  return false;
}
const underHat = (root: Blockly.Block): boolean => !root.previousConnection && !root.outputConnection;
/** Whether a piece of `source` can stand in `b`. In that block itself it cannot. */
function fits(source: Blockly.Block | undefined, b: Blockly.Block, within: string | null = null): boolean {
  if (!source) return false;
  const root = b.getRootBlock();
  return reaches(source, b, within) || (root !== source.getRootBlock() && !underHat(root));
}

function loopFits(id: string, socket: Blockly.Block): boolean {
  const loop = socket.workspace.getBlocksByType(FOREACH, false).find((b) => !b.isInsertionMarker() && (b as Sum).index === id);
  return fits(loop, socket, "DO");
}

/** Whether a piece in the hand means something in a socket of this block. Anything else in the hand may go there. */
export function mayGo(held: Blockly.Block, socket: Blockly.Block): boolean {
  const id = held.type === INDEX_BLOCK ? (held as Piece).dummyId?.() : null;
  if (held.outputConnection && socket.type === "list_removecurrent") return !!id && loopFits(id, socket);
  if (!id) return true;
  const sources = sourcesOn(socket.workspace); // first: of what has only just been opened nothing was seen yet
  return !seen.has(id) || fits(sources.get(id), socket);
}

/** The pieces that have lost their block are taken out of their sockets. `group`: the step of the undo list that did it. */
function cut(ws: Blockly.WorkspaceSvg, group: string): void {
  const sources = sourcesOn(ws);
  const lost = (ws.getBlocksByType(INDEX_BLOCK, false) as (Blockly.BlockSvg & Piece)[]).filter((b) => {
    const id = b.dummyId?.(), socket = b.getParent();
    if (!id || !socket || b.isInsertionMarker()) return false;
    return socket.type === "list_removecurrent" ? !loopFits(id, socket) : seen.has(id) && !fits(sources.get(id), b);
  });
  if (!lost.length) return;
  const names = [...new Set(lost.map((b) => String(b.getFieldValue("NAME"))))], before = Blockly.Events.getGroup();
  Blockly.Events.setGroup(group || true);
  try { for (const b of lost) b.dispose(false); } finally { Blockly.Events.setGroup(before); }
  toast(T.outputsCut(lost.length, names.filter((q) => q !== "?")));
}

/** What the blocks above `b` have given by then, as the names a custom block takes: for one that is made of `b` and what comes after it. */
export function outputsAbove(b: Blockly.Block): Param[] {
  const all: Param[] = [];
  for (const type of SEVERAL.keys()) for (const q of b.workspace.getBlocksByType(type, false) as Source[]) if (reaches(q, b)) for (const { name, holds } of SEVERAL.get(type)!.outs) { const param = q.outs?.[name]; if (param) all.push({ param, name: T.outputs[type]![name]!, kind: holds === "boolean" ? "boolean" : "value" }); }
  return all;
}

/** Copies on their way to another sprite: a piece whose block does not come along is left behind. */
export function withoutLost(blocks: BlockState[]): void {
  const here = new Set([...walkBlocks(blocks)].flatMap((b) => b.type === FOREACH ? [indexOf(b)] : Object.values(outsOf(b))));
  for (const b of [...walkBlocks(blocks)]) for (const [name, at] of Object.entries(b.inputs ?? {})) {
    const id = at.block?.type === INDEX_BLOCK ? indexOf(at.block) : undefined;
    if (!id || (!seen.has(id) && b.type !== "list_removecurrent") || here.has(id)) continue;
    delete at.block;
    if (!at.shadow) delete b.inputs![name];
  }
}

/** Once per workspace. Not while something is in the hand: where it is going is not known yet. */
export function setUpOutputs(ws: Blockly.WorkspaceSvg): void {
  let step = "";
  ws.addChangeListener((e) => {
    const down = e.type === Blockly.Events.BLOCK_DRAG && !(e as Blockly.Events.BlockDrag).isStart;
    if (e.isUiEvent && !down) return;
    if (!e.isUiEvent) { if (!e.recordUndo) { sourcesOn(ws); return; } step = e.group; } // what is undone or opened is as it was then
    if (!ws.isDragging()) cut(ws, step);
  });
}

/** The row, under all else there is. */
export function drawOutputs(b: Source, colour = b.getColour()): void {
  const last = b.inputList.at(-1);
  if (last && last.type !== Blockly.inputs.inputTypes.STATEMENT && last.type !== Blockly.inputs.inputTypes.END_ROW) b.appendEndRowInput(); // after a mouth it is on a line of its own anyway
  const row = b.appendDummyInput(ROW);
  for (const { name, holds } of SEVERAL.get(b.type)!.outs) {
    const tile = new DummyField(T.outputs[b.type]![name]!, colour);
    tile.showMark({ spot: 0 }, holds); // in the palette nobody else says so
    row.appendField(tile, TILE + name);
  }
}

/** Only those it has are seen. One in the palette has no ids yet, and shows all. */
function showTiles(b: Source): void { for (const { name } of SEVERAL.get(b.type)!.outs) b.getField(TILE + name)?.setVisible(!b.outs || name in b.outs); }
/** One is put away or comes back. Pieces of it that are in use are said first. */
async function turn(b: Source, name: string): Promise<void> {
  const id = b.outs?.[name], word = T.outputs[b.type]![name]!;
  const used = id === undefined ? 0 : (b.workspace.getBlocksByType(INDEX_BLOCK, false) as (Blockly.BlockSvg & Piece)[]).filter((q) => q.dummyId?.() === id).length;
  if (used && !await choose(T.outputAway(word), T.outputUsed(used), [{ label: T.cancel, value: false }, { label: T.outputAwaySure, value: true, kind: "danger" }])) return;
  if (b.isDeadOrDying()) return;
  step(() => {
    const before = JSON.stringify(b.saveExtraState!()), { [name]: was, ...rest } = b.outs ?? {};
    if (used) for (const q of b.workspace.getBlocksByType(INDEX_BLOCK, false) as (Blockly.BlockSvg & Piece)[]) if (q.dummyId?.() === id) q.dispose(false);
    b.outs = was === undefined ? { ...rest, [name]: crypto.randomUUID() } : rest;
    showTiles(b);
    Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, JSON.stringify(b.saveExtraState!())));
  });
  void b.queueRender();
  optionsChanged();
}
/** Of those with several: which of them are on it. The last one stays. */
function outputOptions(b: Blockly.BlockSvg): Option[] {
  const all = SEVERAL.get(b.type)?.outs, { outs } = b as Source;
  if (!all || all.length < 2 || !outs) return [];
  return all.map(({ name }): Option => { const on = name in outs; return { kind: "press", name: `out-${name}`, text: T.outputs[b.type]![name]!, says: (on ? T.outputAway : T.outputBack)(T.outputs[b.type]![name]!), on, idle: on && Object.keys(outs).length === 1, run: () => { if (!b.isDeadOrDying()) void turn(b as Source, name); } }; });
}

/** What a block with outputs has besides the row, once. */
export function giveOutputs(b: Source): void {
  if (!b.isInFlyout) b.outs = freshOuts(b.type); // one from a file or the undo list then gets its own back
  const style = b.getStyleName().replace(/_block$/, "_dummy");
  b.dummies = () => Object.entries(b.outs ?? {}).map(([name, id]): Dummy => {
    const tile = b.getField(TILE + name) as DummyField, { holds } = SEVERAL.get(b.type)!.outs.find((q) => q.name === name)!;
    return { id, name: T.outputs[b.type]![name]!, tile, within: null, style, ...(holds ? { holds } : {}) };
  });
  b.setDragStrategy(new TileDrag(b));
}

export function registerOutputBlocks(): void {
  offer(outputOptions);
  Blockly.Extensions.registerMutator("la_outputs", {
    saveExtraState(this: Source) { return this.outs === undefined ? null : { outs: { ...this.outs } }; },
    loadExtraState(this: Source, s: { outs: Outs }) { this.outs = { ...s.outs }; showTiles(this); },
  }, function (this: Source) { drawOutputs(this); giveOutputs(this); });
  // one that goes through numbers, with a letter as a sum has it, and gives several things in the end
  Blockly.Extensions.registerMutator("la_sum_outputs", {
    saveExtraState(this: Source & Sum) { const letter = letterOf(this); return letter && { ...letter, outs: { ...(this.outs ?? freshOuts(this.type)) } }; },
    loadExtraState(this: Source & Sum, s: { index: string; number?: number; outs?: Outs }) { this.index = s.index; this.number = s.number; if (s.outs) { this.outs = { ...s.outs }; showTiles(this); } },
  }, function (this: Source & Sum) {
    drawOutputs(this);
    giveLetter(this); const letter = this.dummies!;
    giveOutputs(this); const outs = this.dummies!;
    this.dummies = () => [...letter(), ...outs()];
  });
}
