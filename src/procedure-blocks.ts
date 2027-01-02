// Blocks a person makes, in the editor. The definition is the only place that says what the block looks like; calls grow
// their sockets from it and pieces take their name from it, now and whenever it changes. Undoing the change of the
// definition brings all of that back. Dragging a parameter on the definition gives a piece, like the letter of a sum.
// A "do" is both in one: it says what it is called and what it knows by name, and has the sockets for what those are.
// What stands first in the name on a definition is taken off it as well: the custom block itself, an "action". Put into a socket, it is handed over, to be called later by a "call" that has it in its own socket.
// Put into a stack there is nothing it could be but a call, and it becomes one.
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { type Candidate, LinesDrag } from "./block-lines.ts";
import { step } from "./board-blocks.ts";
import { commandInput, drawCondition } from "./command-blocks.ts";
import { Control, SignField } from "./controls.ts";
import { choose, toast } from "./dialogs.ts";
import { pieceOver, pressedOn } from "./drag-piece.ts";
import { type HasAsides, SaidField, keepShut, putAside } from "./drawer.ts";
import { type Dummy, DummyField, type Giver, type Piece, nameDummies } from "./dummies.ts";
import { drawAnswers } from "./output-blocks.ts";
import { ORIGINS } from "./origins.ts";
import { Sign } from "./made-tables.ts";
import { ACTION, ARG, CALL, CALL_ACTION, CAN, DEFINITION, DO, MOUTH, PARAM_BLOCK, type CommandOptions, type Param, type Part, type PortType, type Procedure, RECEIVE, RETURN, TAIL_CALL, TELL, TRUTH, WHICH, WHO, WITH, byOrder, calledBy, editorFor, editorKind, fieldsOf, hasCallRow, isCall, isDeclaration, isDirected, isKeyword, isParam, isUse, paramsOf, portProblem, readDo, readProcedure, recipient, shadowFor, titleOf, withsOf } from "./procedures.ts";
import { knownKind, knownNames } from "./procedure-links.ts";
import { editProcedure, newProcedure } from "./procedure-sheet.ts";
import { isBinding, type BlockState, ELSE, type SpriteState, nameOf, walkBlocks } from "./project.ts";
import { WITH_OWN } from "./shelves.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";
import { actions } from "./values.ts";

export const NEW_PROCEDURE = "LA_NEW_PROCEDURE";
const SHARE = "LA_SHARE_PROCEDURE", NEW_COMMAND = "LA_NEW_COMMAND";
/** What stands where a definition or a parameter is missing. */
const LOST = "?";
const SAID = "SAID", PORT = "PORT_", LABEL = "LABEL_", TILE = "TILE_", IS = "IS_", HEAD = "HEAD", END = "END", SIGNS = "SIGNS";

export type Definition = Blockly.BlockSvg & Giver & { procedure?: Procedure };
/** Has sockets for parameters. */
type Holder = Blockly.BlockSvg & Giver & {
  /** What was typed into sockets that went away, in case they come back. */
  typed?: Map<string, Blockly.serialization.blocks.State>;
};
export type Do = Holder & { parts?: Part[] };
/** Of either kind: a regular call or a tail call. */
export type Call = Holder & CommandOptions & {
  site?: string;
  calls?: string;
  /** Sockets something was in when it was loaded, that the definition does not have (it is in another sprite, or gone). */
  more?: string[];
};
/** The custom block itself, as a value. */
type Action = Blockly.BlockSvg & { calls?: string };
/** Calls an action that is in its socket. */
type Press = Holder & { gives?: number };
type Parameter = Blockly.BlockSvg & Piece & { param?: string };

/** What every custom block seen so far looks like: a call can be there before its definition, or in another sprite. */
const shapes = new Map<string, Procedure>();
const title = (id: string): string | undefined => { const p = shapes.get(id); return p && titleOf(p, T.actionGap); };
actions.nameOf = title;
let cast: readonly SpriteState[] = [];
let editing = "";
const commands = new Map<string, Procedure>();
const declarationOf = (type: string, id: string): Procedure | undefined => isDirected(type) ? commands.get(id) :
  shapes.get(id) ?? (type === RETURN ? commands.get(id) : undefined);
export function learnDeclarations(sprites: readonly SpriteState[], spriteId: string): void {
  cast = sprites;
  editing = spriteId;
  shapes.clear();
  commands.clear();
  for (const s of cast) learnProcedures(s.scripts.blocks);
}
// Distinguish namesakes on screen. The suffix never goes into the name or determines routing.
const commandName = (p: Procedure): string => titleOf(p, () => "") || titleOf(p, T.actionGap);
function commandMark(p: Procedure): string {
  const title = commandName(p);
  const same = [...commands.values()].filter((other) => commandName(other) === title).map((q) => q.id).sort();
  return same.length > 1 ? " · " + (same.indexOf(p.id) + 1) : "";
}
function available(ws: Blockly.Workspace): Map<string, { owner: string; p: Procedure }> {
  const here = new Set(definitions(ws).map((d) => d.procedure!.id)), choices = new Map<string, { owner: string; p: Procedure }>();
  for (const s of cast) for (const b of s.scripts.blocks) if (b.type === DEFINITION) {
    const p = readProcedure(b);
    if (!here.has(p.id) && !choices.has(p.id)) choices.set(p.id, { owner: nameOf(s), p });
  }
  return choices;
}
/** Every definition in a project, before one of its sprites is opened. */
export function learnProcedures(blocks: BlockState[]): void {
  for (const b of blocks) if (isDeclaration(b.type)) {
    const p = readProcedure(b);
    (b.type === RECEIVE ? commands : shapes).set(p.id, p);
  }
}
/** Blocks about to be put on the workspace: calls that carry more than their definition has are told so, for Blockly refuses a socket that is not there. */
export function readyCalls<B extends BlockState>(blocks: B[]): B[] {
  const copy = structuredClone(blocks);
  // A hat copied before an edit still implements the current declaration.
  for (const b of copy) if (b.type === RECEIVE) {
    const p = commands.get(readProcedure(b).id);
    if (p) Object.assign(b, { extraState: structuredClone(p) });
  }
  learnProcedures(copy);
  for (const b of walkBlocks(copy)) if (isCall(b.type) || b.type === RETURN || b.type === TELL) {
    const p = declarationOf(b.type, calledBy(b)), known = new Set(p ? fieldsOf(p, b.type).map((q) => ARG + q.param) : []);
    if (b.type === TELL) { known.add(WHO); known.add(ELSE); }
    const more = Object.keys(b.inputs ?? {}).filter((k) => !known.has(k)).map((k) => k.slice(ARG.length));
    const { more: _, ...kept } = b.extraState as { more?: string[] };
    b.extraState = { ...kept, ...(more.length ? { more } : {}) };
  }
  return copy;
}

const definitions = (ws: Blockly.Workspace): Definition[] => (ws.getBlocksByType(DEFINITION, false) as Definition[]).filter((b) => b.procedure && !b.isInsertionMarker());
const receivers = (ws: Blockly.Workspace): Definition[] => (ws.getBlocksByType(RECEIVE, false) as Definition[]).filter((b) => b.procedure && !b.isInsertionMarker());
const directed = (ws: Blockly.Workspace): Call[] => [TELL, CAN].flatMap((t) => ws.getBlocksByType(t, false) as Call[]);
const commandUses = (ws: Blockly.Workspace, id: string): Call[] =>
  [...directed(ws), ...(ws.getBlocksByType(RETURN, false) as Call[])].filter((c) => c.calls === id);
const allCalls = (ws: Blockly.Workspace): Call[] => [CALL, TAIL_CALL].flatMap((t) => ws.getBlocksByType(t, false) as Call[]);
export const callsOf = (ws: Blockly.Workspace, id: string): Call[] => allCalls(ws).filter((b) => b.calls === id);
const wired = (ws: Blockly.Workspace, id: string): Call[] => [...callsOf(ws, id), ...(ws.getBlocksByType(RETURN, false) as Call[]).filter((b) => b.calls === id)];
const actionsOf = (ws: Blockly.Workspace, id: string): Action[] => (ws.getBlocksByType(ACTION, false) as Action[]).filter((b) => b.calls === id && !b.isInsertionMarker());
/** Whether it is handed over somewhere: then something calls it that cannot be seen from here. */
export const isHanded = (ws: Blockly.Workspace, id: string): boolean => actionsOf(ws, id).length > 0;
/** What follows from a definition is not a step of its own in the undo list. */
export function quietly(run: () => void): void {
  Blockly.Events.disable();
  try { run(); } finally { Blockly.Events.enable(); }
}

// ---- the parameter on the definition, or on a "do" -------------------------------------------------------------------

/** In the colour of what is taken off it, also on a "do", which has another one. */
class ParamField extends DummyField {
  readonly param: Param;
  constructor(param: Param) {
    super(param.name, ORIGINS.custom.colour);
    this.param = param;
    if (param.kind !== "value") this.showMark({ spot: 0 }, param.kind);
  }
  protected override initView(): void { super.initView(); this.fieldGroup_!.classList.add("la-param"); }
}
/** The parameters a block gives, and where they count. */
const given = (b: Blockly.Block, within: string | null) => (): Dummy[] => [...b.getFields()].flatMap((f) => (f instanceof ParamField ? [{ id: f.param.param, name: f.param.name, tile: f, within, ...(f.param.kind === "value" ? {} : { holds: f.param.kind }) }] : []));
class NamesDrag extends LinesDrag {
  protected override getTargetBlock(): Blockly.BlockSvg {
    if (this.block.isInFlyout) return super.getTargetBlock();
    const name = this.block.getField(NAME)?.getSvgRoot();
    if (pressedOn(name)) return pieceOver(name, this.block.workspace, { type: ACTION, extraState: { procedure: (this.block as Definition).procedure!.id } });
    for (const f of this.block.getFields()) {
      const tile = f instanceof ParamField ? f.getSvgRoot() : null;
      if (!pressedOn(tile)) continue;
      const { param, kind } = (f as ParamField).param;
      const piece = pieceOver(tile, this.block.workspace, { type: PARAM_BLOCK[kind], extraState: { param } });
      nameDummies(this.block.workspace);
      piece.render();
      return piece;
    }
    return super.getTargetBlock();
  }
}

// ---- the custom block itself ---------------------------------------------------------------------------

/** The first words of the name, on the definition. */
const NAME = "NAME";
/** It fits into a socket. Held over a stack it shows where a call would go, and let go there it is that call, all in one step. */
class ActionDrag extends LinesDrag {
  /** The call it would be, as long as it is held. Nobody sees it, and nobody hears of it. */
  private call: Call | null = null;
  override startDrag(e?: PointerEvent | KeyboardEvent): Blockly.IDraggable {
    const held = super.startDrag(e), { calls } = this.block as Action;
    this.forget();
    if (held === this.block && calls !== undefined) quietly(() => {
      const at = this.block.getRelativeToSurfaceXY(), call = Blockly.serialization.blocks.append({ type: CALL, extraState: { procedure: calls }, x: at.x, y: at.y }, this.block.workspace) as Call;
      for (const b of call.getDescendants(false)) b.setInsertionMarker(true);
      call.getSvgRoot().style.display = "none";
      call.render();
      this.call = call;
    });
    return held;
  }
  private forget(): void { const { call } = this; this.call = null; if (call && !call.isDeadOrDying()) quietly(() => call.dispose(false)); }
  /** Only where it stands in a stack: its sockets are for later. */
  protected override getLocalConnections(block: Blockly.BlockSvg): Blockly.RenderedConnection[] { return block === this.call ? [block.previousConnection!, block.nextConnection!] : super.getLocalConnections(block); }
  protected override getClosestCandidate(block: Blockly.BlockSvg, by: { x: number; y: number }): Candidate | null {
    return super.getClosestCandidate(block, by) ?? (this.call ? super.getClosestCandidate(this.call, by) : null);
  }
  protected override orphanCanConnectAtEnd(block: Blockly.BlockSvg, pushed: Blockly.BlockSvg, kind: number): boolean {
    return super.orphanCanConnectAtEnd(this.call && kind !== Blockly.ConnectionType.OUTPUT_VALUE ? this.call : block, pushed, kind);
  }
  override endDrag(e: PointerEvent | KeyboardEvent | undefined, how: Blockly.DragDisposition): void {
    const to = this.connectionCandidate, { call } = this, above = call && to?.local === call.previousConnection, becomes = !!call && to?.local.getSourceBlock() === call && how === Blockly.DragDisposition.COMMIT;
    if (becomes) this.connectionCandidate = null;
    super.endDrag(e, how);
    this.forget();
    if (becomes) this.become(to!, !!above);
  }
  override revertDrag(): void { super.revertDrag(); this.forget(); }
  private become(to: Candidate, above: boolean): void {
    const { block } = this, { x, y } = block.getRelativeToSurfaceXY(), group = Blockly.Events.getGroup();
    const call = Blockly.serialization.blocks.append({ type: CALL, extraState: { procedure: (block as Action).calls! }, x, y }, block.workspace, { recordUndo: true }) as Call;
    (call.getDragStrategy() as LinesDrag).put({ ...to, local: above ? call.previousConnection! : call.nextConnection! });
    block.getSvgRoot().style.display = "none";
    setTimeout(() => { // whoever moved it still has it in hand
      const was = Blockly.Events.getGroup();
      Blockly.Events.setGroup(group);
      try { if (!call.isDeadOrDying()) Blockly.getFocusManager().focusNode(call); if (!block.isDeadOrDying()) block.dispose(false); } finally { Blockly.Events.setGroup(was); }
    });
  }
}

function drawAction(b: Action): void {
  for (const i of [...b.inputList]) b.removeInput(i.name, true);
  b.appendDummyInput(END).appendField(T.action(title(b.calls ?? "") ?? LOST));
}

const givesIn = (b: Press): number => b.gives ?? 0;
function drawPress(b: Press): void {
  lay(b, [{ name: WHICH, label: T.callAction }, ...withsOf(givesIn(b)).map((name, i) => ({ name, label: i ? T.actionAnd : T.actionWith, blank: { type: "la_text", fields: { TEXT: "" } } }))], (name) => name !== SIGNS);
  if (!b.getInput(SIGNS)) b.appendDummyInput(SIGNS)
    .appendField(new Control("sign", "＋", (q) => changePress(q as Press, givesIn(q as Press) + 1)), "MORE")
    .appendField(new Sign("−", T.actionLess, (q) => givesIn(q as Press) > 0, (q) => changePress(q as Press, givesIn(q as Press) - 1)), "LESS");
  b.getField("MORE")!.setTooltip(T.actionMore);
  b.getField("LESS")!.getSvgRoot()?.classList.toggle("la-idle", !givesIn(b));
  b.moveInputBefore(SIGNS, null);
}
function changePress(b: Press, gives: number): void {
  if (b.isInFlyout || b.isDeadOrDying()) return;
  step(() => {
    const written = (): string => JSON.stringify(b.saveExtraState!(true)), before = written();
    setAside(b, new Set([WHICH, ...withsOf(gives)]));
    b.loadExtraState!({ ...(JSON.parse(before) as object), gives });
    Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, written()));
  });
}

// ---- drawing from the definition -----------------------------------------------------------------------

/** At most so many letters of a default are written on a block. */
const SAID_MOST = 12;
const saidOf = (v: string | boolean): string => (typeof v === "boolean" ? T.truth[v ? "true" : "false"] : [...v].length > SAID_MOST ? `${[...v].slice(0, SAID_MOST).join("")}…` : v);
/** What was typed or picked in the socket of a parameter; null: a block stands in it, or nothing. */
function typedFor(b: Blockly.Block, id: string): string | boolean | null {
  const held = b.getInput(ARG + id)?.connection?.targetBlock();
  return held?.type === "la_text" && held.isShadow() ? String(held.getFieldValue("TEXT")) : held?.type === TRUTH ? held.getFieldValue("IS") === "true" : null;
}
/** What goes at the end of a call: those that are not as by default, each with its name. */
function saidOn(b: Call): string {
  return paramsOf(declarationOf(b.type, b.calls ?? "") ?? { parts: [] }).filter(isKeyword).map((q) => {
    const v = typedFor(b, q.param);
    return v === q.default || !b.getInput(ARG + q.param)?.connection?.targetBlock() ? "" : T.paramIs(q.name, v === null ? "…" : saidOf(v));
  }).join("");
}
/** A call in which one of them is as it was by default goes along when that is another one now. */
function follow(b: Call, was: Procedure, to: Procedure): void {
  const before = new Map(paramsOf(was).map((q) => [q.param, q]));
  for (const q of paramsOf(to)) {
    const old = before.get(q.param), at = b.getInput(ARG + q.param)?.connection, now = typedFor(b, q.param);
    if (!old || !at || q.default === undefined || q.default === old.default) continue;
    if (now === null) { if (!at.targetBlock()) quietly(() => at.setShadowState(shadowFor(q.default!) as Blockly.serialization.blocks.State)); } else if (now === (old.default ?? "")) at.targetBlock()!.setFieldValue(typeof q.default === "boolean" ? String(q.default) : q.default, typeof q.default === "boolean" ? "IS" : "TEXT");
  }
}

/** Use words in the declaration picker. On the workspace a type is always a sign, also when vendor icons are hidden. */
function portSign(kind: PortType): SignField {
  const sign = new SignField(kind);
  sign.setTooltip(T.portKinds[kind]);
  return sign;
}
function showResults(line: Blockly.Input, p: Procedure): void {
  if (!p.outputs?.length) return;
  line.appendField("→");
  for (const q of p.outputs) line.appendField(portSign(q.kind)).appendField(q.name);
}
const answerNames = (p: Procedure): string => p.outputs?.length ? "  →  " + p.outputs.map((q) => q.name + " · " + T.portKinds[q.kind]).join("    ") : "";
function drawDefinition(b: Definition): void {
  for (const i of [...b.inputList]) b.removeInput(i.name, true);
  const receiving = b.type === RECEIVE;
  const line = b.appendDummyInput(END).appendField(receiving ? T.blocks.procedures_receive + commandMark(b.procedure!) : T.define);
  const { parts } = b.procedure!, handle = (text: string): Control => new Control("piece", text), name = parts.find((p) => !isParam(p) && !!p.text.trim());
  if (!receiving && !name) line.appendField(handle(T.actionWord), NAME);
  for (const p of parts) if (isParam(p)) { line.appendField(new ParamField(p)); if (isKeyword(p)) line.appendField(new Blockly.FieldLabel(`= ${saidOf(p.default!)}`)); } else if (!receiving && p === name) line.appendField(handle(p.text.trim()), NAME); else line.appendField(new Blockly.FieldLabel(p.text));
  showResults(line, b.procedure!);
}

/** A socket, or one of the ends of the row, and the words in front of it. `tile`: the parameter stands there to be dragged off, and the socket is what it is. `blank`: what there is to type into, where that is not plain text. */
export interface Slot { name: string; label: string; param?: Param; tile?: boolean; blank?: Blockly.serialization.blocks.State; /** Takes a condition. */ asks?: boolean; /** It is in the drawer. */ aside?: boolean }

/** A socket that stays keeps what is in it. `ours`: which sockets of the block are laid here at all. */
export function lay(b: Holder, want: Slot[], ours = (name: string): boolean => name !== MOUTH, before: string | null = null): void {
  const typed = (b.typed ??= new Map());
  for (const i of b.inputList.filter((q) => ours(q.name) && !want.some((w) => w.name === q.name))) {
    const shadow = i.connection?.getShadowState(true);
    if (shadow) typed.set(i.name + ":" + editorKind(shadow.type), shadow);
    b.removeInput(i.name, true);
  }
  for (const { name, label, param, tile, blank, asks, aside } of want) {
    const there = b.getInput(name), input = there ?? (name === END || name === HEAD || name === SAID ? b.appendDummyInput(name) : b.appendValueInput(name));
    for (const f of [LABEL, TILE, IS, PORT]) if (input.fieldRow.some((q) => q.name === f + name)) input.removeField(f + name);
    let at = 0;
    const kind = !tile && param && param.kind !== "value" ? param.kind : undefined;
    if (kind && b.type === RETURN) at = input.insertFieldAt(at, portSign(kind), PORT + name);
    if (label) at = input.insertFieldAt(at, new Blockly.FieldLabel(label), LABEL + name);
    if (kind && b.type !== RETURN) at = input.insertFieldAt(at, portSign(kind), PORT + name);
    if (tile) { at = input.insertFieldAt(at, new ParamField(param!), TILE + name); input.insertFieldAt(at, new Blockly.FieldLabel("="), IS + name); }
    if (asks || param?.kind === "boolean") input.setCheck("Boolean");
    else if (param && there) input.setCheck(null);
    const shadow = blank ?? (param && editorFor(param) as Blockly.serialization.blocks.State | undefined) ?? null;
    if (!there && shadow) input.connection!.setShadowState(typed.get(name + ":" + editorKind(shadow.type)) ?? shadow);
    if (there && param) {
      const at = input.connection!, was = at.getShadowState(true);
      // A change of type can exchange a text editor for a truth menu or a bare socket.
      // Keep a connected reporter, and remember what was typed for undo.
      if (editorKind(was?.type) !== editorKind(shadow?.type)) {
        if (was) typed.set(name + ":" + editorKind(was.type), was);
        at.setShadowState(shadow && (typed.get(name + ":" + editorKind(shadow.type)) ?? shadow));
      }
    }
    if (aside) putAside(input); else if (!input.isVisible()) input.setVisible(true);
    b.moveInputBefore(name, before);
  }
}

/** Sockets in the order of the definition. One with no words of the maker's right in front of it says the name of its parameter; of several,
    the first one as well, unless the name of the block, which is the first thing written, says it already. Those with a default go to the drawer, with the words in front of them, but not with the name of the block; what is said of them is at the end. */
function drawCall(b: Call, target?: string): void {
  const declaration = declarationOf(b.type, b.calls ?? "");
  const mark = declaration && isDirected(b.type) ? commandMark(declaration) : "";
  if (b.type === CAN) {
    const name = declaration ? commandName(declaration) : LOST;
    lay(b, [{ name: WHO, label: T.canBefore, param: recipient() }, { name: END, label: T.canAfter(name + mark) }]);
    return;
  }
  if (b.type === RETURN) {
    const name = declaration ? titleOf(declaration, T.actionGap) + (commands.has(declaration.id) ? commandMark(declaration) : "") : LOST;
    const slots: Slot[] = [{ name: HEAD, label: T.blocks.procedures_return + "  " + name }];
    for (const q of declaration?.outputs ?? []) slots.push({ name: ARG + q.param, label: q.name, param: q });
    for (const id of b.more ?? []) slots.push({ name: ARG + id, label: LOST });
    lay(b, slots);
    return;
  }
  const parts = declaration?.parts ?? [{ text: LOST }], several = paramsOf({ parts }).filter((q) => !isKeyword(q)).length > 1, want: Slot[] = [], aside: Slot[] = [];
  const before = b.type === TAIL_CALL ? [T.jumpTo] : b.type === TELL && T.tellTo ? [T.tellTo] : [];
  let words: string[] = []; // since the last socket
  const socket = (name: string, label: string, param?: Param): void => { want.push({ name, label, param }); words = []; };
  for (const q of parts) {
    if (!isParam(q)) { if (q.text.trim()) words.push(q.text); continue; }
    if (isKeyword(q)) {
      const first = want.length ? [] : words.splice(0, 1);
      aside.push({ name: ARG + q.param, label: words.join(" ") || q.name, param: q, blank: shadowFor(q.default!) as Blockly.serialization.blocks.State, aside: true });
      words = first;
      continue;
    }
    const said = words.join(" ");
    const own = said && q.kind !== "value" && q.kind !== "boolean" && !said.endsWith(q.name) ? said + " " + q.name : said || q.name;
    if (want.length) { socket(ARG + q.param, own, q); continue; }
    const [name = "", ...rest] = words;
    if (!several || (!rest.length && name.endsWith(q.name))) { socket(ARG + q.param, [...before, own].join(" "), q); continue; }
    const head = [...before, ...words.slice(0, 1)].join(" ");
    if (head) want.push({ name: HEAD, label: head });
    socket(ARG + q.param, rest.join(" ") || q.name, q);
  }
  if (!want.length) words.unshift(...before);
  for (const id of b.more ?? []) if (!want.some((w) => w.name === ARG + id)) socket(ARG + id, words.join(" ") || LOST);
  if (words.length) want.push({ name: END, label: words.join(" ") });
  if (aside.length) want.push({ name: SAID, label: "" });
  (b as HasAsides).asides = new Set(aside.map((q) => q.name));
  if (b.type === TELL) want.unshift({ name: WHO, label: mark, param: recipient() });
  lay(b, [...want, ...aside], b.type === TELL ? commandInput : undefined);
  if (b.type === TAIL_CALL && declaration?.outputs?.length) showResults(b.appendDummyInput("RESULTS"), declaration);
  if (b.type === TELL) drawCondition(b, cast, target);
  if (hasCallRow(b.type)) drawAnswers(b, declaration?.outputs ?? []);
  const said = b.getInput(SAID);
  if (said && !said.fieldRow.length) said.appendField(new SaidField((q) => saidOn(q as Call)));
}

function drawDo(b: Do): void {
  const want: Slot[] = [];
  let label: string = T.doBlock;
  for (const q of b.parts ?? []) {
    if (isParam(q)) { want.push({ name: ARG + q.param, label, param: q, tile: true }); label = ""; } else label += (label ? " " : "") + q.text;
  }
  if (label) want.push({ name: END, label });
  lay(b, want);
  if (!b.getInput(MOUTH)) b.appendStatementInput(MOUTH);
  b.moveInputBefore(MOUTH, null);
}

/** Reject provably wrong drops. Loaded or previously connected values remain editable. */
export function fitsPort(a: Blockly.Connection, b: Blockly.Connection): boolean {
  const socket = a.getParentInput() ? a : b, input = socket.getParentInput();
  if (!input) return true;
  const dest = socket.getSourceBlock() as Call, src = (socket === a ? b : a).getSourceBlock();
  const action = dest.type === CALL_ACTION && input.name.startsWith(WITH) ? dest.getInputTargetBlock(WHICH) as Action | null : null;
  if (action?.type !== ACTION && !isDirected(dest.type) && !((isCall(dest.type) || dest.type === RETURN) && input.name.startsWith(ARG))) return true;
  const p = declarationOf(dest.type, (action ?? dest).calls ?? "");
  if (!p) return true;
  const q = input.name === WHO ? recipient() : action ? byOrder(paramsOf(p))[Number(input.name.slice(WITH.length)) - 1] : fieldsOf(p, dest.type).find((v) => ARG + v.param === input.name);
  if (!q || q.kind === "value") return true;
  const state = (c: Blockly.Block): BlockState => ({ type: c.type, id: c.id, extraState: c.saveExtraState?.(), fields: { NUM: c.getFieldValue("NUM"), TEXT: c.getFieldValue("TEXT") } });
  const names = (src as Piece).dummyId ? knownNames(dest.workspace.getAllBlocks(false).filter((b) =>
    !b.isInsertionMarker() && (isDeclaration(b.type) || b.type === DO || hasCallRow(b.type) || isBinding(b.type) || "outs" in b)).map(state), commands) : new Map();
  const kind = knownKind(state(src), q, names);
  const problem = kind && portProblem(p, q, kind);
  if (problem) { toast(problem); return false; }
  return true;
}

const drawn = new WeakMap<Blockly.Workspace, string>();
/** After blocks came, went or changed. Returns whether the palette has to offer something else. */
export function syncProcedures(ws: Blockly.WorkspaceSvg): boolean {
  const defined = definitions(ws), here = new Set(defined.map((d) => d.procedure!.id));
  for (const c of [...allCalls(ws), ...(ws.getBlocksByType(ACTION, false) as Action[])]) c.getSvgRoot().classList.toggle("la-lost", !here.has(c.calls ?? ""));
  const hats = receivers(ws);
  for (const h of hats) here.add(h.procedure!.id);
  for (const c of ws.getBlocksByType(RETURN, false) as Call[]) c.getSvgRoot().classList.toggle("la-lost", !here.has(c.calls ?? ""));
  const now = JSON.stringify([...defined, ...hats].map((d) => [d.type, d.procedure])), was = drawn.get(ws);
  if (was !== now) {
    commands.clear();
    for (const s of cast) if (s.id !== editing) for (const b of s.scripts.blocks) if (b.type === RECEIVE) {
      const p = readProcedure(b);
      commands.set(p.id, p);
    }
    for (const h of hats) commands.set(h.procedure!.id, h.procedure!);
    quietly(() => {
      for (const h of hats) drawDefinition(h);
      for (const c of directed(ws)) if (commands.has(c.calls ?? "")) drawCall(c);
    });
  }
  for (const c of directed(ws)) c.getSvgRoot().classList.toggle("la-lost", !commands.has(c.calls ?? ""));
  drawn.set(ws, now);
  return was !== now;
}

// ---- making, changing, deleting ------------------------------------------------------------------------

function change(b: Definition, to: Procedure): void {
  const from = b.procedure!, ws = b.workspace, before = JSON.stringify(from), after = JSON.stringify(to);
  if (before === after) return;
  const group = Blockly.Events.getGroup();
  if (!group) Blockly.Events.setGroup(true);
  try {
    const uses = b.type === RECEIVE ? commandUses(ws, from.id) : wired(ws, from.id);
    for (const c of uses) {
      const keep = new Set(fieldsOf(to, c.type).map((q) => ARG + q.param));
      if (isDirected(c.type)) { keep.add(WHO); keep.add(ELSE); }
      setAside(c, keep);
    }
    b.loadExtraState!(to);
    Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, after));
    for (const c of uses) if (isCall(c.type) || c.type === TELL) follow(c, from, to);
  } finally { if (!group) Blockly.Events.setGroup(false); }
}

function changeDo(b: Do, parts: Part[]): void {
  const state = (): string => JSON.stringify(b.saveExtraState!(true)), before = state(), was = JSON.parse(before) as object, group = Blockly.Events.getGroup();
  if (JSON.stringify(b.parts ?? []) === JSON.stringify(parts)) return;
  if (!group) Blockly.Events.setGroup(true);
  try {
    setAside(b, new Set([MOUTH, ...paramsOf({ parts }).map((q) => ARG + q.param)]));
    b.loadExtraState!({ ...was, parts });
    Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, state()));
  } finally { if (!group) Blockly.Events.setGroup(false); }
}
/** The page for a "do": its name and what it knows by name. Null when nothing is to change. */
export const askDo = (title: string, parts: Part[]): Promise<Part[] | null> =>
  editProcedure(title, { id: "", parts: parts.some((q) => !isParam(q)) ? parts : [{ text: "" }, ...parts] }, "local").then((p) => p && p.parts);

async function make(ws: Blockly.WorkspaceSvg, kind = NEW_PROCEDURE): Promise<void> {
  const p = kind === NEW_COMMAND ? await editProcedure(T.newCommand, { ...newProcedure(), parts: [{ text: T.commandName }] }, "command")
    : kind === SHARE ? await choose(T.shareProcedure, T.shareHelp, [...available(ws).values()].map(({ owner, p }) => ({ label: owner + " · " + titleOf(p, T.actionGap) + answerNames(p), value: p }))) : await editProcedure(T.newProcedure, newProcedure());
  if (!p) return;
  const view = ws.getMetricsManager().getViewMetrics(true);
  const b = Blockly.serialization.blocks.append({ type: kind === NEW_COMMAND ? RECEIVE : DEFINITION, extraState: p, x: view.left + 30, y: view.top + 30 }, ws, { recordUndo: true }) as Blockly.BlockSvg;
  b.bumpNeighbours();
}

/** The definition behind the block the menu was opened on, a call, an action or itself; from the palette too. */
export function definitionOf(b: Blockly.Block | undefined): Definition | undefined {
  if (!b) return undefined;
  const ws = (b.workspace as Blockly.WorkspaceSvg).targetWorkspace ?? b.workspace;
  const id = b.type === DEFINITION ? (b as Definition).procedure?.id : isUse(b.type) && !isDirected(b.type) ? (b as Call | Action).calls : undefined;
  return id === undefined ? undefined : definitions(ws).find((d) => d.procedure!.id === id);
}

/** As in Scratch: a definition stays as long as something outside of it calls it or hands it over. Whichever way it was deleted, it comes back. */
function keepIfCalled(ws: Blockly.WorkspaceSvg, e: Blockly.Events.Abstract): void {
  if (e.type !== Blockly.Events.BLOCK_DELETE || !e.recordUndo) return;
  const was = (e as Blockly.Events.BlockDelete).oldJson as BlockState | undefined;
  if (was?.type !== DEFINITION) return;
  const { id } = readProcedure(was);
  setTimeout(() => { // the rest of the deletion is still on its way to the undo list
    if (!(callsOf(ws, id).length || isHanded(ws, id)) || definitions(ws).some((d) => d.procedure!.id === id)) return;
    ws.undo(false);
    toast(T.procedureKept);
  });
}

/** What there is to take: a button to make one, and those that are made. */
export function ownBlocks(ws: Blockly.WorkspaceSvg): Blockly.utils.toolbox.FlyoutDefinition {
  return [
    { kind: "button", text: T.newProcedure, callbackkey: NEW_PROCEDURE },
    { kind: "button", text: T.newCommand, callbackkey: NEW_COMMAND },
    ...(available(ws).size ? [{ kind: "button", text: T.shareProcedure, callbackkey: SHARE }] : []),
    ...definitions(ws).flatMap((d) => [CALL, TAIL_CALL, RETURN].map((type) => ({ kind: "block", type, extraState: { procedure: d.procedure!.id } }))),
    ...[...commands.values()].flatMap((p) => [
      { kind: "block", type: RECEIVE, extraState: p },
      ...[TELL, CAN, ...(p.outputs?.length && receivers(ws).some((h) => h.procedure!.id === p.id) ? [RETURN] : [])].map((type) => ({ kind: "block", type, extraState: { procedure: p.id } })),
    ]),
    ...WITH_OWN,
  ] as unknown as Blockly.utils.toolbox.FlyoutDefinition;
}

/** Once per workspace, before its palette is filled. */
export function setUpProcedures(ws: Blockly.WorkspaceSvg): void {
  ws.registerButtonCallback(SHARE, () => void make(ws, SHARE));
  ws.registerButtonCallback(NEW_COMMAND, () => void make(ws, NEW_COMMAND));
  ws.registerButtonCallback(NEW_PROCEDURE, () => void make(ws));
  ws.addChangeListener((e) => keepIfCalled(ws, e));
}

export function registerProcedureBlocks(): void {
  Blockly.Extensions.registerMutator("la_definition", {
    saveExtraState(this: Definition) { return this.procedure ? structuredClone(this.procedure) : null; },
    loadExtraState(this: Definition, s: Procedure) {
      this.procedure = structuredClone(s);
      if (this.type === RECEIVE) {
        if (!this.isInFlyout && !this.isInsertionMarker()) {
          commands.set(s.id, this.procedure);
          for (const h of receivers(this.workspace)) if (h !== this && h.procedure!.id === s.id) h.procedure = this.procedure;
        }
        quietly(() => {
          drawDefinition(this);
          // Undo reconnects removed inputs immediately after the mutation.
          for (const c of commandUses(this.workspace, s.id)) { delete c.more; drawCall(c); }
        });
        return;
      }
      shapes.set(s.id, this.procedure);
      quietly(() => { drawDefinition(this); for (const c of wired(this.workspace, s.id)) { delete c.more; drawCall(c); } for (const a of actionsOf(this.workspace, s.id)) drawAction(a); });
    },
  }, function (this: Definition) { this.dummies = given(this, null); this.setDragStrategy(new NamesDrag(this)); });
  Blockly.Extensions.registerMutator("la_call", {
    // a socket the definition does not have is not written down: what is in it says so (see readyCalls)
    saveExtraState(this: Call, full?: boolean) {
      if (this.calls === undefined) return null;
      const site = hasCallRow(this.type) && !this.isInFlyout && this.dummies?.().length ? this.site ?? this.id : undefined;
      return { procedure: this.calls, ...(site ? { site } : {}), ...(this.condition ? { condition: this.condition } : {}),
        ...(this.otherwise ? { otherwise: true } : {}), ...(full && this.more ? { more: this.more } : {}) };
    },
    loadExtraState(this: Call, s: CommandOptions & { procedure: string; site?: string; target?: string; more?: string[] }) {
      this.calls = s.procedure;
      if (s.site) this.site = s.site; else delete this.site;
      if (this.type === TELL) { this.condition = s.condition; this.otherwise = s.otherwise; }
      if (s.more) this.more = s.more; else delete this.more;
      quietly(() => drawCall(this, s.target));
    },
  }, function (this: Call) { keepShut(this); });
  Blockly.Extensions.registerMutator("la_action", {
    saveExtraState(this: Action) { return this.calls === undefined ? null : { procedure: this.calls }; },
    loadExtraState(this: Action, s: { procedure: string }) { this.calls = s.procedure; quietly(() => drawAction(this)); },
  }, function (this: Action) { this.setDragStrategy(new ActionDrag(this)); });
  Blockly.Extensions.registerMutator("la_call_action", {
    saveExtraState(this: Press) { return { gives: givesIn(this) }; },
    loadExtraState(this: Press, s: { gives: number }) { this.gives = s.gives; quietly(() => drawPress(this)); },
  }, function (this: Press) { quietly(() => drawPress(this)); });
  Blockly.Extensions.registerMutator("la_do", {
    saveExtraState(this: Do) { return { parts: structuredClone(this.parts ?? []) }; },
    loadExtraState(this: Do, s: { parts: Part[] }) {
      this.parts = structuredClone(readDo({ type: DO, extraState: s }));
      quietly(() => drawDo(this));
    },
  }, function (this: Do) { this.dummies = given(this, MOUTH); drawDo(this); this.setDragStrategy(new NamesDrag(this)); });
  Blockly.Extensions.registerMutator("la_param", {
    saveExtraState(this: Parameter) { return this.param === undefined ? null : { param: this.param }; },
    loadExtraState(this: Parameter, s: { param: string }) { this.param = s.param; },
  }, function (this: Parameter) { this.dummyId = () => this.param ?? null; });
  const menu = Blockly.ContextMenuRegistry.registry;
  if (!menu.getItem("la_edit_command")) menu.register({
    id: "la_edit_command", weight: 0, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.editCommand,
    preconditionFn: ({ block }) => block?.type === RECEIVE && !block.isInFlyout ? "enabled" : "hidden",
    callback: ({ block }) => {
      const hat = block as Definition;
      void editProcedure(T.editCommand, hat.procedure!, "command").then((p) => { if (p && !hat.isDeadOrDying()) change(hat, p); });
    },
  });
  if (!menu.getItem("la_edit_procedure")) menu.register({
    id: "la_edit_procedure", weight: 0, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.editProcedure,
    preconditionFn: (scope) => (definitionOf(scope.block) ? "enabled" : "hidden"),
    callback: (scope) => {
      const d = definitionOf(scope.block);
      if (d) void editProcedure(T.editProcedure, d.procedure!).then((p) => { if (p && !d.isDeadOrDying()) change(d, p); });
    },
  });
  if (!menu.getItem("la_find_definition")) menu.register({
    id: "la_find_definition", weight: 0, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.findDefinition,
    preconditionFn: (scope) => (scope.block?.type !== DEFINITION && definitionOf(scope.block) ? "enabled" : "hidden"),
    callback: (scope) => {
      const d = definitionOf(scope.block);
      if (!d) return;
      d.workspace.centerOnBlock(d.id);
      Blockly.getFocusManager().focusNode(d);
    },
  });
  if (!menu.getItem("la_edit_do")) menu.register({
    id: "la_edit_do", weight: 0, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.editDo,
    preconditionFn: (scope) => (scope.block?.type === DO && !scope.block.isInFlyout ? "enabled" : "hidden"),
    callback: (scope) => {
      const b = scope.block as Do;
      void askDo(T.editDo, b.parts ?? []).then((parts) => { if (parts && !b.isDeadOrDying()) changeDo(b, parts); });
    },
  });
}
