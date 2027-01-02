// The outputs of a block (outputs.ts) on the workspace: a row of tiles along its lower edge, on a line of their own and level with what is written above it. There is no mouth: what comes after the block stands under it as
// under any other. Dragged by a tile, the block stays and a piece comes off, as with the letter of a loop; how both look, and which dot tells two of the same name apart, is in dummies.ts.
// A piece belongs to one output of one block, and is only of use after that block, in the same stack or in what is inside of it. While it is in the hand it goes into no other socket. Whatever else takes the block away
// from over it, a move, a deletion, a copy to somebody else, takes the piece out of its socket: that one alone, and what is around it stays; it is said, and is a part of the same step of the undo list.
// Blocks that were put aside, under no hat, keep their pieces for as long as the block they are of is anywhere on the workspace: they are on their way somewhere.
// created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { toast } from "./dialogs.ts";
import { ASIDE } from "./drawer.ts";
import { DummyField, type Dummy, type Giver, type Piece } from "./dummies.ts";
import { type Outs, SEVERAL, freshOuts, outsOf } from "./outputs.ts";
import { CALL, TELL, type Answer, type Param, callOutputId, callOutputOf, callSiteOf, hasCallRow, isCallOutput } from "./procedures.ts";
import { type BlockState, ON_STAGE, birthIds, FOREACH, BINDINGS, isBinding, INDEX_BLOCK, indexOf, walkBlocks } from "./project.ts";
import { T } from "./strings.ts";
import { type Sum, TileDrag, giveLetter, letterOf } from "./sum-blocks.ts";

export type Source = Blockly.BlockSvg & Giver & { outs?: Outs };
type Answers = Source & { site?: string; answers?: readonly Answer[] };

const ROW = "OUTS", TILE = "OUT_";

/** Every id that was ever seen to be that of an output, on any workspace: a piece whose block is gone is known by it, and is not taken for a letter. */
const seen = new Set<string>();
const fromOutput = (id: string): boolean => id.startsWith("message/") || isCallOutput(id) || seen.has(id);
const callsOn = (ws: Blockly.Workspace): Answers[] => [CALL, TELL].flatMap((t) => ws.getBlocksByType(t, false) as Answers[]);
/** By id: the block that gives it. */
function sourcesOn(ws: Blockly.Workspace): Map<string, Source> {
  const all = new Map<string, Source>();
  for (const type of SEVERAL.keys()) for (const b of ws.getBlocksByType(type, false) as Source[]) if (!b.isInsertionMarker()) for (const id of Object.values(b.outs ?? {})) { all.set(id, b); seen.add(id); }
  for (const b of callsOn(ws)) if (!b.isInsertionMarker()) for (const d of b.dummies?.() ?? []) all.set(d.id, b);
  for (const type of [...BINDINGS, ON_STAGE]) for (const b of ws.getBlocksByType(type, false) as Source[]) if (!b.isInsertionMarker()) {
    for (const { id } of b.dummies?.() ?? []) { all.set(id, b); seen.add(id); }
  }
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
  // A branch binding cannot be parked in a detached expression outside that branch.
  if (isBinding(source.type)) return reaches(source, b, "DO");
  const root = b.getRootBlock();
  return reaches(source, b, within) || (root !== source.getRootBlock() && !underHat(root));
}

function fitsPiece(id: string, socket: Blockly.Block, sources: Map<string, Source>): boolean {
  if (!id.startsWith("message/")) return fits(sources.get(id),socket);
  const root = socket.getRootBlock() as Giver;
  return !underHat(root) || (root.type === "event_received" && root !== socket && !!root.dummies?.().some(d=>d.id===id));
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
  return !fromOutput(id) || fitsPiece(id, socket, sources);
}

/** The pieces that have lost their block are taken out of their sockets. `group`: the step of the undo list that did it. */
function cut(ws: Blockly.WorkspaceSvg, group: string): void {
  const sources = sourcesOn(ws);
  const lost = (ws.getBlocksByType(INDEX_BLOCK, false) as (Blockly.BlockSvg & Piece)[]).filter((b) => {
    const id = b.dummyId?.(), socket = b.getParent();
    if (!id || !socket || b.isInsertionMarker()) return false;
    return socket.type === "list_removecurrent" ? !loopFits(id, socket) : fromOutput(id) && !fitsPiece(id, b, sources);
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
  const root = b.getRootBlock() as Giver;
  if ((root.type === ON_STAGE || root.type==="event_received") && root !== b) for (const d of root.dummies?.() ?? []) all.push({ param: d.id, name: d.name, kind: "value" });
  for (const type of SEVERAL.keys()) for (const q of b.workspace.getBlocksByType(type, false) as Source[]) if (reaches(q, b)) for (const { name, holds } of SEVERAL.get(type)!.outs) { const param = q.outs?.[name]; if (param) all.push({ param, name: T.outputs[type]![name]!, kind: holds === "boolean" ? "boolean" : "value" }); }
  for (const q of callsOn(b.workspace)) if (reaches(q, b)) {
    for (const f of q.answers ?? []) all.push({ ...f, param: callOutputId(q.site ?? q.id, f.param) });
  }
  return all;
}

/** Copies on their way to another sprite: a piece whose block does not come along is left behind. */
export function withoutLost(blocks: BlockState[]): void {
  const sites = new Set([...walkBlocks(blocks)].filter((b) => hasCallRow(b.type)).map(callSiteOf));
  const here = new Set([...walkBlocks(blocks)].flatMap((b) => b.type === FOREACH || isBinding(b.type) ? [indexOf(b)] : [...birthIds(b), ...Object.values(outsOf(b))]));
  for (const b of [...walkBlocks(blocks)]) for (const [name, at] of Object.entries(b.inputs ?? {})) {
    const id = at.block?.type === INDEX_BLOCK ? indexOf(at.block) : undefined;
    if (!id || (id.startsWith("message/") && blocks.some(q=>q.type==="event_received")) || (!fromOutput(id) && b.type !== "list_removecurrent") || here.has(id)) continue;
    const output = callOutputOf(at.block!);
    if (output && sites.has(output[0])) continue;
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

function outputRow(b: Source): Blockly.Input {
  const last = b.inputList.at(-1);
  if (last && last.type !== Blockly.inputs.inputTypes.STATEMENT && last.type !== Blockly.inputs.inputTypes.END_ROW) b.appendEndRowInput(); // after a mouth it is on a line of its own anyway
  return b.appendDummyInput(ROW);
}

/** A call changes its row whenever its definition changes. lay() has removed the old row. */
export function drawAnswers(b: Answers, answers: readonly Answer[]): void {
  b.answers = answers;
  const pieces: Dummy[] = [];
  b.dummies = () => pieces;
  if (!answers.length) return;
  const row = outputRow(b), style = b.getStyleName().replace(/_block$/, "_dummy");
  for (const { name, param, kind } of answers) {
    const tile = new DummyField(name, b.getColour());
    tile.showMark({ spot: 0 }, kind);
    row.appendField(tile, TILE + param);
    pieces.push({ id: callOutputId(b.site ?? b.id, param), name, tile, within: null, style, holds: kind });
  }
  b.setDragStrategy(new TileDrag(b));
}

/** The row, under all else there is; and those that are in the drawer. */
export function drawOutputs(b: Source, colour = b.getColour()): void {
  const row = outputRow(b), { outs } = SEVERAL.get(b.type)!, drawer = outs.some((q) => q.aside) ? b.appendDummyInput(ASIDE).appendField(T.alsoGives) : null;
  for (const { name, holds, aside } of outs) {
    const tile = new DummyField(T.outputs[b.type]![name]!, colour);
    tile.showMark({ spot: 0 }, holds); // in the palette nobody else says so
    (aside ? drawer! : row).appendField(tile, TILE + name);
  }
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
  Blockly.Extensions.registerMutator("la_outputs", {
    saveExtraState(this: Source) { return this.outs === undefined ? null : { outs: { ...this.outs } }; },
    loadExtraState(this: Source, s: { outs: Outs }) { this.outs = { ...s.outs }; },
  }, function (this: Source) { drawOutputs(this); giveOutputs(this); });
  // one that goes through numbers, with a letter as a sum has it, and gives several things in the end
  Blockly.Extensions.registerMutator("la_sum_outputs", {
    saveExtraState(this: Source & Sum) { const letter = letterOf(this); return letter && { ...letter, outs: { ...(this.outs ?? freshOuts(this.type)) } }; },
    loadExtraState(this: Source & Sum, s: { index: string; number?: number; outs?: Outs }) { this.index = s.index; this.number = s.number; if (s.outs) { this.outs = { ...s.outs }; } },
  }, function (this: Source & Sum) {
    drawOutputs(this);
    giveLetter(this); const letter = this.dummies!;
    giveOutputs(this); const outs = this.dummies!;
    this.dummies = () => [...letter(), ...outs()];
  });
}
