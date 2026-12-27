// Blocks become a custom block where they stand, and a custom block becomes its blocks again. One step each in the undo list.
// What goes where is worked out in procedure-rewrite.ts; here it is put on the workspace.
// created 2026-12-27 by Claude Code
import * as Blockly from "blockly/core";
import { ownLine, standAlone } from "./block-lines.ts";
import { bar, choose } from "./dialogs.ts";
import { type Call, type Definition, callsOf, definitionOf } from "./procedure-blocks.ts";
import { draftOf, extract, hasStop, inline, wordsOf } from "./procedure-rewrite.ts";
import { editProcedure } from "./procedure-sheet.ts";
import { DEFINITION, type Procedure, readProcedure } from "./procedures.ts";
import { type BlockState, walkBlocks } from "./project.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";
import { freshCopy } from "./sum-blocks.ts";

type Block = Blockly.BlockSvg & { sameLine?: boolean };
const GAP = 40;

const save = (b: Block, addNextBlocks: boolean): BlockState => Blockly.serialization.blocks.save(b, { saveIds: false, addNextBlocks }) as BlockState;
function together<R>(run: () => R): R {
  const before = Blockly.Events.getGroup();
  if (!before) Blockly.Events.setGroup(true);
  try { return run(); } finally { if (!before) Blockly.Events.setGroup(false); }
}
/** What came out different. Stays until it is read. */
function tell(what: string[]): void { document.getElementById("bar-swap")?.remove(); if (what.length) bar("swap", what.join(""), [{ label: T.warnOk, run: () => {} }]); }

/** Nothing of this script runs after `b`: then it is all the same whether a stop in it ends only the custom block. */
function isLast(b: Blockly.Block): boolean {
  for (let c = b; ; ) {
    if (c.getNextBlock()) return false;
    const around = c.getSurroundParent();
    if (!around) return true;
    if (around.type !== "control_if" && around.type !== "control_ifelse") return false;
    c = around;
  }
}

/** Puts a stack where a run of blocks is, and the run is gone. `loose`: what came after it cannot hang there any more and was put aside. */
function replace(run: Block[], by: BlockState | null): { made: Block | null; loose: boolean } {
  const top = run[0]!, last = run.at(-1)!, ws = top.workspace, at = top.getRelativeToSurfaceXY();
  const prev = top.previousConnection!.targetConnection, next = last.getNextBlock() as Block | null;
  if (next) last.nextConnection!.disconnect();
  top.unplug(false);
  top.dispose(false);
  const made = by && Blockly.serialization.blocks.append({ ...by, x: at.x, y: at.y } as Blockly.serialization.blocks.State, ws, { recordUndo: true }) as Block;
  if (made && prev) prev.connect(made.previousConnection!);
  if (!next) return { made, loose: false };
  const end = made ? made.lastConnectionInStack(false) : prev;
  if (end) { end.connect(next.previousConnection!); return { made, loose: false }; }
  if (made) placeBeside(next, made.getRootBlock() as Block);
  return { made, loose: made !== null };
}

/** To the right of the script it came from, where there is room. */
function placeBeside(b: Block, script: Block): void {
  Blockly.renderManagement.triggerQueuedRenders();
  const ws = b.workspace, size = b.getBoundingRectangle(), w = size.right - size.left, h = size.bottom - size.top, from = b.getRelativeToSurfaceXY();
  const others = ws.getTopBlocks(false).filter((q) => q !== b).map((q) => q.getBoundingRectangle());
  let x = script.getBoundingRectangle().right + GAP;
  const y = from.y;
  for (let hit; (hit = others.find((r) => r.left < x + w + GAP / 2 && r.right > x - GAP / 2 && r.top < y + h && r.bottom > y)); ) x = hit.right + GAP;
  b.moveBy(x - from.x, 0);
}

// ---- blocks -> a custom block --------------------------------------------------------------------------

/** The part of a run that can go into a custom block: all of it, but for the hat it may start with. */
export function movable(run: Block[]): Block[] | null {
  const inside = run[0]?.previousConnection ? run : run.slice(1);
  return inside.length && !inside[0]!.isInFlyout && inside.every((b) => b.previousConnection) ? inside : null;
}
export async function makeProcedure(run: Block[]): Promise<void> {
  const top = run[0]!, last = run.at(-1)!, ws = top.workspace, root = top.getRootBlock();
  const body = save(top, true);
  let end = body;
  for (let i = 1; i < run.length; i++) end = end.next!.block!;
  delete end.next;
  standAlone(body);
  const draft = draftOf(body, root.type === DEFINITION ? (root as Definition).procedure : undefined, T.procedureName);
  const p = await editProcedure(T.extractProcedure, draft.procedure);
  if (!p || run.some((b) => b.isDeadOrDying())) return;
  const stops = hasStop(body) && !isLast(last), { definition, call } = extract(body, p, draft.from);
  if (top.sameLine) call.extraState = { ...(call.extraState as object), sameLine: true };
  together(() => {
    const at = top.getRelativeToSurfaceXY();
    const d = Blockly.serialization.blocks.append({ ...definition, x: at.x, y: at.y } as Blockly.serialization.blocks.State, ws, { recordUndo: true }) as Block;
    const made = replace(run, call).made!;
    placeBeside(d, made.getRootBlock() as Block);
    setTimeout(() => { if (!made.isDeadOrDying()) Blockly.getFocusManager().focusNode(made); }); // after the page and the menu have given the focus back
  });
  tell(stops ? [T.extractStops] : []);
}

// ---- a custom block -> its blocks ----------------------------------------------------------------------

interface Uses { d: Definition; p: Procedure; outside: Call[]; recursive: boolean }
/** Who calls the custom block that `b` is about. Null when there is nothing to take apart here. */
function usesOf(b: Blockly.Block | null | undefined): Uses | null {
  if (!b || b.isInFlyout) return null;
  const d = definitionOf(b);
  if (!d) return null;
  const p = d.procedure!, all = callsOf(d.workspace, p.id).filter((c) => !c.isInsertionMarker()), outside = all.filter((c) => c.getRootBlock() !== d), recursive = outside.length < all.length;
  if (b === d ? recursive || !outside.length : !outside.includes(b as Call)) return null;
  return { d, p, outside, recursive };
}
export const canInline = (b: Blockly.Block | null | undefined): boolean => usesOf(b) !== null;

function open(c: Call & Block, d: Definition, p: Procedure, told: Set<string>): void {
  const under = d.getNextBlock() as Block | null, { body, used, again } = inline(under ? save(under, true) : undefined, p, save(c, false), (q) => freshCopy([q])[0]!);
  if (body && hasStop(body) && !isLast(c)) told.add(T.inlineStops);
  if (again.length) told.add(T.inlineAgain(again.join("」「")));
  const slow = body && [...walkBlocks([body])].some((q) => /^control_(repeat|forever)|^procedures_call$/.test(q.type)), root = c.getRootBlock();
  if (p.warp && slow && !(root.type === DEFINITION && (root as Definition).procedure?.warp)) told.add(T.inlineWarp);
  setAside(c, used);
  if (body) {
    standAlone(body);
    const low = !body.next && !/^control_(repeat|forever|if)/.test(body.type) && !(body.extraState as { breaks?: unknown } | undefined)?.breaks;
    if (!low) ownLine(c); else if (c.sameLine) body.extraState = { ...(body.extraState as object | undefined), sameLine: true };
  }
  if (replace([c], body).loose) told.add(T.inlineLoose);
}

export async function inlineProcedure(b: Blockly.Block): Promise<void> {
  let uses = usesOf(b);
  if (!uses) return;
  let all = true;
  if (uses.recursive) all = false;
  else if (uses.outside.length > 1) {
    const n = uses.outside.length, name = wordsOf(uses.p);
    const answer = await choose<boolean>(T.inlineTitle(name), T.inlineBody(n), [
      ...(b === uses.d ? [{ label: T.cancel, value: null as never }] : [{ label: T.inlineOne, value: false }]),
      { label: T.inlineAll(n), value: true, kind: "main" as const },
    ]);
    if (answer === null || b.isDeadOrDying()) return;
    all = answer;
    uses = usesOf(b);
    if (!uses) return;
  }
  const { d, outside, recursive } = uses, p = readProcedure({ type: DEFINITION, extraState: d.procedure }), told = new Set<string>(), ws = d.workspace;
  together(() => {
    for (const c of all ? outside : [b as Call]) open(c, d, p, told);
    if (all) d.dispose(false);
    Blockly.getFocusManager().focusTree(ws);
  });
  if (recursive) told.add(T.inlineRecursive);
  tell([...told]);
}

