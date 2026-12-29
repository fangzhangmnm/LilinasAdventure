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
// created 2026-12-29 by Claude Code
import * as Blockly from "blockly/core";
import { SHOULDER, compact, outlineOf } from "./block-look.ts";
import { ask, choose, toast } from "./dialogs.ts";
import { pieceOver, pressedOn } from "./drag-piece.ts";
import { quietly } from "./procedure-blocks.ts";
import { BOARD, type BlockState, CONSTANT_BLOCK, CONSTANT_BOARD, NAME_BLOCK, cellsOf, isBoard, isCellBlock } from "./project.ts";
import { T } from "./strings.ts";

/** What Blockly calls the type of a constant. A variable has none. */
export const CONSTANT = "constant";
/** Filled in by the app. */
export const boards = {
  /** The variables and constants that belong to whoever's scripts are open and to nobody else, by id: the name, and what the one that is looked at has for it right now, in words. */
  own: (): ReadonlyMap<string, { name: string; value: string; constant: boolean }> => new Map(),
  /** Whose they are, and which one of them is looked at. */
  whose: (): string => "",
  /** A value was tapped: ask for another. */
  edit: (_variable: string): void => {},
  /** The plus was tapped. Resolves to a name that is free, or null. The variable made next is that sprite's own. */
  name: async (_constant: boolean): Promise<string | null> => null,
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
const HEAD = "HEAD", ROW = "ROW_", ADD = "ADD", TITLE = "TITLE", WHOSE = "WHOSE";
/** Check of the socket that only a block that names a variable fits into: the one on a block that does something to it. */
export const NAMES = "la_cell";
const { createSvgElement, getTextWidth } = Blockly.utils.dom, { Svg, Size } = Blockly.utils;

export const boardsOf = (ws: Blockly.Workspace): Board[] => ([BOARD, CONSTANT_BOARD].flatMap((t) => ws.getBlocksByType(t, false)) as Board[]).filter((b) => !b.isInsertionMarker());
const forConstants = (b: Blockly.Block): boolean => b.type === CONSTANT_BOARD;
/** The variables on a board, or the constants, in order. */
export const cellsOn = (b: Board): string[] => { const own = boards.own(); return (b.cells ?? []).filter((id) => own.get(id)?.constant === forConstants(b)); };
/** What names this one, which is on a board of that type. */
export const nameBlock = (variable: string, board: string): BlockState => ({ type: board === CONSTANT_BOARD ? CONSTANT_BLOCK : NAME_BLOCK, fields: { VAR: { id: variable } } });
const named = (b: Blockly.Block): string => String(b.getFieldValue("VAR"));
/** The scripts a block of the palette is for. */
const scriptsOf = (b: Blockly.Block): Blockly.WorkspaceSvg => (b.workspace as Blockly.WorkspaceSvg).targetWorkspace ?? (b.workspace as Blockly.WorkspaceSvg);

// ---- what stands on a board -------------------------------------------------------------------------------

abstract class Plate extends Blockly.Field<string> {
  override EDITABLE = false;
  override SERIALIZABLE = false;
  constructor(text: string) { super(Blockly.Field.SKIP_SETUP); this.setValue(text); }
  protected words(): number { return this.textElement_ ? getTextWidth(this.textElement_) : 0; }
  protected board(): Board { return this.getSourceBlock() as Board; }
  /** In the palette a board is only there to be taken. */
  override isClickableInFlyout(): boolean { return false; }
}

/** The name of a variable. It looks like the block that comes off it when it is dragged; tapped, it asks what to do with the variable. */
class NameTile extends Plate {
  private outline: SVGPathElement | null = null;
  readonly variable: string;
  constructor(variable: string, name: string) { super(name); this.variable = variable; }
  protected override initView(): void {
    this.outline = createSvgElement(Svg.PATH, {}, this.fieldGroup_);
    this.createTextElement_();
    this.textContent_!.nodeValue = this.getValue(); // now: the others on the board ask how wide this one is
    this.fieldGroup_!.classList.add("la-cell");
  }
  /** All on a board are as wide as the widest, so that what they are stands in a column. */
  protected override updateSize_(): void {
    const h = this.getConstants()!.FIELD_BORDER_RECT_HEIGHT, text = this.words();
    const widest = Math.max(text, ...[...this.board().getFields()].map((f) => (f instanceof NameTile ? f.words() : 0)));
    const w = compact() ? Math.max(32, widest + 20) : Math.max(40, widest + 28);
    this.size_ = new Size(w, h);
    this.positionTextElement_((w - text) / 2, text);
    this.outline?.setAttribute("d", outlineOf([], this, w, h));
  }
  protected override showEditor_(): void { void cellMenu(this.board(), this.variable); }
}

/** What a variable is right now. Tapped, it asks for something else. */
class ValueBox extends Plate {
  private box: SVGRectElement | null = null;
  readonly variable: string;
  constructor(variable: string, text: string) { super(text); this.variable = variable; }
  protected override initView(): void {
    this.box = createSvgElement(Svg.RECT, {}, this.fieldGroup_);
    this.createTextElement_();
    this.fieldGroup_!.classList.add("la-value");
  }
  protected override updateSize_(): void {
    const h = this.getConstants()!.FIELD_BORDER_RECT_HEIGHT, text = this.words(), w = Math.max(44, text + 18), r = compact() ? 6 : h / 2;
    this.size_ = new Size(w, h);
    this.positionTextElement_((w - text) / 2, text);
    for (const [k, v] of Object.entries({ width: w, height: h, rx: r, ry: r })) this.box?.setAttribute(k, String(v));
  }
  show(text: string): void { if (text !== this.getValue()) this.setValue(text); }
  protected override showEditor_(): void { boards.edit(this.variable); }
}

/** Words on a block that are a button. */
class Press extends Plate {
  private box: SVGRectElement | null = null;
  private readonly run: (b: Board) => void;
  constructor(text: string, run: (b: Board) => void) { super(text); this.run = run; }
  protected override initView(): void {
    this.box = createSvgElement(Svg.RECT, {}, this.fieldGroup_);
    this.createTextElement_();
    this.fieldGroup_!.classList.add("la-press");
  }
  protected override updateSize_(): void {
    const h = this.getConstants()!.FIELD_BORDER_RECT_HEIGHT, text = this.words(), w = Math.max(h, text + 14);
    this.size_ = new Size(w, h);
    this.positionTextElement_((w - text) / 2, text);
    for (const [k, v] of Object.entries({ width: w, height: h, rx: 6, ry: 6 })) this.box?.setAttribute(k, String(v));
  }
  protected override showEditor_(): void { this.run(this.board()); }
}

const untitled = (b: Blockly.Block): string => (forConstants(b) ? T.constantBoardUntitled : T.boardUntitled);
/** What a board is called, written on its head like the words on a hat. While it is called nothing, it says what it is. Changed in the menu of the block. */
class TitleField extends Blockly.FieldLabelSerializable {
  protected override getDisplayText_(): string {
    const text = this.getValue() ? super.getDisplayText_() : untitled(this.getSourceBlock()!), b = this.getSourceBlock() as Board | null, room = b?.asked && this.textElement_ ? roomForTitle(b) : Infinity;
    if (this.wide(text) <= room) return text;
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
  const lines = b.inputList.filter((i) => i.name.startsWith(ROW)).map((i) => i.fieldRow.reduce((w, f) => w + f.getSize().width + 8, 8));
  const whose = b.getFieldValue(WHOSE) ? b.getField(WHOSE)!.getSize().width + 8 : 0;
  return Math.max(b.asked!, ...lines) - 2 * (8 + SHOULDER.in) - whose - 4;
}

/** The variable a block names. Not a menu: nothing happens when it is tapped, and it has no arrow. */
class NameOnly extends Blockly.FieldVariable {
  protected override createSVGArrow_(): void {}
  protected override createTextArrow_(): void {}
  override isClickable(): boolean { return false; }
}

class BoardDrag extends Blockly.dragging.BlockDragStrategy {
  protected override getTargetBlock(): Blockly.BlockSvg {
    if (!this.block.isInFlyout) for (const f of this.block.getFields()) {
      const tile = f instanceof NameTile ? f.getSvgRoot() : null;
      if (!pressedOn(tile)) continue;
      const piece = pieceOver(tile, this.block.workspace, nameBlock((f as NameTile).variable, this.block.type));
      piece.render();
      return piece;
    }
    return super.getTargetBlock();
  }
}

// ---- drawing ----------------------------------------------------------------------------------------------

function build(b: Board): void {
  b.appendEndRowInput(HEAD).appendField(new TitleField("", "la-alias"), TITLE).appendField(new Blockly.FieldLabel(""), WHOSE);
  b.appendDummyInput(ADD).appendField(new Press("＋", (q) => void add(q)));
}

/** A line for each variable that is this sprite's own. Only when the names or their order have changed. */
function lay(b: Board): void {
  const own = boards.own(), rows = cellsOn(b), now = JSON.stringify(rows.map((id) => [id, own.get(id)!.name]));
  if (now === b.laid) return;
  b.laid = now;
  quietly(() => {
    for (const i of [...b.inputList]) if (i.name.startsWith(ROW)) b.removeInput(i.name, true);
    for (const id of rows) {
      const v = own.get(id)!;
      b.appendEndRowInput(ROW + id).appendField(new NameTile(id, v.name)).appendField(new ValueBox(id, v.value));
      b.moveInputBefore(ROW + id, ADD);
    }
  });
}

/** After blocks or variables came, went or changed, and every frame in which something may have: whose they are, and what each is. Not while a block is in the hand. The one in the palette is only there to be taken. */
export function paintBoards(ws: Blockly.WorkspaceSvg): void {
  if (ws.isDragging()) return;
  const own = boards.own(), whose = boards.whose();
  for (const b of boardsOf(ws)) {
    lay(b);
    quietly(() => {
      const of = forConstants(b) ? "" : whose;
      if (b.getFieldValue(WHOSE) !== of) b.setFieldValue(of, WHOSE);
      for (const f of b.getFields()) if (f instanceof ValueBox) f.show(own.get(f.variable)?.value ?? "");
    });
  }
}


// ---- changing what is on a board ---------------------------------------------------------------------------

const stateOf = (cells: readonly string[], width?: number): { cells?: string[]; width?: number } | null => (cells.length || width ? { ...(cells.length ? { cells: [...cells] } : {}), ...(width ? { width } : {}) } : null);
const written = (cells: readonly string[], width?: number): string => { const s = stateOf(cells, width); return s ? JSON.stringify(s) : ""; };
/** One step of the undo list, or part of the one that is being made. */
function step(run: () => void, group = Blockly.Events.getGroup()): void {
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
  const name = await boards.name(forConstants(b));
  if (name === null || b.isDeadOrDying()) return;
  step(() => change(b, [...(b.cells ?? []), b.workspace.getVariableMap().createVariable(name, forConstants(b) ? CONSTANT : "").getId()]));
}

type Model = Blockly.IVariableModel<Blockly.IVariableState>;
/** Blockly's own words are about variables; and it deletes the blocks that use one along with it, but a constant that is used stays, and it is shown where. */
async function rename(ws: Blockly.WorkspaceSvg, v: Model): Promise<void> {
  if (v.getType() !== CONSTANT) { Blockly.Variables.renameVariable(ws, v); return; }
  const name = await boards.rename(v.getId());
  if (name !== null && ws.getVariableMap().getVariableById(v.getId()) === v) step(() => ws.getVariableMap().renameVariable(v, name));
}
function remove(ws: Blockly.WorkspaceSvg, v: Model, from?: Blockly.BlockSvg): void {
  if (v.getType() !== CONSTANT) { Blockly.Variables.deleteVariable(ws, v, from); return; }
  const uses = (ws.getBlocksByType(CONSTANT_BLOCK, true) as Blockly.BlockSvg[]).filter((b) => named(b) === v.getId());
  if (!uses.length) { step(() => ws.getVariableMap().deleteVariable(v)); return; }
  toast(T.constantKept(v.getName(), uses.length));
  ws.centerOnBlock(uses[0]!.id);
  Blockly.getFocusManager().focusNode(uses[0]!);
}

async function cellMenu(b: Board, variable: string): Promise<void> {
  const ws = b.workspace, v = ws.getVariableMap().getVariableById(variable);
  if (!v || b.isInFlyout) return;
  const a = await choose<"rename" | "delete">(v.getName(), forConstants(b) ? T.constantBody : T.boardCellBody, [
    { label: T.rename, value: "rename" }, { label: forConstants(b) ? T.deleteConstant : T.deleteVariable, value: "delete", kind: "danger" },
  ]);
  if (b.isDeadOrDying()) return;
  if (a === "rename") void rename(ws, v);
  if (a === "delete") remove(ws, v);
}

/** The block in the hand that names a variable, and the board under its middle that could keep it: a constant on a board of constants, a variable on one of variables. */
function held(ws: Blockly.WorkspaceSvg, piece: Blockly.BlockSvg | null): { board: Board; variable: string; y: number } | null {
  if (!piece || (piece.type !== NAME_BLOCK && piece.type !== CONSTANT_BLOCK) || piece.getParent() || !boards.own().has(named(piece))) return null;
  const at = (b: Blockly.BlockSvg): Blockly.utils.Rect => { const { x, y } = b.getRelativeToSurfaceXY(), z = b.getHeightWidth(); return new Blockly.utils.Rect(y, y + z.height, x, x + z.width); };
  const r = at(piece), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, board = boardsOf(ws).find((b) => forConstants(b) === (piece.type === CONSTANT_BLOCK) && at(b).contains(x, y));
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
  const own = boards.own(), was = (e as Blockly.Events.BlockDelete).oldJson as BlockState | undefined;
  if (!was || !cellsOf(was).some((id) => own.has(id))) return;
  setTimeout(() => { ws.undo(false); toast(was.type === CONSTANT_BOARD ? T.constantBoardKept : T.boardKept); }); // the rest of the deletion is still on its way to the undo list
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
    const root = e.target instanceof Element && e.target.closest(".blocklyFlyout") === null ? e.target.closest(`.${BOARD}, .${CONSTANT_BOARD}`) : null, b = root ? (ws.getBlockById(root.getAttribute("data-id") ?? "") as Board | null) : null;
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
  letBoardsWiden(host, ws); ws.addChangeListener((e) => { dropOn(ws, e); keepIfUsed(ws, e); });
  document.addEventListener("pointermove", () => { if (ws.isDragging()) aim(ws, held(ws, ws.getTopBlocks(false).find((b) => b.isDragging()) ?? null)?.board ?? null); });
}

/** Copies of blocks, about to be put somewhere. A copy of a board is empty: its variables are on the board it was copied from. */
export function emptyBoards(blocks: BlockState[]): void { for (const b of blocks) if (isBoard(b.type)) { const { width } = (b.extraState ?? {}) as { width?: number }; if (width) b.extraState = { width }; else delete b.extraState; } }

export function registerBoardBlocks(): void {
  Blockly.fieldRegistry.register("la_name", NameOnly as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.Extensions.registerMutator("la_board", {
    saveExtraState(this: Board, full?: boolean) { return stateOf(full ? this.cells ?? [] : cellsOn(this), this.asked); }, // full: for the undo list
    loadExtraState(this: Board, s: { cells?: string[]; width?: number }) { this.cells = [...(s.cells ?? [])]; lay(this); setWidth(this, s.width); },
  }, function (this: Board) { this.cells = []; build(this); this.setDragStrategy(new BoardDrag(this)); });

  // only a block that names a variable fits into this socket, and that block fits wherever a value goes. One that names a constant goes into no socket like that
  const checker = Blockly.ConnectionChecker.prototype as unknown as { doTypeChecks(this: unknown, a: Blockly.Connection, b: Blockly.Connection): boolean };
  const types = checker.doTypeChecks;
  checker.doTypeChecks = function (a, b) {
    const socket = [a, b].find((c) => c.getCheck()?.includes(NAMES));
    if (!socket) return types.call(this, a, b);
    const other = socket === a ? b : a, block = other.getSourceBlock();
    return other === block.outputConnection && isCellBlock(block.type);
  };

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
