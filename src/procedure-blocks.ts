// Blocks a person makes, in the editor. The definition is the only place that says what the block looks like; calls grow
// their sockets from it and pieces take their name from it, now and whenever it changes. Undoing the change of the
// definition brings all of that back. Dragging a parameter on the definition gives a piece, like the letter of a sum.
// A "do" is both in one: it says what it is called and what it knows by name, and has the sockets for what those are.
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { compact, outlineOf } from "./block-look.ts";
import { toast } from "./dialogs.ts";
import { pieceOver, pressedOn } from "./drag-piece.ts";
import { ARG, CALL, DEFINITION, DO, MOUTH, PARAM_BLOCK, type Param, type Part, type Procedure, TAIL_CALL, calledBy, isCall, isParam, paramsOf, readDo, readProcedure } from "./procedures.ts";
import { editProcedure, newProcedure } from "./procedure-sheet.ts";
import { type BlockState, walkBlocks } from "./project.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";

export const NEW_PROCEDURE = "LA_NEW_PROCEDURE";
/** What stands where a definition or a parameter is missing. */
const LOST = "?";
const LABEL = "LABEL_", TILE = "TILE_", IS = "IS_", HEAD = "HEAD", END = "END";

export type Definition = Blockly.BlockSvg & { procedure?: Procedure };
/** Has sockets for parameters. */
type Holder = Blockly.BlockSvg & {
  /** What was typed into sockets that went away, in case they come back. */
  typed?: Map<string, Blockly.serialization.blocks.State>;
};
export type Do = Holder & { parts?: Part[] };
/** Of either kind: one that is come back from, or "run and exit". */
export type Call = Holder & {
  calls?: string;
  /** Sockets something was in when it was loaded, that the definition does not have (it is in another sprite, or gone). */
  more?: string[];
};
type Piece = Blockly.BlockSvg & { param?: string };

/** What every custom block seen so far looks like: a call can be there before its definition, or in another sprite. */
const shapes = new Map<string, Procedure>();
/** Every definition in a project, before one of its sprites is opened. */
export function learnProcedures(blocks: BlockState[]): void {
  for (const b of walkBlocks(blocks)) if (b.type === DEFINITION) { const p = readProcedure(b); shapes.set(p.id, p); }
}
/** Blocks about to be put on the workspace: calls that carry more than their definition has are told so, for Blockly refuses a socket that is not there. */
export function readyCalls<B extends BlockState>(blocks: B[]): B[] {
  const copy = structuredClone(blocks);
  learnProcedures(copy);
  for (const b of walkBlocks(copy)) if (isCall(b.type)) {
    const p = shapes.get(calledBy(b)), known = new Set(p ? paramsOf(p).map((q) => ARG + q.param) : []);
    const more = Object.keys(b.inputs ?? {}).filter((k) => !known.has(k)).map((k) => k.slice(ARG.length));
    const { more: _, ...kept } = b.extraState as { more?: string[] };
    b.extraState = { ...kept, ...(more.length ? { more } : {}) };
  }
  return copy;
}

const definitions = (ws: Blockly.Workspace): Definition[] => (ws.getBlocksByType(DEFINITION, false) as Definition[]).filter((b) => b.procedure && !b.isInsertionMarker());
const dos = (ws: Blockly.Workspace): Do[] => (ws.getBlocksByType(DO, false) as Do[]).filter((b) => !b.isInsertionMarker());
const allCalls = (ws: Blockly.Workspace): Call[] => [CALL, TAIL_CALL].flatMap((t) => ws.getBlocksByType(t, false) as Call[]);
export const callsOf = (ws: Blockly.Workspace, id: string): Call[] => allCalls(ws).filter((b) => b.calls === id);
/** What follows from a definition is not a step of its own in the undo list. */
export function quietly(run: () => void): void {
  Blockly.Events.disable();
  try { run(); } finally { Blockly.Events.enable(); }
}

// ---- the parameter on the definition, or on a "do" -------------------------------------------------------------------

/** Looks like the piece that comes off it. */
class ParamField extends Blockly.Field<string> {
  override EDITABLE = false;
  override SERIALIZABLE = false;
  private outline: SVGPathElement | null = null;
  readonly param: Param;
  constructor(param: Param) { super(Blockly.Field.SKIP_SETUP); this.param = param; this.setValue(param.name); }
  protected override initView(): void {
    this.outline = Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.PATH, {}, this.fieldGroup_);
    this.createTextElement_();
    this.fieldGroup_!.classList.add("la-param");
  }
  protected override updateSize_(): void {
    const h = this.getConstants()!.FIELD_BORDER_RECT_HEIGHT, text = this.textElement_ ? Blockly.utils.dom.getTextWidth(this.textElement_) : 0;
    const w = compact() ? Math.max(32, text + 20) : Math.max(40, text + 28);
    this.size_ = new Blockly.utils.Size(w, h);
    this.positionTextElement_((w - text) / 2, text);
    this.outline?.setAttribute("d", outlineOf(this.param.kind === "boolean" ? ["Boolean"] : [], this, w, h));
  }
}
class NamesDrag extends Blockly.dragging.BlockDragStrategy {
  protected override getTargetBlock(): Blockly.BlockSvg {
    for (const f of this.block.getFields()) {
      const tile = f instanceof ParamField ? f.getSvgRoot() : null;
      if (!pressedOn(tile)) continue;
      const { param, kind } = (f as ParamField).param;
      const piece = pieceOver(tile, this.block.workspace, { type: PARAM_BLOCK[kind], extraState: { param } });
      nameParams(this.block.workspace);
      piece.render();
      return piece;
    }
    return super.getTargetBlock();
  }
}

// ---- drawing from the definition -----------------------------------------------------------------------

function drawDefinition(b: Definition): void {
  for (const i of [...b.inputList]) b.removeInput(i.name, true);
  const line = b.appendDummyInput(END).appendField(T.define);
  for (const p of b.procedure!.parts) line.appendField(isParam(p) ? new ParamField(p) : new Blockly.FieldLabel(p.text));
}

/** A socket, or one of the ends of the row, and the words in front of it. `tile`: the parameter stands there to be dragged off, and the socket is what it is. `blank`: what there is to type into, where that is not plain text. */
export interface Slot { name: string; label: string; param?: Param; tile?: boolean; blank?: Blockly.serialization.blocks.State }

/** A socket that stays keeps what is in it. `ours`: which sockets of the block are laid here at all. */
export function lay(b: Holder, want: Slot[], ours = (name: string): boolean => name !== MOUTH): void {
  const typed = (b.typed ??= new Map());
  for (const i of b.inputList.filter((q) => ours(q.name) && !want.some((w) => w.name === q.name))) {
    const shadow = i.connection?.getShadowState(true);
    if (shadow) typed.set(i.name, shadow);
    b.removeInput(i.name, true);
  }
  for (const { name, label, param, tile, blank } of want) {
    const there = b.getInput(name), input = there ?? (name === END || name === HEAD ? b.appendDummyInput(name) : b.appendValueInput(name));
    for (const f of [LABEL, TILE, IS]) if (input.fieldRow.some((q) => q.name === f + name)) input.removeField(f + name);
    let at = 0;
    if (label) at = input.insertFieldAt(at, new Blockly.FieldLabel(label), LABEL + name);
    if (tile) { at = input.insertFieldAt(at, new ParamField(param!), TILE + name); input.insertFieldAt(at, new Blockly.FieldLabel("="), IS + name); }
    if (!there && param?.kind === "boolean") input.setCheck("Boolean");
    if (!there && (blank || param?.kind === "value")) input.connection!.setShadowState(typed.get(name) ?? blank ?? { type: "la_text", fields: { TEXT: "" } });
    b.moveInputBefore(name, null);
  }
}

/** Sockets in the order of the definition. One with no words of the maker's right in front of it says the name of its parameter; of several,
    the first one as well, unless the name of the block, which is the first thing written, says it already. */
function drawCall(b: Call): void {
  const parts = shapes.get(b.calls ?? "")?.parts ?? [{ text: LOST }], several = paramsOf({ parts }).length > 1, want: Slot[] = [];
  const before = b.type === TAIL_CALL ? [T.tailCallBefore] : [];
  let words: string[] = []; // since the last socket
  const socket = (name: string, label: string, param?: Param): void => { want.push({ name, label, param }); words = []; };
  for (const q of parts) {
    if (!isParam(q)) { if (q.text.trim()) words.push(q.text); continue; }
    const own = words.join(" ") || q.name;
    if (want.length) { socket(ARG + q.param, own, q); continue; }
    const [name = "", ...rest] = words;
    if (!several || (!rest.length && name.endsWith(q.name))) { socket(ARG + q.param, [...before, own].join(" "), q); continue; }
    const head = [...before, ...words.slice(0, 1)].join(" ");
    if (head) want.push({ name: HEAD, label: head });
    socket(ARG + q.param, rest.join(" ") || q.name, q);
  }
  if (!want.length) words.unshift(...before);
  for (const id of b.more ?? []) if (!want.some((w) => w.name === ARG + id)) socket(ARG + id, words.join(" ") || LOST);
  if (b.type === TAIL_CALL) words.push(T.tailCallAfter);
  if (words.length) want.push({ name: END, label: words.join(" ") });
  lay(b, want);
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

/** Every piece shows the name of its parameter as it is now. */
function nameParams(ws: Blockly.Workspace): void {
  const pieces = Object.values(PARAM_BLOCK).flatMap((t) => ws.getBlocksByType(t, false)) as Piece[];
  if (!pieces.length) return;
  const names = new Map([...definitions(ws).map((d) => d.procedure!), ...dos(ws).map((d) => ({ parts: d.parts ?? [] }))].flatMap(paramsOf).map((q) => [q.param, q.name]));
  quietly(() => {
    for (const p of pieces) {
      const name = names.get(p.param ?? "") ?? LOST;
      if (p.getFieldValue("NAME") !== name) p.setFieldValue(name, "NAME");
    }
  });
}

const drawn = new WeakMap<Blockly.Workspace, string>();
/** After blocks came, went or changed. Returns whether the palette has to offer something else. */
export function syncProcedures(ws: Blockly.WorkspaceSvg): boolean {
  nameParams(ws);
  const defined = definitions(ws), here = new Set(defined.map((d) => d.procedure!.id));
  for (const c of allCalls(ws)) c.getSvgRoot().classList.toggle("la-lost", !here.has(c.calls ?? ""));
  const now = JSON.stringify(defined.map((d) => d.procedure)), was = drawn.get(ws);
  drawn.set(ws, now);
  return was !== now;
}

// ---- making, changing, deleting ------------------------------------------------------------------------

function change(b: Definition, to: Procedure): void {
  const from = b.procedure!, ws = b.workspace, before = JSON.stringify(from), after = JSON.stringify(to);
  if (before === after) return;
  const keep = new Set(paramsOf(to).map((q) => ARG + q.param));
  const group = Blockly.Events.getGroup();
  if (!group) Blockly.Events.setGroup(true);
  try {
    for (const c of callsOf(ws, from.id)) setAside(c, keep);
    b.loadExtraState!(to);
    Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, after));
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
  editProcedure(title, { id: "", parts: parts.some((q) => !isParam(q)) ? parts : [{ text: "" }, ...parts], warp: false }, true).then((p) => p && p.parts);

async function make(ws: Blockly.WorkspaceSvg): Promise<void> {
  const p = await editProcedure(T.newProcedure, newProcedure());
  if (!p) return;
  const view = ws.getMetricsManager().getViewMetrics(true);
  const b = Blockly.serialization.blocks.append({ type: DEFINITION, extraState: p, x: view.left + 30, y: view.top + 30 }, ws, { recordUndo: true }) as Blockly.BlockSvg;
  b.bumpNeighbours();
}

/** The definition behind the block the menu was opened on; from the palette too. */
export function definitionOf(b: Blockly.Block | undefined): Definition | undefined {
  if (!b) return undefined;
  const ws = (b.workspace as Blockly.WorkspaceSvg).targetWorkspace ?? b.workspace;
  const id = b.type === DEFINITION ? (b as Definition).procedure?.id : isCall(b.type) ? (b as Call).calls : undefined;
  return id === undefined ? undefined : definitions(ws).find((d) => d.procedure!.id === id);
}

/** As in Scratch: a definition stays as long as something outside of it calls it. Whichever way it was deleted, it comes back. */
function keepIfCalled(ws: Blockly.WorkspaceSvg, e: Blockly.Events.Abstract): void {
  if (e.type !== Blockly.Events.BLOCK_DELETE || !e.recordUndo) return;
  const was = (e as Blockly.Events.BlockDelete).oldJson as BlockState | undefined;
  if (was?.type !== DEFINITION) return;
  const { id } = readProcedure(was);
  setTimeout(() => { // the rest of the deletion is still on its way to the undo list
    if (!callsOf(ws, id).length || definitions(ws).some((d) => d.procedure!.id === id)) return;
    ws.undo(false);
    toast(T.procedureKept);
  });
}

/** What there is to take: after "do", a button to make one, and those that are made. */
export function withOwnBlocks(ws: Blockly.WorkspaceSvg, others: readonly { type?: string }[]): Blockly.utils.toolbox.FlyoutDefinition {
  const own = [
    { kind: "button", text: T.newProcedure, callbackkey: NEW_PROCEDURE },
    ...definitions(ws).flatMap((d) => [CALL, TAIL_CALL].map((type) => ({ kind: "block", type, extraState: { procedure: d.procedure!.id } }))),
  ];
  return others.flatMap((q) => (q.type === DO ? [q, ...own] : [q])) as unknown as Blockly.utils.toolbox.FlyoutDefinition;
}

/** Once per workspace, before its palette is filled. */
export function setUpProcedures(ws: Blockly.WorkspaceSvg): void {
  ws.registerButtonCallback(NEW_PROCEDURE, () => void make(ws));
  ws.addChangeListener((e) => keepIfCalled(ws, e));
}

export function registerProcedureBlocks(): void {
  Blockly.Extensions.registerMutator("la_definition", {
    saveExtraState(this: Definition) { return this.procedure ? structuredClone(this.procedure) : null; },
    loadExtraState(this: Definition, s: Procedure) {
      this.procedure = structuredClone(s);
      shapes.set(s.id, this.procedure);
      quietly(() => { drawDefinition(this); for (const c of callsOf(this.workspace, s.id)) { delete c.more; drawCall(c); } });
      nameParams(this.workspace);
    },
  }, function (this: Definition) { this.setDragStrategy(new NamesDrag(this)); });
  Blockly.Extensions.registerMutator("la_call", {
    // a socket the definition does not have is not written down: what is in it says so (see readyCalls)
    saveExtraState(this: Call, full?: boolean) { return this.calls === undefined ? null : { procedure: this.calls, ...(full && this.more ? { more: this.more } : {}) }; },
    loadExtraState(this: Call, s: { procedure: string; more?: string[] }) {
      this.calls = s.procedure;
      if (s.more) this.more = s.more; else delete this.more;
      quietly(() => drawCall(this));
    },
  });
  Blockly.Extensions.registerMutator("la_do", {
    saveExtraState(this: Do) { return { parts: structuredClone(this.parts ?? []) }; },
    loadExtraState(this: Do, s: { parts: Part[] }) {
      this.parts = structuredClone(readDo({ type: DO, extraState: s }));
      quietly(() => drawDo(this));
      nameParams(this.workspace);
    },
  }, function (this: Do) { drawDo(this); this.setDragStrategy(new NamesDrag(this)); });
  Blockly.Extensions.registerMutator("la_param", {
    saveExtraState(this: Piece) { return this.param === undefined ? null : { param: this.param }; },
    loadExtraState(this: Piece, s: { param: string }) { this.param = s.param; },
  });
  const menu = Blockly.ContextMenuRegistry.registry;
  if (!menu.getItem("la_edit_procedure")) menu.register({
    id: "la_edit_procedure", weight: 0, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.editProcedure,
    preconditionFn: (scope) => (definitionOf(scope.block) ? "enabled" : "hidden"),
    callback: (scope) => {
      const d = definitionOf(scope.block);
      if (d) void editProcedure(T.editProcedure, d.procedure!).then((p) => { if (p && !d.isDeadOrDying()) change(d, p); });
    },
  });  if (!menu.getItem("la_edit_do")) menu.register({
    id: "la_edit_do", weight: 0, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.editDo,
    preconditionFn: (scope) => (scope.block?.type === DO && !scope.block.isInFlyout ? "enabled" : "hidden"),
    callback: (scope) => {
      const b = scope.block as Do;
      void askDo(T.editDo, b.parts ?? []).then((parts) => { if (parts && !b.isDeadOrDying()) changeDo(b, parts); });
    },
  });
}
