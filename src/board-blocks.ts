// A board: a block on which some of the variables of the sprite whose scripts are open stand together, a line for each: its name, and what it is right now in
// the one of them that is looked at. It is a group for whoever makes the project, like a #region and not like an object: the variables are that sprite's own
// and scripts run the same whichever board they are on. There may be several, and every variable of a sprite's own is on exactly one: a new one is made with the plus
// on a board, and a board that still has variables is not deleted.
// Dragging a name off a board gives the small block that names the variable. That block reads it where a value goes, and says which variable is meant in
// the socket of "set", "change", "show" and "hide", where nothing else fits. It has no menu to pick another from: it is taken off a board or out of the
// palette as what it is, and renaming and deleting are in the menu of the block, as in Scratch, and on the board. Let go over a board it puts
// its variable on that board, and is gone.
// Saved with the block: its title, and extraState { cells: [ids] }. Whose it is and the values are looked up each time it is painted.
// A board of constants is the same with another colour: a constant is one number for the sprite and all its clones, so there it does not matter which one is looked at.
// What names a constant is another block, which goes wherever a value goes and into no socket that says what is changed.
// A board of imports is the same for shared variables, which belong to nobody: those on it are the ones that whoever makes the project wants in these scripts, used
// or not. Being on it is the import; there is no other record of it, and what is used is counted from the blocks and changes nothing here. It lists the shared ones
// that are not imported as well, can make a new one, and says of each on it how the blocks here use it. Taken off it only when no block here uses it; and a
// shared variable is deleted only when no scripts import it.
// created 2026-12-29 by Claude Code
import * as Blockly from "blockly/core";
import { LinesChecker, LinesDrag } from "./block-lines.ts";
import { SHOULDER } from "./block-look.ts";
import { ask, choose, toast } from "./dialogs.ts";
import { pieceOver, pressedOn } from "./drag-piece.ts";
import { type IconName, roomOf } from "./control-looks.ts";
import { Control, drawIcon } from "./controls.ts";
import { HOLDS, type Holds } from "./holds.ts";
import { mayGo } from "./output-blocks.ts";
import { ARG, RETURN, TELL, isCall } from "./procedures.ts";
import { fitsPort, quietly } from "./procedure-blocks.ts";
import { BOARD, type BlockState, CELL, CONSTANT_BLOCK, CONSTANT_BOARD, IMPORT_BOARD, NAME_BLOCK, TABLE, cellsOf, isBoard, isCellBlock } from "./project.ts";
import { originOf } from "./shelves.ts";
import { T } from "./strings.ts";

/** What Blockly calls the type of a constant. A variable has none. */
export const CONSTANT = "constant";
/** What can be on a board: a sprite's own variable, its own constant, or a variable that is shared. */
export type Kind = "own" | "constant" | "shared";
const KINDS: Readonly<Record<string, Kind>> = { [BOARD]: "own", [CONSTANT_BOARD]: "constant", [IMPORT_BOARD]: "shared" };
const kindOn = (b: Blockly.Block): Kind => KINDS[b.type]!;
/** Filled in by the app. */
export const boards = {
  /** What the scripts that are open could name, by id: what belongs to that sprite, and all that is shared, imported or not. The name, and what the one that is looked at has for it right now, in words. */
  all: (): ReadonlyMap<string, { name: string; value: string; kind: Kind }> => new Map(),
  shared: (_variable: string): boolean => false,
  /** What it was said to hold; undefined: anything. And to say so. */
  holds: (_variable: string): Holds | undefined => undefined,
  lifetime: (_variable: string): string => "",
  changeLifetime: (_variable: string): void => {},
  setHolds: (_variable: string, _holds: Holds | undefined): void => {},
  /** Whose scripts import this one, by name, those that are open among them. */
  importers: (_variable: string): string[] => [],
  /** Blocks came that use shared variables of these names which are not imported here. Whether to import them; if not, the blocks go again. */
  mayImport: async (_names: string[]): Promise<boolean> => false,
  /** Whose they are, and which one of them is looked at. */
  whose: (): string => "",
  /** A value was tapped: ask for another. */
  edit: (_variable: string): void => {},
  /** The plus was tapped. Resolves to a name that is free, or null. The variable made next is of this kind. */
  name: async (_kind: Kind): Promise<string | null> => null,
  /** Another name for a constant. Resolves to one that is free, or null. */
  rename: async (_constant: string): Promise<string | null> => null,
};

export type Board = Blockly.BlockSvg & {
  /** In order. One that is no variable of this sprite (any more) is not shown and not saved; it is kept for when deleting it is undone. */
  cells?: string[];
  /** Made at least this wide by hand, in units of the workspace. */
  asked?: number | undefined;
  /** What the lines were last made for. */
  laid?: string | undefined;
};
/** On what stands on a board for a variable: which one. */
const OF = "data-variable";
const HEAD = "HEAD", ROW = "ROW_", OUT = "OUT_", ADD = "ADD", OTHERS = "OTHERS", TITLE = "TITLE", WHOSE = "WHOSE";
/** Check of the socket that only a block that names a variable fits into: the one on a block that does something to it. */
export const NAMES = "la_cell";
const { createSvgElement, getTextWidth } = Blockly.utils.dom, { Svg, Size } = Blockly.utils;

export const boardsOf = (ws: Blockly.Workspace): Board[] => (Object.keys(KINDS).flatMap((t) => ws.getBlocksByType(t, false)) as Board[]).filter((b) => !b.isInsertionMarker());
const forConstants = (b: Blockly.Block): boolean => b.type === CONSTANT_BOARD;
/** The variables on a board, or the constants, in order. */
export const cellsOn = (b: Board): string[] => { const all = boards.all(); return (b.cells ?? []).filter((id) => all.get(id)?.kind === kindOn(b)); };
/** The shared variables that these scripts import, as they stand right now. */
export const importsOn = (ws: Blockly.Workspace): Set<string> => new Set(boardsOf(ws).flatMap((b) => (b.type === IMPORT_BOARD ? cellsOn(b) : [])));
/** What names this one, which is on a board of that type. */
export const nameBlock = (variable: string, board: string): BlockState => ({ type: board === CONSTANT_BOARD ? CONSTANT_BLOCK : NAME_BLOCK, fields: { VAR: { id: variable } } });
/** What stands in front of its name, wherever that is written: on this block, or in a list. */
export const iconOf = (variable: string, on: Blockly.Block | null): IconName | undefined => (originOf(on?.getStyleName() ?? "")?.lock ? "lock" : boards.holds(variable));
const named = (b: Blockly.Block): string => String(b.getFieldValue("VAR"));
/** The scripts a block of the palette is for. */
const scriptsOf = (b: Blockly.Block): Blockly.WorkspaceSvg => (b.workspace as Blockly.WorkspaceSvg).targetWorkspace ?? (b.workspace as Blockly.WorkspaceSvg);

// ---- what stands on a board -------------------------------------------------------------------------------

/** The board something stands on. */
const boardOf = (f: Blockly.Field): Board => f.getSourceBlock() as Board;

/** The name of a variable, or, of a shared one that is not imported, only what it is called: nothing comes off that. Tapped, it asks what to do with the variable. */
class NameTile extends Control {
  constructor(variable: string, name: string, out = false) { super(out ? "absent" : "piece", name, (b) => void cellMenu(b as Board, variable), variable); }
  protected override initView(): void { super.initView(); this.fieldGroup_!.classList.add("la-cell"); }
  protected override icon(): IconName | undefined { return iconOf(this.variable!, this.getSourceBlock()); }
  /** All on a board are as wide as the widest, so that what they are stands in a column. */
  protected override wide(): number { return Math.max(super.wide(), ...[...boardOf(this).getFields()].map((f) => (f instanceof NameTile ? f.alone() : 0))); }
  private alone(): number { return super.wide(); }
}
const button = (text: string, run: (b: Board) => void, variable?: string): Control => new Control("press", text, run as (b: Blockly.BlockSvg) => void, variable);
const plus = (run: (b: Board) => void): Control => new Control("sign", "＋", run as (b: Blockly.BlockSvg) => void);

const untitled = (b: Blockly.Block): string => ({ own: T.boardUntitled, constant: T.constantBoardUntitled, shared: T.importBoardUntitled })[kindOn(b)];
/** What a board is called, written on its head like the words on a hat. While it is called nothing, it says what it is. Changed in the menu of the block. */
class TitleField extends Blockly.FieldLabelSerializable {
  protected override getDisplayText_(): string {
    const text = this.getValue() ? super.getDisplayText_() : untitled(this.getSourceBlock()!), b = this.getSourceBlock() as Board | null, room = b?.asked && this.textElement_ ? roomForTitle(b) : Infinity;
    if (room === Infinity || this.wide(text) <= room) return text; // measuring asks the page for its styles
    let n = text.length - 1;
    while (n > 1 && this.wide(`${text.slice(0, n)}…`) > room) n--;
    return `${text.slice(0, n).trimEnd()}…`;
  }
  private wide(text: string): number { return this.textElement_ ? measure(this.textElement_, text) : 0; }
}
const pens = new WeakMap<Element, CanvasRenderingContext2D>();
/** Of words that are not on the block yet. */
function measure(like: SVGTextElement, text: string): number {
  let pen = pens.get(like);
  if (!pen) { pen = document.createElement("canvas").getContext("2d")!; const s = getComputedStyle(like); pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; pens.set(like, pen); }
  return pen.measureText(text).width;
}
/** What the title of a board of this width can take: a board is never narrower than its lines. */
function roomForTitle(b: Board): number {
  const lines = b.inputList.filter((i) => i.name.startsWith(ROW) || i.name.startsWith(OUT) || i.name === ADD).map((i) => i.fieldRow.reduce((w, f) => w + f.getSize().width + 8, 8));
  const whose = b.getFieldValue(WHOSE) ? b.getField(WHOSE)!.getSize().width + 8 : 0;
  return Math.max(b.asked!, ...lines) - 2 * (8 + SHOULDER.in) - whose - 4;
}

/** The variable a block names. Not a menu: nothing happens when it is tapped, and it has no arrow. */
class NameOnly extends Blockly.FieldVariable {
  protected override createSVGArrow_(): void {}
  protected override createTextArrow_(): void {}
  override isClickable(): boolean { return false; }
  /** The block itself is what the name stands on: no frame in between. */
  override initView(): void { super.initView(); this.fieldGroup_?.classList.add("la-bare"); }
  /** With the same picture in front as on its board. */
  protected override render_(): void {
    super.render_();
    if (!this.fieldGroup_ || !this.textElement_) return;
    const icon = iconOf(this.getValue() ?? "", this.getSourceBlock()), room = roomOf(icon), x = Number(this.textElement_.getAttribute("x"));
    drawIcon(this.fieldGroup_, icon, x, this.size_.height);
    if (!room) return;
    this.textElement_.setAttribute("x", String(x + room));
    this.size_ = new Size(this.size_.width + room, this.size_.height);
    this.borderRect_?.setAttribute("width", String(this.size_.width));
  }
  /** What is shared has another colour than what is the sprite's own. */
  protected override doValueUpdate_(id: string): void {
    super.doValueUpdate_(id);
    const b = this.getSourceBlock();
    if (b?.type !== NAME_BLOCK) return;
    const style = boards.shared(id) ? "shared_block" : "state_block";
    if (b.getStyleName() !== style) b.setStyle(style);
  }
}

class BoardDrag extends LinesDrag {
  protected override getTargetBlock(): Blockly.BlockSvg {
    if (!this.block.isInFlyout) for (const f of this.block.getFields()) {
      const tile = f instanceof NameTile && f.kind === "piece" ? f.getSvgRoot() : null;
      if (!pressedOn(tile)) continue;
      const piece = pieceOver(tile, this.block.workspace, nameBlock((f as NameTile).variable!, this.block.type));
      piece.render();
      return piece;
    }
    return super.getTargetBlock();
  }
}

// ---- drawing ----------------------------------------------------------------------------------------------

function build(b: Board): void {
  b.appendEndRowInput(HEAD).appendField(new TitleField("", "la-alias"), TITLE).appendField(new Blockly.FieldLabel(""), WHOSE);
  const last = b.appendDummyInput(ADD).appendField(plus((q) => void add(q)));
  if (b.type === IMPORT_BOARD && !b.isInFlyout) last.appendField(button("", fold), OTHERS);
}
/** Boards of imports that do not list what is not imported, by id. Only for looking, and only for now: not saved. */
const folded = new Set<string>();
function fold(b: Board): void { if (!folded.delete(b.id)) folded.add(b.id); paintBoards(b.workspace); }

/** The shared variables that these scripts do not import. */
const notImported = (ws: Blockly.Workspace): string[] => { const here = importsOn(ws); return [...boards.all()].flatMap(([id, v]) => (v.kind === "shared" && !here.has(id) ? [id] : [])); };

/** A line for each variable that is on it; on a board of imports one for each that could be as well. Only when the names or their order have changed. */
function lay(b: Board): void {
  const all = boards.all(), rows = cellsOn(b), imports = b.type === IMPORT_BOARD && !b.isInFlyout, others = imports ? notImported(b.workspace) : [], shown = folded.has(b.id) ? [] : others;
  if (imports) quietly(() => { (b.getField(OTHERS) as Control).show(T.notImportedCount(others.length, shown.length === others.length)); });
  const now = JSON.stringify([rows, shown].map((ids) => ids.map((id) => [id, all.get(id)!.name, boards.holds(id)])));
  if (now === b.laid) return;
  b.laid = now;
  quietly(() => {
    for (const i of [...b.inputList]) if (i.name.startsWith(ROW) || i.name.startsWith(OUT)) b.removeInput(i.name, true);
    for (const id of rows) {
      const v = all.get(id)!, line = b.appendEndRowInput(ROW + id).appendField(new NameTile(id, v.name)).appendField(new Control("value", v.value, () => boards.edit(id), id));
      if (imports) line.appendField(button(useOf(b.workspace, id), (q) => seek(q, id), id));
      b.moveInputBefore(ROW + id, ADD);
    }
    for (const id of shown) b.appendEndRowInput(OUT + id).appendField(new NameTile(id, all.get(id)!.name, true)).appendField(button(T.importIt, (q) => step(() => change(q, [...without(q, id), id]))));
  });
}

/** After blocks or variables came, went or changed, and every frame in which something may have: whose they are, and what each is. Not while a block is in the hand. The one in the palette is only there to be taken. */
export function paintBoards(ws: Blockly.WorkspaceSvg): void {
  if (ws.isDragging()) return;
  const all = boards.all(), whose = boards.whose();
  for (const b of boardsOf(ws)) {
    lay(b);
    quietly(() => {
      const of = { own: whose, constant: "", shared: T.importedCount(cellsOn(b).length) }[kindOn(b)];
      if (b.getFieldValue(WHOSE) !== of) b.setFieldValue(of, WHOSE);
      for (const f of b.getFields()) if (f instanceof Control && f.variable) { if (f.kind === "value") f.show(all.get(f.variable)?.value ?? ""); else if (f.kind === "press") f.show(useOf(ws, f.variable)); };
    });
  }
}

// ---- where a shared variable is used in these scripts --------------------------------------------------------

/** The blocks here that name it, from top to bottom. Not what they call, and not whether they ever run. */
const usesOf = (ws: Blockly.WorkspaceSvg, variable: string): Blockly.BlockSvg[] => (ws.getBlocksByType(NAME_BLOCK, false) as Blockly.BlockSvg[]).filter((b) => named(b) === variable && !b.isInsertionMarker())
  .sort((a, b) => a.getRelativeToSurfaceXY().y - b.getRelativeToSurfaceXY().y);
/** What is done with it, and in how many places, in words. One that lies about by itself counts: it reads. */
function useOf(ws: Blockly.WorkspaceSvg, variable: string): string {
  const uses = usesOf(ws, variable), how = { read: false, write: false, show: false };
  for (const b of uses) {
    const into = b.outputConnection?.targetConnection, type = into?.getParentInput()?.name === CELL ? into.getSourceBlock().type : "";
    if (type === "data_showcell" || type === "data_hidecell") how.show = true;
    else {
      if (type !== "data_setcell") how.read = true;
      if (type === "op_weight") {
        for (let parent = b.getParent(); parent; parent = parent.getParent()) if (parent.type === "ml_train") how.write = true;
      } else if (type && type !== "op_gradient") how.write = true;
    }
  }
  return T.importUse(how, uses.length);
}
/** What is wired to the variable itself: the block that the name is in, or the name where it is in none. */
const userOf = (b: Blockly.BlockSvg): Blockly.BlockSvg => b.getParent() ?? b;
let lit: Blockly.BlockSvg[] = [], pinned = false, last = { variable: "", at: -1 };
function light(blocks: Blockly.BlockSvg[], pin = false): void {
  for (const b of lit) b.getSvgRoot()?.classList.remove("la-used");
  lit = blocks; pinned = pin;
  for (const b of lit) b.getSvgRoot().classList.add("la-used");
}
/** Tapped: all of its uses are lit until something else is pressed, and one of them is in sight; tapped again, the next one. */
function seek(b: Board, variable: string): void {
  const ws = b.workspace, uses = usesOf(ws, variable);
  if (!uses.length) { toast(T.importUnused(ws.getVariableMap().getVariableById(variable)?.getName() ?? "")); return; }
  last = { variable, at: last.variable === variable ? (last.at + 1) % uses.length : 0 };
  light(uses.map(userOf), true);
  bring(ws, userOf(uses[last.at]!));
}
/** Only when it is not in sight, and no further than that takes: the board that was pressed is to stay where it can be pressed again. */
function bring(ws: Blockly.WorkspaceSvg, b: Blockly.BlockSvg): void {
  const v = ws.getMetricsManager().getViewMetrics(true), at = b.getRelativeToSurfaceXY(), { width, height } = b.getHeightWidth(), room = 24;
  const off = (from: number, size: number, start: number, length: number): number => (from < start + room ? start + room - from : Math.min(0, Math.max(start + length - room - from - size, start + room - from)));
  const x = off(at.x, width, v.left, v.width), y = off(at.y, height, v.top, v.height);
  if (x || y) ws.scroll(ws.scrollX + x * ws.scale, ws.scrollY + y * ws.scale);
}
/** Under the mouse, a line of a board of imports lights what is wired to it. */
function letImportsLight(host: HTMLElement, ws: Blockly.WorkspaceSvg): void {
  host.addEventListener("pointerover", (e) => {
    if (pinned || e.pointerType !== "mouse" || ws.isDragging()) return;
    const cell = e.target instanceof Element && !e.target.closest(".blocklyFlyout") ? e.target.closest(`.${IMPORT_BOARD} > [${OF}]:not(.la-absent)`) : null;
    if (cell || lit.length) light(cell ? usesOf(ws, cell.getAttribute(OF)!).map(userOf) : []);
  });
  window.addEventListener("pointerdown", () => { if (lit.length) light([]); }, true);
}

// ---- changing what is on a board ---------------------------------------------------------------------------

const stateOf = (cells: readonly string[], width?: number): { cells?: string[]; width?: number } | null => (cells.length || width ? { ...(cells.length ? { cells: [...cells] } : {}), ...(width ? { width } : {}) } : null);
const written = (cells: readonly string[], width?: number): string => { const s = stateOf(cells, width); return s ? JSON.stringify(s) : ""; };
/** One step of the undo list, or part of the one that is being made. */
export function step(run: () => void, group = Blockly.Events.getGroup()): void {
  const was = Blockly.Events.getGroup();
  Blockly.Events.setGroup(group || true);
  try { run(); } finally { Blockly.Events.setGroup(was); }
}
function change(b: Board, cells: string[]): void {
  const before = written(b.cells ?? [], b.asked), after = written(cells, b.asked);
  if (before === after) return;
  b.cells = cells;
  lay(b);
  Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, after));
}
/** Those that were deleted are among them, in case that is undone. */
const without = (b: Board, variable: string): string[] => (b.cells ?? []).filter((id) => id !== variable);

/** A new variable or constant of this sprite's own, on this board. */
async function add(b: Board): Promise<void> {
  if (b.isInFlyout) return;
  const name = await boards.name(kindOn(b));
  if (name === null || b.isDeadOrDying()) return;
  step(() => change(b, [...(b.cells ?? []), b.workspace.getVariableMap().createVariable(name, forConstants(b) ? CONSTANT : "").getId()]));
}

type Model = Blockly.IVariableModel<Blockly.IVariableState>;
/** Blocks that use shared variables which these scripts do not import: that happens when they come from other scripts or another project. Those variables. */
export function missingImports(ws: Blockly.Workspace): string[] {
  const used = new Set(ws.getBlocksByType(NAME_BLOCK, false).filter((b) => !b.isInsertionMarker()).map(named)), here = importsOn(ws);
  return [...used].filter((id) => boards.shared(id) && !here.has(id));
}
/** Imports them, on the board there is or on a new one above the scripts: part of the step in which those blocks came. */
export function importHere(ws: Blockly.WorkspaceSvg, variables: string[], group: string): void {
  step(() => {
    let board = boardsOf(ws).find((b) => b.type === IMPORT_BOARD);
    if (!board) {
      const { left, top } = ws.getBlocksBoundingBox(), others = notImported(ws).length - variables.length, lines = 1 + variables.length + Math.max(1, others);
      board = Blockly.serialization.blocks.append({ type: IMPORT_BOARD, x: left, y: top - 44 * lines - 24 }, ws, { recordUndo: true }) as Board;
    }
    change(board, [...(board.cells ?? []).filter((id) => !variables.includes(id)), ...variables]);
  }, group);
}
/** These scripts do not import it any more. Not while a block here uses it. */
function dropImport(b: Board, v: Model): void {
  const uses = usesOf(b.workspace, v.getId());
  if (!uses.length) { step(() => change(b, without(b, v.getId()))); return; }
  toast(T.importKept(v.getName(), uses.length));
  light(uses.map(userOf), true);
  bring(b.workspace, userOf(uses[0]!));
}

/** Blockly's own words are about variables; and it deletes the blocks that use one along with it, but a constant that is used stays, and it is shown where. */
async function rename(ws: Blockly.WorkspaceSvg, v: Model): Promise<void> {
  if (v.getType() !== CONSTANT) { Blockly.Variables.renameVariable(ws, v); return; }
  const name = await boards.rename(v.getId());
  if (name !== null && ws.getVariableMap().getVariableById(v.getId()) === v) step(() => ws.getVariableMap().renameVariable(v, name));
}
function remove(ws: Blockly.WorkspaceSvg, v: Model, from?: Blockly.BlockSvg): void {
  if (boards.shared(v.getId())) { // and so no block anywhere uses it when it goes: every one that does is in scripts that import it
    const who = boards.importers(v.getId());
    if (who.length) toast(T.sharedKept(who, v.getName())); else step(() => ws.getVariableMap().deleteVariable(v));
    return;
  }
  if (v.getType() !== CONSTANT) { Blockly.Variables.deleteVariable(ws, v, from); return; }
  const uses = (ws.getBlocksByType(CONSTANT_BLOCK, true) as Blockly.BlockSvg[]).filter((b) => named(b) === v.getId());
  if (!uses.length) { step(() => ws.getVariableMap().deleteVariable(v)); return; }
  toast(T.constantKept(v.getName(), uses.length));
  ws.centerOnBlock(uses[0]!.id);
  Blockly.getFocusManager().focusNode(uses[0]!);
}

/** What this one is to hold from now on. What it is now stays as it is. */
async function pickHolds(ws: Blockly.WorkspaceSvg, v: Model): Promise<void> {
  const now = boards.holds(v.getId()), to = await choose<Holds | "any">(T.holdsTitle(v.getName()), T.holdsBody, (["any", ...HOLDS] as const).map((k) => ({ label: T.holds[k], value: k, ...(k === (now ?? "any") ? { kind: "main" as const } : {}) })));
  if (to === null || ws.getVariableMap().getVariableById(v.getId()) !== v) return;
  boards.setHolds(v.getId(), to === "any" ? undefined : to);
  for (const b of usesOf(ws, v.getId())) b.getField("VAR")!.forceRerender();
  paintBoards(ws);
}
const lifetimeChoice = (v: Model) => ({ label:boards.lifetime(v.getId()), value:"lifetime" as const });
const holdsChoice = (v: Model): { label: string; value: "holds" } => ({ label: T.holdsNow(T.holds[boards.holds(v.getId()) ?? "any"]), value: "holds" });

async function cellMenu(b: Board, variable: string): Promise<void> {
  const ws = b.workspace, v = ws.getVariableMap().getVariableById(variable);
  if (!v || b.isInFlyout) return;
  if (b.type === IMPORT_BOARD) { await sharedMenu(b, v); return; }
  const a = await choose<"holds" | "lifetime" | "rename" | "delete">(v.getName(), forConstants(b) ? T.constantBody : T.boardCellBody, [
    ...(forConstants(b) ? [] : [holdsChoice(v), lifetimeChoice(v)]), { label: T.rename, value: "rename" }, { label: forConstants(b) ? T.deleteConstant : T.deleteVariable, value: "delete", kind: "danger" },
  ]);
  if (b.isDeadOrDying()) return;
  if (a === "lifetime") boards.changeLifetime(v.getId());
  if (a === "holds") void pickHolds(ws, v);
  if (a === "rename") void rename(ws, v);
  if (a === "delete") remove(ws, v);
}

/** Three things that are not the same: whether these scripts import it, what it is called for everybody, and whether there is such a variable at all. */
async function sharedMenu(b: Board, v: Model): Promise<void> {
  const ws = b.workspace, id = v.getId(), here = cellsOn(b).includes(id);
  const a = await choose<"import" | "drop" | "holds" | "lifetime" | "rename" | "delete">(v.getName(), here ? T.importBody(useOf(ws, id)) : T.notImportedBody, [
    here ? { label: T.dropImport, value: "drop" } : { label: T.importIt, value: "import", kind: "main" },
    holdsChoice(v), lifetimeChoice(v), { label: T.rename, value: "rename" }, { label: T.deleteShared, value: "delete", kind: "danger" },
  ]);
  if (b.isDeadOrDying() || ws.getVariableMap().getVariableById(id) !== v) return;
  if (a === "import") step(() => change(b, [...without(b, id), id]));
  if (a === "drop") dropImport(b, v);
  if (a === "lifetime") boards.changeLifetime(v.getId());
  if (a === "holds") void pickHolds(ws, v);
  if (a === "rename") void rename(ws, v);
  if (a === "delete") remove(ws, v);
}

/** The block in the hand that names a variable, and the board under its middle that could keep it: each kind on a board of its own. */
function held(ws: Blockly.WorkspaceSvg, piece: Blockly.BlockSvg | null): { board: Board; variable: string; y: number } | null {
  const kind = piece && (piece.type === NAME_BLOCK || piece.type === CONSTANT_BLOCK) && !piece.getParent() ? boards.all().get(named(piece))?.kind : undefined;
  if (!piece || !kind) return null;
  const at = (b: Blockly.BlockSvg): Blockly.utils.Rect => { const { x, y } = b.getRelativeToSurfaceXY(), z = b.getHeightWidth(); return new Blockly.utils.Rect(y, y + z.height, x, x + z.width); };
  const r = at(piece), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, board = boardsOf(ws).find((b) => kindOn(b) === kind && at(b).contains(x, y));
  return board ? { board, variable: named(piece), y: y - at(board).top } : null;
}
/** A block that names a variable was let go over a board: the variable is on that board now and on no other, in the line it was let go at, and the block has
    done its work. Part of the same step as the drag. */
function dropOn(ws: Blockly.WorkspaceSvg, e: Blockly.Events.Abstract): void {
  if (e.type !== Blockly.Events.BLOCK_DRAG || (e as Blockly.Events.BlockDrag).isStart) return;
  aim(ws, null);
  const piece = ws.getBlockById((e as Blockly.Events.BlockDrag).blockId ?? "") as Blockly.BlockSvg | null, over = held(ws, piece);
  if (!piece || !over) return;
  const { board, variable, y } = over, rest = without(board, variable);
  const lower = cellsOn(board).filter((id) => id !== variable).find((id) => { const f = board.getInput(ROW + id)?.fieldRow[0]?.getSvgRoot(); return f && Blockly.utils.svgMath.getRelativeXY(f).y + LINE / 2 > y; });
  step(() => {
    for (const other of boardsOf(ws)) if (other !== board && other.cells?.includes(variable)) change(other, without(other, variable));
    const place = lower === undefined ? rest.length : rest.indexOf(lower);
    change(board, [...rest.slice(0, place), variable, ...rest.slice(place)]);
    piece.dispose(false);
  }, e.group);
}
/** How high the name of a variable is. */
const LINE = 32;
/** The board that would take what is in the hand is lit. */
function aim(ws: Blockly.WorkspaceSvg, board: Board | null): void { for (const b of boardsOf(ws)) b.getSvgRoot().classList.toggle("la-taking", b === board); }

/** A board with variables on it stays: they would be on none. Whichever way it was deleted, it comes back. */
function keepIfUsed(ws: Blockly.WorkspaceSvg, e: Blockly.Events.Abstract): void {
  if (e.type !== Blockly.Events.BLOCK_DELETE || !e.recordUndo) return;
  const all = boards.all(), was = (e as Blockly.Events.BlockDelete).oldJson as BlockState | undefined;
  if (!was || !cellsOf(was).some((id) => all.has(id))) return;
  setTimeout(() => { ws.undo(false); toast({ own: T.boardKept, constant: T.constantBoardKept, shared: T.importBoardKept }[KINDS[was.type]!]); }); // the rest of the deletion is still on its way to the undo list
}

function setWidth(b: Board, width: number | undefined): void {
  if (b.asked === width) return;
  b.asked = width;
  b.getField(TITLE)?.forceRerender();
  if (b.rendered) void b.queueRender();
}
/** The right edge of a board is taken hold of: a finger may be this far (px) inside of it, a mouse nearer. */
const EDGE = { touch: 16, mouse: 9 };
function letBoardsWiden(host: HTMLElement, ws: Blockly.WorkspaceSvg): void {
  const at = (e: PointerEvent): Board | null => {
    const root = e.target instanceof Element && e.target.closest(".blocklyFlyout") === null ? e.target.closest(Object.keys(KINDS).map((t) => `.${t}`).join()) : null, b = root ? (ws.getBlockById(root.getAttribute("data-id") ?? "") as Board | null) : null;
    if (!b || !(e.target as Element).classList.contains("blocklyPath")) return null; // not on what stands on it
    const { right } = b.pathObject.svgPath.getBoundingClientRect(), reach = e.pointerType === "mouse" ? EDGE.mouse : EDGE.touch;
    return e.clientX > right - reach ? b : null;
  };
  host.addEventListener("pointermove", (e) => { if (!e.buttons) host.classList.toggle("widening", !ws.isDragging() && at(e) !== null); });
  host.addEventListener("pointerdown", (e) => {
    const b = e.button || ws.isDragging() ? null : at(e);
    if (!b) return;
    e.preventDefault(); e.stopPropagation(); // Blockly would drag the board
    Blockly.hideChaff();
    const was = b.asked, from = b.getHeightWidth().width, over = new AbortController(), on = { capture: true, signal: over.signal };
    host.classList.add("widening");
    window.addEventListener("pointermove", (m) => { if (m.pointerId === e.pointerId) { m.stopPropagation(); setWidth(b, Math.max(1, Math.round(from + (m.clientX - e.clientX) / ws.scale))); } }, on);
    const end = (m: PointerEvent): void => {
      if (m.pointerId !== e.pointerId) return;
      over.abort(); host.classList.remove("widening");
      if (b.isDeadOrDying() || b.asked === was) return;
      Blockly.renderManagement.triggerQueuedRenders(ws);
      setWidth(b, Math.round(b.getHeightWidth().width)); // as far as it went
      step(() => Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, written(b.cells ?? [], was), written(b.cells ?? [], b.asked))));
    };
    window.addEventListener("pointerup", end, on);
    window.addEventListener("pointercancel", end, on);
  }, true);
}

/** Once per workspace. */
export function setUpBoards(host: HTMLElement, ws: Blockly.WorkspaceSvg): void {
  letBoardsWiden(host, ws); letImportsLight(host, ws); ws.addChangeListener((e) => { dropOn(ws, e); keepIfUsed(ws, e); });
  document.addEventListener("pointermove", () => { if (ws.isDragging()) aim(ws, held(ws, ws.getTopBlocks(false).find((b) => b.isDragging()) ?? null)?.board ?? null); });
}

/** Only a block that names a variable fits into this socket, and that block fits wherever a value goes. One that names a constant goes into no socket like that. */
export class ScriptsChecker extends LinesChecker {
  override doTypeChecks(a: Blockly.Connection, b: Blockly.Connection): boolean {
    // Type edits and undo may leave a wire in need of repair. Preserve it on load.
    // The drag check below uses the declaration, including for boolean sockets.
    const dest = a.isSuperior() ? a : b, type = dest.getSourceBlock().type;
    if ((isCall(type) || type === TELL || type === RETURN) && dest.getParentInput()?.name.startsWith(ARG)) return true;
    const socket = [a, b].find((c) => c.getCheck()?.includes(NAMES));
    if (!socket) return super.doTypeChecks(a, b) && !(a.getSourceBlock().type === TABLE && b.getSourceBlock().type === TABLE); // a table does not go into a place of another one: it is spread over them
    const other = socket === a ? b : a, block = other.getSourceBlock();
    return other === block.outputConnection && isCellBlock(block.type);
  }
  /** What is in the hand goes nowhere where it would mean nothing. Only the hand is kept from it: what is read from a file or undone is as it was. */
  override doDragChecks(a: Blockly.RenderedConnection, b: Blockly.RenderedConnection, distance: number): boolean { return super.doDragChecks(a, b, distance) && mayGo(a.getSourceBlock(), b.getSourceBlock()) && fitsPort(a, b); }
}

/** Copies of blocks, about to be put somewhere. A copy of a board is empty: its variables, or its imports, are on the board it was copied from. */
export function emptyBoards(blocks: BlockState[]): void { for (const b of blocks) if (isBoard(b.type)) { const { width } = (b.extraState ?? {}) as { width?: number }; if (width) b.extraState = { width }; else delete b.extraState; } }

export function registerBoardBlocks(): void {
  Blockly.fieldRegistry.register("la_name", NameOnly as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.Extensions.registerMutator("la_board", {
    saveExtraState(this: Board, full?: boolean) { return stateOf(full ? this.cells ?? [] : cellsOn(this), this.asked); }, // full: for the undo list
    loadExtraState(this: Board, s: { cells?: string[]; width?: number }) { this.cells = [...(s.cells ?? [])]; lay(this); setWidth(this, s.width); },
  }, function (this: Board) { this.cells = []; build(this); this.setDragStrategy(new BoardDrag(this)); });

  const menu = Blockly.ContextMenuRegistry.registry, model = (b: Blockly.Block | undefined) => (b?.type === NAME_BLOCK || b?.type === CONSTANT_BLOCK ? scriptsOf(b).getVariableMap().getVariableById(named(b)) : null);
  if (!menu.getItem("la_rename_board")) menu.register({
    id: "la_rename_board", weight: 0, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.boardRename,
    preconditionFn: (scope) => (scope.block && isBoard(scope.block.type) && !scope.block.isInFlyout ? "enabled" : "hidden"),
    callback: (scope) => {
      const b = scope.block!;
      void ask(T.boardRenameTitle(untitled(b)), String(b.getFieldValue(TITLE) ?? "")).then((text) => { if (text !== null && !b.isDeadOrDying()) b.setFieldValue(text.trim(), TITLE); });
    },
  });
  if (!menu.getItem("la_rename_variable")) menu.register({
    id: "la_rename_variable", weight: 0, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: (scope) => (scope.block?.type === CONSTANT_BLOCK ? T.renameConstant : T.renameVariable),
    preconditionFn: (scope) => (model(scope.block) ? "enabled" : "hidden"),
    callback: (scope) => { const v = model(scope.block); if (v) void rename(scriptsOf(scope.block!), v); },
  });
  if (!menu.getItem("la_delete_variable")) menu.register({
    id: "la_delete_variable", weight: 0, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.deleteVariable,
    preconditionFn: (scope) => (scope.block?.type === NAME_BLOCK && model(scope.block) ? "enabled" : "hidden"), // a constant that has a block is used: it is deleted on its board
    callback: (scope) => { const v = model(scope.block); if (v) remove(scriptsOf(scope.block!), v, scope.block); },
  });
}
