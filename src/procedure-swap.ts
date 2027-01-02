// What stands in a script becomes the same thing written in another way, where it stands: blocks, a "do", a custom block, a message to oneself.
// One step each in the undo list.
// What goes where is worked out in procedure-rewrite.ts; here it is put on the workspace.
// created 2026-12-27 by Claude Code
import * as Blockly from "blockly/core";
import { ownLine, standAlone } from "./block-lines.ts";
import { menus } from "./block-defs.ts";
import { bar, choose } from "./dialogs.ts";
import { type Call, type Definition, type Do, askDo, callsOf, definitionOf, isHanded } from "./procedure-blocks.ts";
import { type Inlined, type Segment, breaksOut, draftOf, endsInExit, fromBlocks, fromCall, fromDo, hasExit, hasTailCall, nameIn, toBlocks, toDo, toMessage, toProcedure, wordsOf } from "./procedure-rewrite.ts";
import { editProcedure } from "./procedure-sheet.ts";
import { DEFINITION, DO, MOUTH, type Param, type Procedure, RETURN, TAIL_CALL, isCall, isDeclaration, paramsOf, readProcedure } from "./procedures.ts";
import type { Giver } from "./dummies.ts";
import { outputsAbove, reaches } from "./output-blocks.ts";
import { AXIS_NAME, type BlockState, FOR, FOREACH, IF_ROLE, isBinding, isBranching, isLoop, walkBlocks } from "./project.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";
import { copier } from "./sum-blocks.ts";

type Block = Blockly.BlockSvg & { sameLine?: boolean };
const GAP = 40;

const save = (b: Block, addNextBlocks: boolean): BlockState => Blockly.serialization.blocks.save(b, { saveIds: false, addNextBlocks }) as BlockState;
function together<R>(run: () => R): R {
  const before = Blockly.Events.getGroup();
  if (!before) Blockly.Events.setGroup(true);
  try { return run(); } finally { if (!before) Blockly.Events.setGroup(false); }
}
/** What came out different. Stays until it is read. */
function tell(what: string[]): void { document.getElementById("bar-swap")?.remove(); if (what.length) bar("swap", what.join(T.gap), [{ label: T.warnOk, run: () => {} }]); }

/** Nothing of this script runs after `b`: then it is all the same whether an exit in it ends only the custom block. */
function isLast(b: Blockly.Block): boolean {
  for (let c = b; ; ) {
    if (c.getNextBlock()) return false;
    const around = c.getSurroundParent();
    if (!around) return true;
    if (!isBranching(around.type) && around.type !== "control_interruptible" && around.type !== DO) return false;
    c = around;
  }
}

/** It stands in something that can be interrupted, in this script. An exit leaves that, and a tail call does so before entering the destination. */
function isHeld(b: Blockly.Block): boolean {
  for (let c = b.getSurroundParent(); c; c = c.getSurroundParent()) if (c.type === "control_interruptible") return true;
  return false;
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

/** What is known by name where a block stands: by the "do"s and the loops that count around it, by the definition it is under, and what the blocks above it gave. */
function scopeOf(b: Block): { names: Param[]; under: Procedure | undefined } {
  const root = b.getRootBlock(), under = isDeclaration(root.type) ? (root as Definition).procedure : undefined, names: Param[] = [];
  for (let c = b.getSurroundParent(); c; c = c.getSurroundParent()) {
    if (c.type === DO) names.push(...paramsOf({ parts: (c as Do).parts ?? [] }));
    if (isBinding(c.type) && reaches(c, b, "DO")) {
      for (const d of (c as Giver).dummies?.() ?? []) names.push({ param: d.id, name: d.name, kind: c.type === IF_ROLE ? "actor" : "value" });
    }
    if (c.type === FOREACH) names.push({ param: (c as Block & { index: string }).index, name: String(c.getFieldValue("INDEX")), kind: "value" });
    if (c.type === FOR) names.push(...(c as Block & { axes: readonly string[] }).axes.map((param): Param => ({ param, name: String(c!.getFieldValue(AXIS_NAME + param)), kind: "value" })));
  }
  return { names: [...(under ? paramsOf(under) : []), ...names, ...outputsAbove(b)], under };
}
/** Only the names that are used in there. */
const usedIn = (names: Param[], blocks: BlockState[]): Param[] => { const ids = new Set([...walkBlocks(blocks)].map(nameIn)); return names.filter((q) => ids.has(q.param)); };

/** To the right of the script it came from, where there is room. */
export function placeBeside(b: Block, script: Block): void {
  Blockly.renderManagement.triggerQueuedRenders();
  const ws = b.workspace, size = b.getBoundingRectangle(), w = size.right - size.left, h = size.bottom - size.top, from = b.getRelativeToSurfaceXY();
  const others = ws.getTopBlocks(false).filter((q) => q !== b).map((q) => q.getBoundingRectangle());
  let x = script.getBoundingRectangle().right + GAP;
  const y = from.y;
  for (let hit; (hit = others.find((r) => r.left < x + w + GAP / 2 && r.right > x - GAP / 2 && r.top < y + h && r.bottom > y)); ) x = hit.right + GAP;
  b.moveBy(x - from.x, 0);
}

// ---- a run of blocks, or a "do" --------------------------------------------------------------------------

/** The part of a run that can be written in another way: all of it, but for the hat it may start with. */
export function movable(run: Block[]): Block[] | null {
  const inside = run[0]?.previousConnection ? run : run.slice(1);
  return inside.length && !inside[0]!.isInFlyout && inside.every((b) => b.previousConnection) ? inside : null;
}
/** What the menu of a block is about: a "do" by itself; any other block together with what is below it. */
export const isUnit = (b: Blockly.Block): boolean => b.type === DO;
function read(run: Block[]): Segment {
  const body = save(run[0]!, true);
  let end = body;
  for (let i = 1; i < run.length; i++) end = end.next!.block!;
  delete end.next;
  standAlone(body);
  return run.length === 1 && isUnit(run[0]!) ? fromDo(body) : fromBlocks(body);
}
/** `by` goes where the run was, and `apart`, the script it now stands for, to the right of it. */
function put(run: Block[], by: BlockState, apart?: BlockState): void {
  const top = run[0]!, ws = top.workspace;
  if (by.type === DO) ownLine(run.at(-1)!); // a mouth starts a line, and so does what comes after it
  else if (top.sameLine) by.extraState = { ...(by.extraState as object | undefined), sameLine: true };
  const at = top.getRelativeToSurfaceXY();
  const d = apart && Blockly.serialization.blocks.append({ ...apart, x: at.x, y: at.y } as Blockly.serialization.blocks.State, ws, { recordUndo: true }) as Block;
  const made = replace(run, by).made!;
  if (d) placeBeside(d, made.getRootBlock() as Block);
  setTimeout(() => { if (!made.isDeadOrDying()) Blockly.getFocusManager().focusNode(made); }); // after the page and the menu have given the focus back
}
const gone = (run: Block[]): boolean => run.some((b) => b.isDeadOrDying());

export const canWrap = (run: Block[]): boolean => !(run.length === 1 && isUnit(run[0]!));
export async function makeDo(run: Block[]): Promise<void> {
  const parts = await askDo(T.makeDo, []);
  if (!parts || gone(run)) return;
  together(() => put(run, toDo({ ...read(run), parts })));
  tell([]);
}

export async function makeProcedure(run: Block[]): Promise<void> {
  const top = run[0]!, last = run.at(-1)!, s = read(run), draft = draftOf(s, scopeOf(top).names, T.procedureName);
  const p = wordsOf(s).trim() ? draft.procedure : await editProcedure(T.extractProcedure, draft.procedure); // a "do" with a name has everything a custom block needs
  if (!p || gone(run)) return;
  const stops = s.body !== null && hasExit(s.body) && !endsInExit(s.body) && !isLast(last), held = isHeld(top), { definition, call } = toProcedure(s, p, draft.from, held);
  together(() => {
    if (isUnit(top)) setAside(top, new Set([MOUTH, ...Object.keys(call.inputs!)]));
    put(run, call, definition);
  });
  tell([...(stops ? [T.extractStops] : []), ...(s.body && breaksOut(s.body) ? [T.extractBreaks] : []), ...(held && s.body && hasTailCall(s.body) ? [T.nowHeld] : [])]);
}

/** They run beside the script from now on, which does not wait for them: what that changes is told. Undo is the only way back. */
export async function makeMessage(run: Block[]): Promise<void> {
  const last = run.at(-1)!, s = read(run), { names, under } = scopeOf(run[0]!), message = await menus.newMessage(wordsOf(s));
  if (message === null || gone(run)) return;
  const { hat, send } = toMessage(s, message), lost = usedIn(names, [hat]), told: string[] = [];
  let loop = false;
  for (let b: Blockly.Block | null = last.getSurroundParent(); b; b = b.getSurroundParent()) loop ||= isLoop(b.type);
  const goesOn = under !== undefined || !isLast(last);
  if (goesOn) told.push(T.messageLater);
  if (loop) told.push(T.messageAgain);
  if (goesOn && s.body && hasExit(s.body)) told.push(T.messageStops);
  if (s.body && breaksOut(s.body)) told.push(T.extractBreaks);
  if (isHeld(last)) told.push(T.messageFree);
  if (lost.length) told.push(T.messageParams(lost.map((q) => q.name)));
  if (menus.messageInUse(message)) told.push(T.messageShared);
  together(() => put(run, send, hat));
  tell(told);
}

// ---- a custom block -> a "do", or its blocks; a "do" -> its blocks ----------------------------------------

/** `stays`: somebody else may still call it, from inside of it or because it was handed over: why it has to stay. */
interface Uses { d: Definition; p: Procedure; outside: Call[]; stays: string | null }
/** Who calls the custom block that `b` is about. Null when there is nothing to take apart here. */
function usesOf(b: Blockly.Block | null | undefined): Uses | null {
  if (!b || b.isInFlyout) return null;
  const d = definitionOf(b);
  if (!d || d.procedure?.outputs?.length || d.getDescendants(false).some((q) => q.type === RETURN)) return null;
  const p = d.procedure!, all = callsOf(d.workspace, p.id).filter((c) => !c.isInsertionMarker()), outside = all.filter((c) => c.getRootBlock() !== d), stays = outside.length < all.length ? T.inlineRecursive : isHanded(d.workspace, p.id) ? T.inlineHanded : null;
  if (b === d ? stays !== null || !outside.length : !outside.includes(b as Call)) return null;
  return { d, p, outside, stays };
}
export const canOpenCall = (b: Blockly.Block | null | undefined): boolean => usesOf(b) !== null;
export const canInline = (b: Blockly.Block | null | undefined): boolean => canOpenCall(b) || (!!b && isUnit(b) && !b.isInFlyout);

/** What was in the sockets and is of no use any more is put aside. */
function open(c: Block, s: Inlined, told: Set<string>): void {
  const { body, used, again } = s;
  if (again.length) told.add(T.inlineAgain(again));
  setAside(c, new Set([MOUTH, ...used]));
  if (body) {
    standAlone(body);
    const low = !body.next && body.type !== DO && !isLoop(body.type) && !/^control_(if|interruptible)/.test(body.type) && !(body.extraState as { breaks?: unknown } | undefined)?.breaks;
    if (!low) ownLine(c); else if (c.sameLine) body.extraState = { ...(body.extraState as object | undefined), sameLine: true };
  }
  if (replace([c], body).loose) told.add(T.inlineLoose);
}
function openCall(c: Call & Block, d: Definition, p: Procedure, told: Set<string>, asDo: boolean): void {
  const under = d.getNextBlock() as Block | null, last = isLast(c), held = isHeld(c), exits = c.type === TAIL_CALL;
  const s = fromCall(under ? save(under, true) : undefined, p, save(c, false), last && (exits || !held));
  if (s.body && hasExit(s.body) && !exits && !last) told.add(T.inlineStops);
  if (held && exits) told.add(T.nowHeld); else if (held && s.body && hasTailCall(s.body)) told.add(T.nowFree);
  const copy = copier(c.workspace);
  open(c, asDo ? { body: copy(toDo(s)), used: new Set(Object.keys(s.given)), again: [] } : toBlocks(s, copy), told);
}
function openDo(b: Block): void {
  const told = new Set<string>(), ws = b.workspace;
  together(() => { open(b, toBlocks(fromDo(save(b, false)), copier(ws)), told); Blockly.getFocusManager().focusTree(ws); });
  tell([...told]);
}

/** `asDo`: what comes is a "do" with the name and the parameters; otherwise it is the blocks. */
export async function inlineProcedure(b: Blockly.Block, asDo = false): Promise<void> {
  if (isUnit(b)) { if (!asDo) openDo(b as Block); return; }
  let uses = usesOf(b);
  if (!uses) return;
  let all = true;
  if (uses.stays) all = false;
  else if (uses.outside.length > 1) {
    const n = uses.outside.length, name = wordsOf(uses.p);
    const [title, body, one, every] = asDo ? [T.callToDoTitle(name), T.callToDoBody(n), T.callToDoOne, T.callToDoAll(n)] : [T.inlineTitle(name), T.inlineBody(n), T.inlineOne, T.inlineAll(n)];
    const answer = await choose<boolean>(title, body, [
      ...(b === uses.d ? [{ label: T.cancel, value: null as never }] : [{ label: one, value: false }]),
      { label: every, value: true, kind: "main" as const },
    ]);
    if (answer === null || b.isDeadOrDying()) return;
    all = answer;
    uses = usesOf(b);
    if (!uses) return;
  }
  const { d, outside, stays } = uses, p = readProcedure({ type: DEFINITION, extraState: d.procedure }), told = new Set<string>(), ws = d.workspace;
  together(() => {
    for (const c of all ? outside : [b as Call]) openCall(c, d, p, told, asDo);
    if (all) d.dispose(false);
    Blockly.getFocusManager().focusTree(ws);
  });
  if (stays) told.add(stays);
  tell([...told]);
}

