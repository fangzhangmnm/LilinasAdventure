// Numbers in places: a table, which is a matrix, or a vector when it has one axis. A place holds what any socket holds, a number that was typed or an expression, as a block of its own: so it is taken,
// chosen, thrown away and copied like every other block. A place with nothing in it counts as 0 and can be typed into.
// Tab goes to the next place. A table that is put down on another one, or rows of numbers that are pasted, are spread over the places from there on: what was typed there is replaced, an expression
// is put down next to the table, and it is one step of the undo list. The size stands above it and can be typed anew.
// Three ways to look at it: folded, it says how large it is and how much is in it; as numbers; or as a picture. Of a large one a part is seen, tensor-view.ts says which. Nothing of this is saved.
// There is a socket for each place that is seen and for each one that something was put into, and no others: a large table is as light as what is in it. Those that are not seen are hidden.
// What is in all the places that nothing was put into has a socket of its own, "all", on a large one, and on a small one that was given something there.
// How it is drawn: table-look.ts. Copies that are drawn off it: table-copy.ts. Saved in extraState: see project.ts. created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { LinesDrag, dropped } from "./block-lines.ts";
import { step } from "./board-blocks.ts";
import { AFTER_ICON, type IconName, PRESS_HIGH } from "./control-looks.ts";
import { Control } from "./controls.ts";
import { ask, el, toast } from "./dialogs.ts";
import { quietly } from "./procedure-blocks.ts";
import { type BlockState, FILL, MOST_AXES, MOST_PLACES, TABLE, elementName, inOrder, isShape, placeNamed } from "./project.ts";
import { T } from "./strings.ts";
import { scaleBar, scaleText } from "./scale-bar.ts";
import { type Option, offer, optionsChanged } from "./options.ts";
import { HEAD, PAGE, PICTURE, type Shared, type Table, placesOf } from "./table-look.ts";
import { type Colour, NOT_YET, colourOf } from "./tensor-colours.ts";
import { DOTS, NUMBERS, type Reach, type View, fitted, frameOf, goTo, hasMore, onPage, placeAt, placesSeen, rowAndColumn, turned, viewOf, wordsOf } from "./tensor-view.ts";
import { type Scalar, im, re } from "./tensor/index.ts";
import { MOST_TAKEN } from "./value-panel.ts";
import { typesIn } from "./typed-sockets.ts";
import { elementText, readRows, sizeText, typedNumber, writtenNumber } from "./values.ts";
import { readingOf } from "./value-sheet.ts";
import { closeBar, openBar, viewBar } from "./view-bar.ts";

type Block = Blockly.BlockSvg;
type Point = { x: number; y: number };
type State = Blockly.serialization.blocks.State;

export const isTable = (b: Blockly.Block | null | undefined): b is Table => b?.type === TABLE;
/** The table and the place that this block is in, itself and not something around it. */
export function placeOf(b: Blockly.Block | null): { table: Table; at: number[] } | null {
  const table = b?.outputConnection?.targetBlock();
  if (!b || !isTable(table)) return null;
  const name = table.getInputWithBlock(b)?.name, at = name ? placeNamed(name, table.shape) : null;
  return at ? { table, at } : null;
}
/** Without asking the block for the socket: that would make one. */
const inputAt = (b: Table, name: string): Blockly.Input | null => b.inputList.find((i) => i.name === name) ?? null;
const childAt = (b: Table, at: readonly number[]): Block | null => (inputAt(b, elementName(at))?.connection?.targetBlock() ?? null) as Block | null;
/** Everything that was put into a place, in the order of the places. */
const filledIn = (b: Table): { at: number[]; child: Block }[] => b.inputList.flatMap((i) => { const child = i.connection?.targetBlock() as Block | null | undefined, at = child && placeNamed(i.name, b.shape); return at ? [{ at, child }] : []; }).sort((p, q) => inOrder(p.at, q.at));
export const numberState = (NUM: number | string): BlockState => ({ type: "la_number", fields: { NUM } });
/** `cells`: by the name of the place, what is typed there. `fill`: what is in all the others, if not 0. */
export const tableState = (shape: readonly number[], cells: ReadonlyMap<string, number | string>, fill: number | string = 0): BlockState =>
  ({ type: TABLE, extraState: { shape: [...shape] }, inputs: { ...Object.fromEntries([...cells].map(([name, v]) => [name, { block: numberState(v) }])), ...(fill === 0 ? {} : { [FILL]: { block: numberState(fill) } }) } });
const written = (child: Blockly.Block | null): Scalar | null => (!child ? 0 : child.type === "la_number" ? writtenNumber(child.getFieldValue("NUM")) : null);

/** What is in every place that nothing was put into; null: an expression. */
const fillOf = (b: Table): Scalar | null => written(inputAt(b, FILL)?.connection?.targetBlock() ?? null);

// ---- typing --------------------------------------------------

/** The next place on this page, or the one before; none at the end. An expression is stepped over: there is nothing to type. What is not in sight comes into it. */
export function typeNext(table: Table, at: readonly number[], back: boolean): void {
  const { view, shape } = table, rows = shape[view.row]!, columns = view.column === null ? 1 : shape[view.column]!, by = back ? -1 : 1;
  let [i, j] = rowAndColumn(view, at);
  for (;;) {
    j += by;
    if (j < 0 || j >= columns) { i += by; j = back ? columns - 1 : 0; }
    if (i < 0 || i >= rows) return;
    const next = placeAt(view, i, j), child = childAt(table, next);
    if (child && child.type !== "la_number") continue;
    if (!inputAt(table, elementName(next))?.isVisible()) lookAt(table, goTo(view, shape, next));
    const show = (): void => (child ? child.getField("NUM") : inputAt(table, elementName(next))?.fieldRow[0])?.showEditor();
    void Blockly.renderManagement.finishQueuedRenders().then(show);
    return;
  }
}
/** An empty place. What is typed becomes a number of its own, and this is empty again. */
class Blank extends Blockly.FieldTextInput {
  override SERIALIZABLE = false;
  constructor() { super(""); }
  override isSerializable(): boolean { return false; }
  override isClickableInFlyout(): boolean { return false; }
  private get table(): Table { return this.getSourceBlock() as Table; }
  private get at(): number[] { return placeNamed(this.getParentInput().name, this.table.shape)!; }
  /** Nobody is to hear of what is in here: only of the number that it becomes. */
  override setValue(v: unknown): void { super.setValue(v, false); }
  override initView(): void { super.initView(); this.fieldGroup_!.classList.add("la-blank"); }
  /** What it counts as: the number that is everywhere else, or a dot for an expression. */
  protected override getDisplayText_(): string { if (this.getValue()) return this.getValue()!; const all = fillOf(this.table); return all === null ? "·" : elementText(all); }
  /** That can have become another one. */
  override getSize(): Blockly.utils.Size { this.isDirty_ = true; return super.getSize(); }
  protected override updateSize_(): void {
    super.updateSize_();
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
    putNumber(this.table, this.getParentInput().name, n);
  }
}
/** Made first and then put in: two events, and so it is put in again when it is done again. */
function putNumber(table: Table, name: string, n: number | string): void {
  step(() => {
    const made = Blockly.serialization.blocks.append({ ...numberState(n), x: 0, y: 0 } as State, table.workspace, { recordUndo: true });
    table.getInput(name)!.connection!.connect(made.outputConnection!);
  });
}
/** There is no keyboard to type on, so a sheet with keys comes up: the same that Blockly goes by. */
export const coarse = (): boolean => { const u = Blockly.utils.userAgent; return u.MOBILE || u.ANDROID || u.IPAD; };

// ---- the size --------------------------------------------------

async function askSize(b: Table): Promise<void> {
  const text = await ask(T.tableSizeTitle, sizeText(b.shape));
  if (text === null || b.isDeadOrDying()) return;
  const parts = text.trim().split(/\s*[×xX*,，]\s*|\s+/), shape = parts.every((q) => /^\d+$/.test(q)) ? parts.map(Number) : [];
  if (!isShape(shape)) { toast(T.tableSizeOdd(MOST_AXES, MOST_PLACES)); return; }
  setShape(b, shape);
}
/** Where a place is when there are more axes or fewer: the last ones stay rows and columns, and new ones in front of them are at 0. Between one axis and two, what was one below the other is the first column. Null: it has none any more. */
function placeIn(at: readonly number[], shape: readonly number[]): number[] | null {
  const full = at.length === 1 && shape.length > 1 ? [at[0]!, 0] : at.length > 1 && shape.length === 1 ? (at.at(-1) === 0 ? at.slice(0, -1) : null) : [...at];
  if (!full) return null;
  const more = shape.length - full.length, to = more >= 0 ? [...Array<number>(more).fill(0), ...full] : full.slice(0, -more).every((i) => i === 0) ? full.slice(-more) : null;
  return to?.every((i, d) => i < shape[d]!) ? to : null;
}
/** What has no place any more is put down next to it. */
export function setShape(b: Table, shape: readonly number[]): void {
  if (b.isInFlyout || String(shape) === String(b.shape)) return;
  if (b.folded) fold(b, false);
  closeBar();
  step(() => {
    const kept: { at: number[]; child: Block }[] = [], before = saved(b);
    let aside = 0;
    for (const { at, child } of filledIn(b)) {
      const to = placeIn(at, shape);
      if (!to) putAside(b, child, aside++); else if (shape.length !== b.shape.length) { child.unplug(); kept.push({ at: to, child }); }
    }
    b.view = fitted(b.view, shape);
    b.shape = [...shape];
    quietly(() => draw(b));
    Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, saved(b)));
    for (const { at, child } of kept) b.getInput(elementName(at))!.connection!.connect(child.outputConnection!);
  });
}
const saved = (b: Table): string => JSON.stringify({ shape: b.shape });

async function askFill(b: Table): Promise<void> {
  const text = await ask(T.tableFill, "0", { number: true, complex: true });
  if (!text?.trim() || b.isDeadOrDying()) return;
  const n = typedNumber(text), was = inputAt(b, FILL)?.connection?.targetBlock() as Block | null | undefined;
  if (n === null) { toast(T.tableNotNumber(text.trim())); return; }
  step(() => { if (was && !was.isShadow()) { if (was.type === "la_number") was.dispose(false); else putAside(b, was, 0); } if (n !== 0) putNumber(b, FILL, n); });
  redraw(b);
}

// ---- which sockets there are, and which are seen --------------------------------------------------

const reachOf = (b: Table): Reach => (b.pixels ? DOTS : NUMBERS);
const ZERO = numberState(0) as State;
function newPlace(b: Table, name: string): Blockly.Input { return b.appendValueInput(name).appendField(new Blank() as Blockly.Field); }
function newFill(b: Table): Blockly.Input { const i = b.appendValueInput(FILL).appendField(T.tableFill); i.connection!.setShadowState(ZERO); return i; }
/** On a large one always; on another one when there is something. */
function keepsFill(b: Table): boolean {
  if (b.open || hasMore(b.shape, NUMBERS)) return true;
  const child = inputAt(b, FILL)?.connection?.targetBlock() ?? null;
  return child !== null && !(child.isShadow() && written(child) === 0);
}
/** Its sockets as they have to be for what is looked at. What is in a place is never touched. */
function draw(b: Table): void {
  if (!inputAt(b, HEAD)) {
    b.appendDummyInput(HEAD).appendField(new Size());
    b.appendDummyInput(PAGE).appendField(new Where());
    b.appendDummyInput(PICTURE).appendField(new Picture());
  }
  const names = b.folded || b.pixels ? [] : placesSeen(b.view, b.shape, NUMBERS).map(elementName), seen = new Set(names), fill = inputAt(b, FILL);
  if (!keepsFill(b)) { if (fill) b.removeInput(FILL); } else if (!fill) newFill(b);
  for (const i of [...b.inputList]) if (i.name.startsWith("C") && !seen.has(i.name) && !(placeNamed(i.name, b.shape) && i.connection!.targetBlock())) b.removeInput(i.name);
  const there = new Map(b.inputList.map((i) => [i.name, i]));
  for (const name of names) if (!there.has(name)) newPlace(b, name);
  if (names.some((name, i) => b.inputList[b.inputList.length - names.length + i]!.name !== name)) for (const name of names) b.moveInputBefore(name, null);
  for (const i of b.inputList) {
    const yes = i.name === HEAD ? b.folded : !b.folded && (i.name === FILL ? b.open || fillOf(b) === null : i.name === PAGE ? b.shape.length > 2 : i.name === PICTURE ? b.pixels : seen.has(i.name));
    if (yes === i.isVisible()) continue;
    for (const inside of i.setVisible(yes)) for (const d of inside.getDescendants(false) as Block[]) { d.markDirty(); d.queueRender(); } // what was changed while it was not drawn has been measured as nothing
  }
  tell(b);
}
/** What is written on it about what is in it. */
function tell(b: Table): void {
  for (const i of b.inputList) for (const f of i.fieldRow) if (f instanceof Size || f instanceof Where || f instanceof Picture) f.tell();
  for (const q of together(b.scale)) if (q !== b && q.pixels) recolour(q); // its largest number may be the largest of them all
  optionsChanged();
}
function recolour(b: Table): void { quietly(() => { for (const f of b.inputList.find((i) => i.name === PICTURE)?.fieldRow ?? []) if (f instanceof Picture) f.tell(); }); optionsChanged(); void b.queueRender(); }
function redraw(b: Table): void { quietly(() => draw(b)); void b.queueRender(); }
/** Another part of it, or another way to look at it. Nothing is changed by it. */
function lookAt(b: Table, v: View, picked = b.picked): void { b.view = v; b.picked = picked; redraw(b); }

export function fold(b: Table, yes: boolean): void {
  if (yes === b.folded || b.isInFlyout) return;
  b.folded = yes;
  redraw(b);
}
/** So that this one can be seen: whatever it is in is unfolded, and open at its place. */
export function unfoldAround(b: Blockly.Block): void {
  for (let q: Blockly.Block | null = b; q; q = q.getParent()) {
    const place = placeOf(q);
    if (!place || inputAt(place.table, elementName(place.at))?.isVisible()) continue;
    place.table.folded = place.table.pixels = false;
    lookAt(place.table, goTo(place.table.view, place.table.shape, place.at));
  }
}

const nameOf = (b: Table): string => (b.shape.length === 1 ? T.vectorSize(b.shape[0]!) : sizeText(b.shape));
/** Folded: its size, and how much is in it. A tap unfolds it. */
class Size extends Control {
  constructor() { super("press", "", (b) => fold(b as Table, false)); }
  tell(): void {
    const b = this.getSourceBlock() as Table, n = filledIn(b).length, all = fillOf(b);
    this.show(inputAt(b, FILL) ? T.tableFilled(nameOf(b), all === null ? T.tableExpression : elementText(all), n) : T.tableFolded(nameOf(b), n));
  }
}
/** Which page of several. Tapped, the axes and the index can be changed, and the places that something was put into are found. */
class Where extends Control {
  constructor() { super("press", "", (b, at) => openAxes(b as Table, rectOf(at))); }
  protected override initView(): void { super.initView(); this.fieldGroup_!.classList.add("la-where-seen"); }
  tell(): void { const b = this.getSourceBlock() as Table; this.show(wordsOf(b.view, b.shape, reachOf(b))); }
}
const rectOf = (f: Blockly.Field): DOMRect => { const r = f.getScaledBBox(); return new DOMRect(r.left, r.top, r.right - r.left, r.bottom - r.top); };

/** What can be done with it, beside it while it is chosen. */
/** One row or one column more, and one less: the last. */
const grow = (b: Table): Option[] => b.shape.slice(-2).flatMap((n, i): Option[] => {
  const axis = b.shape.length - Math.min(2, b.shape.length) + i, by = (d: number): number[] => b.shape.map((q, k) => (k === axis ? q + d : q)), word = i ? T.tableColumn : T.tableRow, name = i ? "column" : "row";
  return ([[1, "＋", "more"], [-1, "−", "less"]] as const).map(([d, sign, way]): Option => ({ kind: "press", name: `${way}-${name}`, text: `${sign}${word}`, idle: d < 0 ? n < 2 : !isShape(by(d)), run: () => { if (!b.isDeadOrDying()) setShape(b, by(d)); } }));
});
function tableOptions(b: Table): Option[] {
  const press = (name: string, text: string, run: (at: DOMRect) => void, says?: string): Option => ({ kind: "press", name, text, run, ...(says ? { says } : {}) });
  if (b.folded) return [press("fold", T.tableUnfold, () => fold(b, false))];
  const all = fillOf(b), { scale } = b;
  const turn = (by: 1 | -1): void => lookAt(b, turned(b.view, b.shape, by, reachOf(b)), b.pixels && b.picked);
  return [
    press("size", nameOf(b), () => void askSize(b), T.tableSize),
    ...grow(b),
    ...(b.pixels ? [] : [press("fill", `${T.tableFill} ${all === null ? T.tableExpression : elementText(all)}`, () => void askFill(b), T.tableFillSays), press("socket", b.open ? T.tableFillShut : T.tableFillOpen, () => { b.open = !b.open; redraw(b); })]),
    press("look", b.pixels ? T.lookNumbers : T.lookPixels, () => { b.pixels = !b.pixels; redraw(b); }),
    press("fold", T.tableFold, () => fold(b, true)),
    ...(hasMore(b.shape, reachOf(b)) ? [press("back", "‹", () => turn(-1), T.pageBack), press("where", wordsOf(b.view, b.shape, reachOf(b)), (at) => openAxes(b, at), T.lookPlaces), press("on", "›", () => turn(1), T.pageOn)] : []),
    ...(b.pixels ? [press("tone", scaleText({ ...scale.now, most: mostOf(scale) }, together(scale).length), (at) => openScale(b, at)), { kind: "note", name: "said", text: said(b) } as const] : []),
  ];
}
/** So many are listed; the others are counted. */
const LISTED = 24;
function openAxes(b: Table, at: DOMRect): void {
  const bar = viewBar(b.shape, b.view, (v) => { if (!b.isDeadOrDying()) lookAt(b, v, true); }), filled = filledIn(b), list = el("div", "view-filled");
  if (filled.length) list.append(el("span", "view-long", T.lookFilled(filled.length)));
  for (const { at: q } of filled.slice(0, LISTED)) {
    const go = el("button", "btn", `[${q.join(", ")}]`);
    go.type = "button";
    go.addEventListener("click", () => { if (b.isDeadOrDying()) return; const v = goTo(b.view, b.shape, q); bar.show(v); lookAt(b, v, true); });
    list.append(go);
  }
  if (filled.length > LISTED) list.append(el("span", "view-long", T.lookFilledMore(filled.length - LISTED)));
  openBar(bar, at, ...(filled.length ? [list] : []));
}

// ---- the scale of the colours --------------------------------------------------

const alone = (b: Table): Shared => ({ now: { decades: 0, lock: null }, of: new Set([b]) });
/** Those that are still there. */
const together = (s: Shared): Table[] => [...s.of].filter((b) => !b.isDeadOrDying());
const sizeOf = (x: Scalar | null): number => { const q = x === null ? 0 : Math.hypot(re(x) as number, im(x) as number); return Number.isFinite(q) ? q : 0; };
/** The largest that was typed into it. */
const largestIn = (b: Table): number => filledIn(b).reduce((m, { child }) => Math.max(m, sizeOf(written(child))), sizeOf(written(inputAt(b, FILL)?.connection?.targetBlock() ?? null)));
const mostOf = (s: Shared): number => s.now.lock ?? together(s).reduce((m, b) => Math.max(m, largestIn(b)), 0);
/** One scale for all of these, the one that the first of them has; or, for one, a scale of its own that begins as that. All are shown as pictures, for that is what it is about. */
export function shareScale(tables: readonly Table[]): void {
  const one: Shared = { now: tables[0]!.scale.now, of: new Set(tables) };
  for (const b of tables) { const was = b.scale; b.scale = one; was.of.delete(b); for (const q of together(was)) recolour(q); }
  for (const b of tables) { b.folded = false; b.pixels = true; redraw(b); }
}
/** Which scale it is can be changed. */
function openScale(b: Table, at: DOMRect): void {
  const bar = scaleBar(() => ({ ...b.scale.now, most: mostOf(b.scale) }), (to) => { b.scale.now = to; for (const q of together(b.scale)) recolour(q); }), n = together(b.scale).length, below = el("div", "view-filled");
  if (n > 1) {
    const part = el("button", "btn scale-part", T.scalePart);
    part.type = "button";
    part.addEventListener("click", () => { closeBar(); if (!b.isDeadOrDying()) shareScale([b]); });
    below.append(el("span", "view-long", T.scaleTogether(n)), part);
  }
  openBar(bar, at, ...(n > 1 ? [below] : []));
}

/** What was typed into it as a picture, a dot for each place. Expressions are grey: nothing is worked out here. Tapped, a place is picked, and stays that when one goes back to the numbers. */
const WIDE = 240, DOT = 24;
class Picture extends Blockly.Field<string> {
  override EDITABLE = false;
  override SERIALIZABLE = false;
  private image: SVGImageElement | null = null;
  private mark: SVGRectElement | null = null;
  private drawn = "";
  private frame = { top: 0, left: 0, rows: 1, columns: 1 };
  private dot = DOT;
  constructor() { super(Blockly.Field.SKIP_SETUP); this.setValue(""); }
  protected override initView(): void {
    this.image = Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.IMAGE, { class: "la-picture", preserveAspectRatio: "none" }, this.fieldGroup_);
    this.mark = Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.RECT, { class: "la-picked" }, this.fieldGroup_);
    this.tell();
  }
  override isClickableInFlyout(): boolean { return false; }
  protected override render_(): void { this.updateSize_(); }
  protected override updateSize_(): void { this.size_ = new Blockly.utils.Size(this.frame.columns * this.dot, this.frame.rows * this.dot); }
  tell(): void {
    const b = this.getSourceBlock() as Table | null;
    if (!b?.pixels || !this.image) { this.drawn = ""; return; }
    const { rows, columns, top, left } = this.frame = frameOf(b.view, b.shape, DOTS), dot = this.dot = Math.max(1, Math.min(DOT, Math.floor(WIDE / Math.max(rows, columns))));
    const filled = filledIn(b).map(({ at, child }) => ({ at, x: written(child) })), all = written(inputAt(b, FILL)?.connection?.targetBlock() ?? null);
    const most = mostOf(b.scale), { decades } = b.scale.now, colour = (x: Scalar | null): Colour => (x === null ? NOT_YET : colourOf(re(x) as number, im(x) as number, most, decades));
    const here = filled.filter(({ at }) => onPage(b.view, at)).map(({ at, x }) => { const [i, j] = rowAndColumn(b.view, at); return { i: i - top, j: j - left, colour: colour(x) }; }).filter(({ i, j }) => i >= 0 && j >= 0 && i < rows && j < columns);
    const key = JSON.stringify([rows, columns, dot, colour(all), here]);
    if (key !== this.drawn) {
      this.drawn = key;
      const sheet = el("canvas", ""), pen = sheet.getContext("2d")!, sharp = Math.max(1, Math.ceil(480 / Math.max(rows, columns)));
      sheet.width = columns * sharp; sheet.height = rows * sharp;
      pen.fillStyle = `rgb(${colour(all).join()})`; pen.fillRect(0, 0, sheet.width, sheet.height);
      for (const { i, j, colour: c } of here) { pen.fillStyle = `rgb(${c.join()})`; pen.fillRect(j * sharp, i * sharp, sharp, sharp); }
      this.image.setAttribute("href", sheet.toDataURL());
      this.image.setAttribute("width", String(columns * dot)); this.image.setAttribute("height", String(rows * dot));
    }
    const [i, j] = rowAndColumn(b.view, b.view.at), large = Math.max(6, dot), off = (large - dot) / 2;
    for (const [k, v] of Object.entries({ x: (j - left) * dot - off, y: (i - top) * dot - off, width: large, height: large })) this.mark!.setAttribute(k, String(v));
    this.mark!.style.display = b.picked ? "" : "none";
    this.forceRerender();
  }
  protected override showEditor_(e?: Event): void {
    const b = this.getSourceBlock() as Table, r = this.image!.getBoundingClientRect(), { top, left, rows, columns } = this.frame;
    if (!(e instanceof MouseEvent)) return;
    lookAt(b, goTo(b.view, b.shape, placeAt(b.view, top + Math.floor(((e.clientY - r.top) / r.height) * rows), left + Math.floor(((e.clientX - r.left) / r.width) * columns))), true);
  }
}
/** What is in the place that was picked, or what grey means. */
function said(b: Table): string {
  const child = childAt(b, b.view.at), x = child ? written(child) : fillOf(b), odd = fillOf(b) === null || filledIn(b).some((q) => written(q.child) === null);
  return b.picked ? x === null ? T.resultAt(b.view.at.join(", "), T.tableExpression) : readingOf(b.view.at, x, true) : odd ? T.lookNotYet : `[${b.view.at.map((_, d) => (d === b.view.row || d === b.view.column ? ":" : b.view.at[d])).join(", ")}]`;
}

// ---- spreading one over another --------------------------------------------------

/** So many are put down already: each a little lower. */
function putAside(b: Block, child: Block, row: number): void {
  child.unplug();
  const root = b.getRootBlock() as Block, at = root.getRelativeToSurfaceXY(), from = child.getRelativeToSurfaceXY();
  child.moveBy(at.x + 24 - from.x, at.y + root.getHeightWidth().height + 16 + 56 * row - from.y);
}
const extent = (shape: readonly number[]): [number, number] => [shape[0]!, shape[1] ?? 1];
/** Where its first place goes so that all of it fits, as row and column of what is seen of `on`; null: it is larger, or no table of rows and columns, or has something in all the places that are empty. */
function landing(on: Table, at: readonly number[], from: Table): [number, number] | null {
  if (from.shape.length > 2 || inputAt(from, FILL) && written(inputAt(from, FILL)!.connection!.targetBlock()) !== 0) return null;
  const { row, column } = on.view, [m, n] = [on.shape[row]!, column === null ? 1 : on.shape[column]!], [p, q] = extent(from.shape), [i, j] = rowAndColumn(on.view, at);
  return p > m || q > n ? null : [Math.min(i, m - p), Math.min(j, n - q)];
}
/** Everything that is in `from` goes to the places from there on, the empty ones too; and it is gone. True: it was done. */
export function spread(on: Table, at: readonly number[], from: Table): boolean {
  const first = landing(on, at, from);
  if (!first || on === from) return false;
  let aside = 0;
  const [rows, columns] = extent(from.shape), inFrom = new Map(filledIn(from).map((q) => [String(q.at), q.child])), page = on.view;
  for (const { at: to, child: was } of filledIn(on)) {
    const [i, j] = rowAndColumn(page, to);
    if (!onPage(page, to) || i < first[0] || j < first[1] || i >= first[0] + rows || j >= first[1] + columns) continue;
    if (was.type === "la_number") was.dispose(false); else putAside(on, was, aside++);
  }
  for (const [q, child] of inFrom) {
    const [i, j = 0] = q.split(",").map(Number);
    child.unplug();
    on.getInput(elementName(placeAt(page, first[0] + i!, first[1] + j)))!.connection!.connect(child.outputConnection!);
  }
  from.dispose(false);
  redraw(on);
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
  if (rows.length * wide > MOST_TAKEN) { toast(T.tableTooMany(MOST_TAKEN)); return; }
  spreadState(on, at, tableState([rows.length, wide], new Map(rows.flatMap((r, i) => r.flatMap((v, j): [string, number | string][] => (v === "" ? [] : [[elementName([i, j]), v]]))))));
}

// ---- the hand --------------------------------------------------

/** What drags a table: over another one it aims at the places it would cover. */
class TableDrag extends LinesDrag {
  private aim: { table: Table; at: [number, number] } | null = null;
  /** It goes somewhere; nothing that lies about comes into its own places. */
  protected override getLocalConnections(block: Block): Blockly.RenderedConnection[] { return [block.outputConnection as Blockly.RenderedConnection]; }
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
      const at = under(table, p), fits = at && landing(table, at, held);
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
  return placesOf(table).find((q) => x >= q.x - 5 && x < q.x + q.w + 5 && y >= q.y - 2 && y < q.y + q.h + 2)?.at ?? null;
}
/** As much of it as is seen. */
function mark(table: Table, [i, j]: [number, number], shape: readonly number[]): void {
  const [m, n] = extent(shape), on = placesOf(table).filter((q) => { const [r, c] = rowAndColumn(table.view, q.at); return r >= i && r < i + m && c >= j && c < j + n; }), a = on[0], b = on.at(-1);
  if (a && b) Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.RECT, { class: "la-aim", x: a.x - 2, y: a.y - 2, width: b.x + b.w - a.x + 4, height: b.y + b.h - a.y + 4, rx: 8 }, table.getSvgRoot());
}
export const tableHand = (b: Block): LinesDrag => new TableDrag(b);

export function registerTableBlocks(): void {
  Blockly.Extensions.registerMutator("la_table", {
    saveExtraState(this: Table) { return { shape: [...this.shape] }; },
    loadExtraState(this: Table, s: { shape: number[] }) { this.shape = [...s.shape]; this.view = fitted(this.view, this.shape); this.folded = false; redraw(this); },
  }, function (this: Table) {
    this.shape = [2, 2]; this.view = viewOf(this.shape); this.pixels = this.folded = this.picked = this.open = false; this.scale = alone(this);
    // whoever asks for the socket of a place, a file or the undo list, gets one, seen or not
    const { getInput, setConnectionTracking } = this;
    this.getInput = (name) => {
      const there = getInput.call(this, name);
      if (there || name !== FILL && !placeNamed(name, this.shape)) return there;
      let made!: Blockly.Input;
      quietly(() => { made = name === FILL ? newFill(this) : newPlace(this, name); if (this.folded || name !== FILL) made.setVisible(false); });
      return made;
    };
    // nothing is dropped into what is not seen
    this.setConnectionTracking = (yes) => { setConnectionTracking.call(this, yes); if (yes) for (const i of this.inputList) if (!i.isVisible()) (i.connection as Blockly.RenderedConnection | null)?.stopTrackingAll(); };
    quietly(() => draw(this));
    this.setOnChange((e) => {
      if (this.isDeadOrDying() || this.isInFlyout) return;
      if (e.type === Blockly.Events.BLOCK_MOVE) {
        const { newParentId, oldParentId, newInputName, oldInputName, recordUndo } = e as Blockly.Events.BlockMove, came = newParentId === this.id;
        if (!came && oldParentId !== this.id) return;
        // something came or went where one does not see it: that is to be seen. With what is done by hand it is where the hand is, and only what is undone can be elsewhere
        const at = !recordUndo && placeNamed((came ? newInputName : oldInputName) ?? "", this.shape);
        this.folded = false;
        if (at && !(onPage(this.view, at) && placesSeen(this.view, this.shape, reachOf(this)).some((q) => String(q) === String(at)))) this.view = goTo(this.view, this.shape, at);
        redraw(this);
      } else if (e.type === Blockly.Events.BLOCK_CHANGE && (this.pixels || this.folded)) { const b = this.workspace.getBlockById((e as Blockly.Events.BlockChange).blockId ?? ""); if (b?.getParent() === this) { quietly(() => tell(this)); void this.queueRender(); } }
    });
  });
  // a number that is dropped on another one takes its place; an expression that was there is put down next to the table
  dropped.out = (pushed, from) => {
    if (pushed.getParent() || !isTable(from) && !(typesIn(from) && pushed.type === "la_number")) return;
    if (pushed.type === "la_number") pushed.dispose(false); else putAside(from as Table, pushed as Block, 0);
  };
  offer((b) => (isTable(b) ? tableOptions(b) : []));
  const menu = Blockly.ContextMenuRegistry.registry, about = (b: Blockly.Block | undefined): Table | null => (isTable(b) && !b.isInFlyout ? b : null);
  if (!menu.getItem("la_fold_table")) menu.register({
    id: "la_fold_table", weight: 0.4, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
    displayText: (s) => (about(s.block)?.folded ? T.tableUnfold : T.tableFold),
    preconditionFn: (s) => (about(s.block) ? "enabled" : "hidden"),
    callback: (s) => { const b = about(s.block); if (b) fold(b, !b.folded); },
  });
  if (!menu.getItem("la_size_table")) menu.register({
    id: "la_size_table", weight: 0.41, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.tableSize,
    preconditionFn: (s) => (about(s.block) ? "enabled" : "hidden"),
    callback: (s) => { const b = about(s.block); if (b) void askSize(b); },
  });
  if (!menu.getItem("la_fill_table")) menu.register({
    id: "la_fill_table", weight: 0.42, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: `${T.tableFill}…`,
    preconditionFn: (s) => (about(s.block) ? "enabled" : "hidden"),
    callback: (s) => { const b = about(s.block); if (b) void askFill(b); },
  });
}
