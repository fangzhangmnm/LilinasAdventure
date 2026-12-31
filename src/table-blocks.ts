// Numbers in places: a table, which is a matrix, or a vector when it has one axis. A place holds what any socket holds, a number that was typed or an expression, as a block of its own: so it is taken,
// chosen, thrown away and copied like every other block. A place with nothing in it counts as 0 and can be typed into.
// Tab goes to the next place. A table that is put down on another one, or rows of numbers that are pasted, are spread over the places from there on: what was typed there is replaced, an expression
// is put down next to the table, and it is one step of the undo list. The size stands above it and can be typed anew. Folded, it says how large it is and how much is in it: that is only looked at
// another way, and is not saved. How it is drawn: table-look.ts. Copies that are drawn off it: table-copy.ts. Saved in extraState: see project.ts.
// created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { LinesDrag, dropped } from "./block-lines.ts";
import { step } from "./board-blocks.ts";
import { Control } from "./controls.ts";
import { ask, toast } from "./dialogs.ts";
import { onPaper } from "./formula-look.ts";
import { quietly } from "./procedure-blocks.ts";
import { type BlockState, LONGEST_AXIS, TABLE, elementName, placesIn } from "./project.ts";
import { T } from "./strings.ts";
import { HEAD, type Table, placesOf } from "./table-look.ts";
import { readRows, sizeText, typedNumber } from "./values.ts";

type Block = Blockly.BlockSvg;
type Point = { x: number; y: number };
type State = Blockly.serialization.blocks.State;

export const isTable = (b: Blockly.Block | null | undefined): b is Table => b?.type === TABLE;
/** The table and the place that this block is in, itself and not something around it. */
export function placeOf(b: Blockly.Block | null): { table: Table; at: number[] } | null {
  const table = b?.outputConnection?.targetBlock();
  if (!b || !isTable(table)) return null;
  const name = table.getInputWithBlock(b)?.name, at = placesIn(table.shape).find((q) => elementName(q) === name);
  return at ? { table, at } : null;
}
const childAt = (b: Table, at: readonly number[]): Block | null => b.getInputTargetBlock(elementName(at)) as Block | null;
const numberState = (NUM: number | string): BlockState => ({ type: "la_number", fields: { NUM } });
/** `cells`: by the name of the place, what is typed there. */
export const tableState = (shape: readonly number[], cells: ReadonlyMap<string, number | string>): BlockState =>
  ({ type: TABLE, extraState: { shape: [...shape] }, inputs: Object.fromEntries([...cells].map(([name, v]) => [name, { block: numberState(v) }])) });

// ---- typing --------------------------------------------------

/** The next place, or the one before; none at the end. An expression is stepped over: there is nothing to type. */
export function typeNext(table: Table, at: readonly number[], back: boolean): void {
  const all = placesIn(table.shape), from = all.findIndex((q) => elementName(q) === elementName(at)), by = back ? -1 : 1;
  for (let i = from + by; i >= 0 && i < all.length; i += by) {
    const child = childAt(table, all[i]!), field = child ? (child.type === "la_number" ? child.getField("NUM") : null) : table.getInput(elementName(all[i]!))!.fieldRow[0];
    if (field) { field.showEditor(); return; }
  }
}
/** An empty place. What is typed becomes a number of its own, and this is empty again. */
class Blank extends Blockly.FieldTextInput {
  override SERIALIZABLE = false;
  constructor() { super(""); }
  override isSerializable(): boolean { return false; }
  override isClickableInFlyout(): boolean { return false; }
  private get table(): Table { return this.getSourceBlock() as Table; }
  private get at(): number[] { const name = this.getParentInput().name; return placesIn(this.table.shape).find((q) => elementName(q) === name)!; }
  /** Nobody is to hear of what is in here: only of the number that it becomes. */
  override setValue(v: unknown): void { super.setValue(v, false); }
  override initView(): void { super.initView(); this.fieldGroup_!.classList.add("la-blank"); }
  protected override getDisplayText_(): string { return this.getValue() || (onPaper(this.table) ? "0" : " "); }
  /** On the ground there is nothing to read, in a formula a 0, and it moves from one to the other. */
  override getSize(): Blockly.utils.Size { this.isDirty_ = true; return super.getSize(); }
  protected override updateSize_(): void {
    super.updateSize_();
    if (!this.getValue()) this.size_ = new Blockly.utils.Size(40, this.size_.height);
    this.positionBorderRect_();
  }
  protected override showEditor_(e?: Event): void {
    if (!coarse()) { super.showEditor_(e); return; }
    void ask(T.tablePlace(this.at.join(", ")), "", { number: true, complex: true }).then((text) => { if (text !== null && !this.getSourceBlock()?.isDeadOrDying()) this.put(text); });
  }
  protected override widgetCreate_(): HTMLInputElement | HTMLTextAreaElement {
    const input = super.widgetCreate_();
    input.addEventListener("paste", (e) => {
      const text = (e as ClipboardEvent).clipboardData?.getData("text/plain") ?? "";
      if (!/[\t\n,;[]/.test(text.trim())) return;
      e.preventDefault();
      const { table, at } = this;
      Blockly.WidgetDiv.hide();
      pasteText(table, at, text);
    });
    return input;
  }
  protected override onHtmlInputKeyDown_(e: KeyboardEvent): void {
    if (e.key !== "Tab") { super.onHtmlInputKeyDown_(e); return; }
    e.preventDefault(); e.stopPropagation();
    const { table, at } = this;
    Blockly.WidgetDiv.hide();
    typeNext(table, at, e.shiftKey);
  }
  override onFinishEditing_(text: string): void { this.setValue(""); this.put(text); }
  private put(text: string): void {
    if (!text.trim()) return;
    const n = typedNumber(text);
    if (n === null) { toast(T.tableNotNumber(text.trim())); return; }
    const { table } = this, name = this.getParentInput().name;
    step(() => { // made first and then put in: two events, and so it is put in again when it is done again
      const made = Blockly.serialization.blocks.append({ ...numberState(n), x: 0, y: 0 } as State, table.workspace, { recordUndo: true });
      table.getInput(name)!.connection!.connect(made.outputConnection!);
    });
  }
}
/** There is no keyboard to type on, so a sheet with keys comes up: the same that Blockly goes by. */
const coarse = (): boolean => { const u = Blockly.utils.userAgent; return u.MOBILE || u.ANDROID || u.IPAD; };

// ---- the size --------------------------------------------------

const SIZE = /^\s*(\d+)\s*(?:[×xX*,，\s]\s*(\d+)\s*)?$/;
async function askSize(b: Table): Promise<void> {
  const text = await ask(T.tableSizeTitle, sizeText(b.shape));
  if (text === null || b.isDeadOrDying()) return;
  const m = SIZE.exec(text), shape = m ? [m[1], m[2]].flatMap((q) => (q === undefined ? [] : [Number(q)])) : [];
  if (!shape.length || shape.some((n) => n < 1 || n > LONGEST_AXIS)) { toast(T.tableSizeOdd(LONGEST_AXIS)); return; }
  setShape(b, shape);
}
/** What has no place any more is put down next to it. Between one axis and two, what was one below the other is the first column. */
export function setShape(b: Table, shape: readonly number[]): void {
  if (b.isInFlyout || String(shape) === String(b.shape)) return;
  unfold(b);
  step(() => {
    const kept: { at: number[]; child: Block }[] = [], before = written(b);
    for (const at of placesIn(b.shape)) {
      const child = childAt(b, at);
      if (!child) continue;
      const [i, j = 0] = at;
      if (i! >= shape[0]! || j >= (shape[1] ?? 1)) { putAside(b, child, kept.length); continue; }
      if (shape.length !== b.shape.length) { child.unplug(); kept.push({ at: shape.length === 2 ? [i!, j] : [i!], child }); }
    }
    b.shape = [...shape];
    quietly(() => draw(b));
    Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, written(b)));
    for (const { at, child } of kept) b.getInput(elementName(at))!.connection!.connect(child.outputConnection!);
  });
}
const written = (b: Table): string => JSON.stringify({ shape: b.shape });

function draw(b: Table): void {
  if (!b.getInput(HEAD)) {
    b.appendDummyInput(HEAD).appendField(new Size()).appendField(new Fold());
  }
  const names = placesIn(b.shape).map(elementName), want = new Set([HEAD, ...names]);
  for (const i of [...b.inputList]) if (!want.has(i.name)) b.removeInput(i.name);
  for (const name of names) {
    if (!b.getInput(name)) b.appendValueInput(name).appendField(new Blank() as Blockly.Field);
    b.moveInputBefore(name, null);
  }
  (b.getInput(HEAD)!.fieldRow[0] as Size).tell();
}

// ---- folded --------------------------------------------------

const folded = new WeakSet<Blockly.Block>();
export const isFolded = (b: Table): boolean => folded.has(b);
export function fold(b: Table, yes: boolean): void {
  if (yes === isFolded(b) || b.isInFlyout) return;
  if (yes) folded.add(b); else folded.delete(b);
  for (const i of b.inputList) if (i.name !== HEAD) for (const inside of i.setVisible(!yes)) (inside as Block).queueRender();
  (b.getInput(HEAD)!.fieldRow[0] as Size).tell();
  void b.queueRender();
}
const unfold = (b: Table): void => fold(b, false);
/** So that this one can be seen: whatever it is in is unfolded. */
export function unfoldAround(b: Blockly.Block): void { for (let p = b.getParent(); p; p = p.getParent()) if (isTable(p)) unfold(p); }

const nameOf = (b: Table): string => (b.shape.length === 1 ? T.vectorSize(b.shape[0]!) : sizeText(b.shape));
/** Its size, and where it is tapped to change it; folded, also how much is in it, and a tap unfolds it. */
class Size extends Control {
  constructor() { super("press", "", (b) => { if (isFolded(b as Table)) unfold(b as Table); else if (!onPaper(b)) void askSize(b as Table); }); }
  tell(): void {
    const b = this.getSourceBlock() as Table;
    this.show(isFolded(b) ? T.tableFolded(nameOf(b), placesIn(b.shape).filter((at) => childAt(b, at)).length) : nameOf(b));
  }
}
class Fold extends Control {
  constructor() { super("press", T.tableFold, (b) => fold(b as Table, true)); }
  protected override initView(): void { super.initView(); this.fieldGroup_!.classList.add("la-fold"); }
}

// ---- spreading one over another --------------------------------------------------

/** So many are put down already: each a little lower. */
function putAside(b: Block, child: Block, row: number): void {
  child.unplug();
  const root = b.getRootBlock() as Block, at = root.getRelativeToSurfaceXY(), from = child.getRelativeToSurfaceXY();
  child.moveBy(at.x + 24 - from.x, at.y + root.getHeightWidth().height + 16 + 56 * row - from.y);
}
const pair = (at: readonly number[]): [number, number] => [at[0]!, at[1] ?? 0];
const extent = (shape: readonly number[]): [number, number] => [shape[0]!, shape[1] ?? 1];
/** Where its first place goes so that all of it fits; null: it is larger. */
function landing(on: Table, at: readonly number[], shape: readonly number[]): [number, number] | null {
  const [m, n] = extent(on.shape), [p, q] = extent(shape), [i, j] = pair(at);
  return p > m || q > n ? null : [Math.min(i, m - p), Math.min(j, n - q)];
}
/** Everything that is in `from` goes to the places from there on, the empty ones too; and it is gone. True: it was done. */
export function spread(on: Table, at: readonly number[], from: Table): boolean {
  const first = landing(on, at, from.shape);
  if (!first || on === from) return false;
  let aside = 0;
  for (const q of placesIn(from.shape)) {
    const [i, j] = pair(q), to = on.shape.length === 2 ? [first[0] + i, first[1] + j] : [first[0] + i], was = childAt(on, to), child = childAt(from, q);
    if (was?.type === "la_number") was.dispose(false); else if (was) putAside(on, was, aside++);
    if (!child) continue;
    child.unplug();
    on.getInput(elementName(to))!.connection!.connect(child.outputConnection!);
  }
  from.dispose(false);
  return true;
}
/** The same with a copy that is no block yet. */
export function spreadState(on: Table, at: readonly number[], state: BlockState): boolean {
  let done = false;
  step(() => {
    const made = Blockly.serialization.blocks.append({ ...state, x: 0, y: 0 } as State, on.workspace, { recordUndo: true }) as Table;
    done = spread(on, at, made);
    if (!done) { toast(T.tableTooLarge(sizeText(made.shape), sizeText(on.shape))); made.dispose(false); }
  });
  return done;
}
export function pasteText(on: Table, at: readonly number[], text: string): void {
  const read = readRows(text);
  if ("odd" in read) { toast(T.tableNotNumber(read.odd)); return; }
  const { rows } = read, wide = Math.max(0, ...rows.map((r) => r.length));
  if (!wide) return;
  if (rows.length > LONGEST_AXIS || wide > LONGEST_AXIS) { toast(T.tableTooLarge(sizeText([rows.length, wide]), sizeText(on.shape))); return; }
  spreadState(on, at, tableState([rows.length, wide], new Map(rows.flatMap((r, i) => r.flatMap((v, j): [string, number | string][] => (v === "" ? [] : [[elementName([i, j]), v]]))))));
}

// ---- the hand --------------------------------------------------

/** What drags a table: over another one it aims at the places it would cover. */
class TableDrag extends LinesDrag {
  private aim: { table: Table; at: [number, number] } | null = null;
  private forget(): void { this.aim?.table.getSvgRoot()?.querySelector(":scope > .la-aim")?.remove(); this.aim = null; this.block.getSvgRoot()?.classList.remove("la-over-table"); }
  /** Its first place, over which of another one. */
  private over(): { table: Table; at: [number, number] } | null {
    const held = this.block as Table, first = placesOf(held)[0];
    if (!first || held.isInFlyout) return null;
    const own = held.getRelativeToSurfaceXY(), p = { x: own.x + first.x + first.w / 2, y: own.y + first.y + first.h / 2 };
    const inside = new Set(held.getDescendants(false));
    let best: { table: Table; at: [number, number]; depth: number } | null = null;
    for (const table of held.workspace.getBlocksByType(TABLE, false) as Table[]) {
      if (inside.has(table) || table.isInsertionMarker()) continue;
      const at = under(table, p), fits = at && landing(table, at, held.shape);
      if (!fits) continue;
      let depth = 0;
      for (let q = table.getParent(); q; q = q.getParent()) depth++;
      if (!best || depth > best.depth) best = { table, at: fits, depth };
    }
    return best;
  }
  /** Asked once the block is where the hand is, before anything makes room for it. */
  protected override getClosestCandidate(...a: Parameters<LinesDrag["getClosestCandidate"]>): ReturnType<LinesDrag["getClosestCandidate"]> {
    const to = this.over();
    if (!to || to.table !== this.aim?.table || String(to.at) !== String(this.aim.at)) this.forget();
    if (!to) return super.getClosestCandidate(...a);
    if (!this.aim) { this.aim = to; mark(to.table, to.at, (this.block as Table).shape); this.block.getSvgRoot().classList.add("la-over-table"); }
    return null;
  }
  override endDrag(e: PointerEvent | KeyboardEvent | undefined, how: Blockly.DragDisposition): void {
    const { aim } = this;
    this.forget();
    super.endDrag(e, how);
    if (aim && how === Blockly.DragDisposition.COMMIT) step(() => spread(aim.table, aim.at, this.block as Table));
  }
  override revertDrag(): void { this.forget(); super.revertDrag(); }
}
/** The place at this point of the workspace. The gaps between them belong to the one before. */
export function under(table: Table, p: Point): number[] | null {
  const from = table.getRelativeToSurfaceXY(), x = p.x - from.x, y = p.y - from.y;
  return placesOf(table).find((q) => x >= q.x - 4 && x < q.x + q.w + 4 && y >= q.y - 4 && y < q.y + q.h + 4)?.at ?? null;
}
function mark(table: Table, [i, j]: [number, number], shape: readonly number[]): void {
  const [m, n] = extent(shape), on = placesOf(table), find = (r: number, c: number) => on.find((q) => { const [a, b] = pair(q.at); return a === r && b === c; })!, a = find(i, j), b = find(i + m - 1, j + n - 1);
  Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.RECT, { class: "la-aim", x: a.x - 2, y: a.y - 2, width: b.x + b.w - a.x + 4, height: b.y + b.h - a.y + 4, rx: 8 }, table.getSvgRoot());
}
export const tableHand = (b: Block): LinesDrag => new TableDrag(b);

export function registerTableBlocks(): void {
  Blockly.Extensions.registerMutator("la_table", {
    saveExtraState(this: Table) { return { shape: [...this.shape] }; },
    loadExtraState(this: Table, s: { shape: number[] }) { unfold(this); this.shape = [...s.shape]; quietly(() => draw(this)); },
  }, function (this: Table) {
    this.shape = [2, 2]; quietly(() => draw(this));
    this.setOnChange((e) => { // something came or went while it is folded: that is to be seen
      if (e.type !== Blockly.Events.BLOCK_MOVE || !isFolded(this)) return;
      const { newParentId, oldParentId } = e as Blockly.Events.BlockMove;
      if (newParentId === this.id || oldParentId === this.id) unfold(this);
    });
  });
  // a number that is dropped on another one takes its place; an expression that was there is put down next to the table
  dropped.out = (pushed, from) => {
    if (!isTable(from) || pushed.getParent()) return;
    if (pushed.type === "la_number") pushed.dispose(false); else putAside(from, pushed as Block, 0);
  };
  const menu = Blockly.ContextMenuRegistry.registry, about = (b: Blockly.Block | undefined): Table | null => (isTable(b) && !b.isInFlyout ? b : null);
  if (!menu.getItem("la_fold_table")) menu.register({
    id: "la_fold_table", weight: 0.4, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
    displayText: (s) => (about(s.block) && isFolded(about(s.block)!) ? T.tableUnfold : T.tableFold),
    preconditionFn: (s) => (about(s.block) ? "enabled" : "hidden"),
    callback: (s) => { const b = about(s.block); if (b) fold(b, !isFolded(b)); },
  });
  if (!menu.getItem("la_size_table")) menu.register({
    id: "la_size_table", weight: 0.41, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.tableSize,
    preconditionFn: (s) => (about(s.block) ? "enabled" : "hidden"),
    callback: (s) => { const b = about(s.block); if (b) void askSize(b); },
  });
}
