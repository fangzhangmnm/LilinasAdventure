// How the blocks of the sciences are written, and all that is in them: as LaTeX would print them, and as small. Whoever would rather have words says so: setPrint (view.ts). A fraction stands over a line, a power is raised, a root has its bar; numbers and names are
// letters on the paper, without frames. They are the same blocks as in words, with the same sockets. Since no outline is seen, brackets are put where the order needs them.
// A finger takes hold of a value by its sign: the line of a fraction, the plus of a sum, a bracket. Everything there belongs to the block it stands for.
// Every value in there has an axis, the height the line of a fraction is at; what stands side by side has its axes level.
// Works on what Blockly has measured (block-look.ts asks for it); knows types of blocks and nothing about what they do.
// created 2026-12-30 by Claude Code
import * as Blockly from "blockly/core";
import { type Box, type Info, type Input, type Signs, type Word, boxOf, finish, row } from "./boxes.ts";
import { calcOf } from "./calc.ts";
import { CALLED, ASKS, FAMILY, FLAT, HABIT_LETTERS, HOLDS, INTEGRAL, LETTER, LINE, PAD, EDGE, PRODUCT, SHEET, SIGN, SUM, WORD, isSmall, WITHOUT } from "./formula-rules.ts";
import { AXIS_NAME, FILLED, SUBS, HABITS, INDEX_AT, RANDOM_TABLE, RESHAPE, SIZE, TABLE, TABULATE, WITH } from "./project.ts";
import { ORIGINS } from "./origins.ts";
import { PHYSICAL, type PhysicalName } from "./quantities.ts";
import { originOf } from "./shelves.ts";
import { type Table, tableOnPaper } from "./table-look.ts";

const Types = Blockly.blockRendering.Types;

// ---- brackets --------------------------------------------------
function bracketed(b: Blockly.Block, parent: Blockly.Block, input: string): boolean {
  if (parent.type === SUBS || parent.type === TABLE || b.type === SUBS) return false;
  const number = b.type === "la_number" ? String(b.getFieldValue("NUM")) : null, signed = number !== null && /^[-−]|[^e][-+]/i.test(number), leaf = !b.inputList.some((i) => i.connection);
  const fn = b.getFieldValue("FN"), holds = number !== null ? (signed ? 2 : /[/i]/.test(number) && number !== "i" ? 5 : 9) : leaf || b.type === "op_fn1" && !WITHOUT.has(fn) ? 9 : HOLDS[b.type] ?? 4;
  const asks = parent.type === "op_fn1" && WITHOUT.has(parent.getFieldValue("FN")) ? 5 : WRITTEN[parent.type] || ASKS[parent.type] ? ASKS[parent.type]?.[input] ?? 0 : 5; // words around it: anything but the plainest is put in brackets
  if (b.type === parent.type && b.type === "op_matmul") return false; // which of two goes first makes no difference
  return holds < asks || holds === 2 && (signed || b.type === "op_negate") && input === "B" && (parent.type === "op_add" || parent.type === "op_subtract"); // no two signs in a row
}

// ---- where a block is --------------------------------------------------
let print = true;
/** Whether the sciences are written as in a textbook, or in words. Everything has to be drawn again after it (setLook in block-look.ts). */
export function setPrint(yes: boolean): void { print = yes; }
/** Whether it is paper: a value of the sciences, and then all that is in it is print too, whoever it is from. A table is print in any case: there is one size of it. */
const paper = (b: Blockly.Block): boolean => b.type === TABLE || print && !!b.outputConnection && !b.isShadow() && originOf(b.getStyleName()) === ORIGINS.science;
/** Zero if it is not on paper; else a sum of these. PAGE: it is the paper itself, and lies in no other. */
const IN = 1, SCRIPT = 2, BRACKETS = 4, PAGE = 8;
const drawn = new WeakMap<Blockly.Block, number>();
function within(b: Blockly.Block): number {
  let at = 0, small = 0, over = false, before = 0;
  for (let q: Blockly.Block | null = b; q; ) {
    if (paper(q)) { at = IN; small = before; over ||= q !== b; }
    if (q.type === SUBS) break; // what is in it is as large as the thing itself
    const up: Blockly.Block | null = q.outputConnection?.targetBlock() ?? null, input = up?.getInputWithBlock(q)?.name;
    if (up && input && isSmall(up.type, input, up.type === "op_fn2" && up.getFieldValue("FN"))) before = SCRIPT;
    q = up;
  }
  if (!at) return 0;
  const parent = over ? b.outputConnection!.targetBlock()! : null;
  return at + small + (!parent && b.type !== SUBS ? PAGE : 0) + (parent && bracketed(b, parent, parent.getInputWithBlock(b)?.name ?? "") ? BRACKETS : 0);
}
function placeOf(b: Blockly.BlockSvg): number {
  const was = drawn.get(b), now = was !== undefined && b.getRootBlock().isDragging() ? was : within(b);
  drawn.set(b, now);
  return now;
}
/** Whether its own parts are laid out as print, which has lines of its own: where it was broken into lines holds for the words. */
export const setInPrint = (b: Blockly.BlockSvg): boolean => b.type !== SUBS && (b.getRootBlock().isDragging() && drawn.get(b) || within(b)) > 0;
/** Whether it is print. What the hand holds stays as it was drawn until it is put down. */
export const onPaper = (b: Blockly.BlockSvg): boolean => placeOf(b) > 0;
/** Which layers on a page are a shade darker: every other one, counted from the page. Numbers and names lie on them without a face of their own, and so does what is FLAT. */
export const flat = (b: Blockly.Block): boolean => FLAT.has(b.type);
export function shaded(b: Blockly.BlockSvg): boolean {
  let n = 0, deep = 0;
  for (let q: Blockly.Block | null = b; q; q = q.outputConnection?.targetBlock() ?? null) {
    if (paper(q)) deep = n;
    if (q.type === SUBS) break;
    if (!FLAT.has(q.type)) n++;
  }
  return deep % 2 === 1 && !FLAT.has(b.type) && b.inputList.some((i) => i.connection);
}
/** Whether it is a number or a name in small letters: a finger needs more room than those take. */
export const tiny = (b: Blockly.BlockSvg): boolean => !!(placeOf(b) & SCRIPT) && !b.inputList.some((i) => i.connection);
/** Whether it, or something in it, is somewhere else on a page, or on or off one, than when it was drawn. */
export const misdrawn = (b: Blockly.BlockSvg): boolean => !b.getRootBlock().isDragging() && b.getRootBlock().getDescendants(false).some((d) => drawn.has(d) && drawn.get(d) !== within(d));

// ---- letters --------------------------------------------------
/** The two ends of a block need this much (ENDS in block-look.ts). */
const LEAST = 17;
/** How much room a finger has at the least on a letter that is dragged from here: what the tile has that it is elsewhere. */
const FINGER = 38;
let pen: CanvasRenderingContext2D | null = null;
function wide(text: string, small: boolean, slanted = false): number { pen ??= document.createElement("canvas").getContext("2d")!; pen.font = `${slanted ? "italic " : ""}${LETTER[small ? 1 : 0]}px ${FAMILY}`; return pen.measureText(text).width; }
const box = (w: number, h: number): string => `M 0 0 h ${w} v ${h} h ${-w} z`;

const LOW: Readonly<Record<string, string>> = { "₀": "0", "₁": "1", "₂": "2", "ₑ": "e", "ₚ": "p", "ₙ": "n", "ᴀ": "A", "ʙ": "B", "ɴ": "N" };
/** What it is called in a formula: its letter, and what stands lower after that. */
function symbolOf(name: PhysicalName): { letter: string; low: string } {
  const [, symbol] = PHYSICAL[name], [letter, ...low] = symbol === "atm" ? [symbol] : [...symbol];
  return { letter: letter!, low: low.map((q) => LOW[q] ?? q).join("") };
}
/** What is written on a menu in a formula instead of what it says by itself, and what that was. */
const short = new WeakMap<Blockly.Field, { was: string; now: string }>();
/** Makes a field as large as its letters. `as`: what it says instead. After Blockly has measured it: what is typed into is laid out anew each time its size is asked for. */
function fit(f: Blockly.Field, small: boolean, as?: { text: string; slanted: boolean }): Blockly.utils.Size | null {
  const root = f.getSvgRoot(), text = root?.querySelector<SVGTextElement>(":scope > text");
  if (root?.querySelector(":scope > .la-icon") && !text) return (f as unknown as { size_: Blockly.utils.Size }).size_ = new Blockly.utils.Size(0, LINE[small ? 1 : 0]); // nothing but a picture, and there are none in print
  if (!root || !text) return null;
  const there = text.textContent ?? "", mine = short.get(f), own = mine?.now === there ? mine.was : there;
  if (as) short.set(f, { was: own, now: as.text }); else short.delete(f);
  const said = as ? as.text : own.replace(/(^|[^e])-(?=$|[\d.i])/gi, "$1−"), h = LINE[small ? 1 : 0], slanted = as ? as.slanted : root.matches(".la-dummy, .la-cell, .la-bare") && f.getSourceBlock()?.type !== "op_constant";
  if (text.textContent !== said) (text.lastChild ?? text).nodeValue = said;
  root.classList.toggle("la-script", small);
  root.classList.toggle("la-slanted", slanted);
  const plain = f.getSourceBlock()?.inputList.some((i) => i.connection), mark = root.querySelector(":scope > .la-mark"), animal = !said.trim() && !!mark;
  const pad = root.matches(".la-dummy") || !plain ? PAD : /^[\p{L}\s]/u.test(said) ? WORD : SIGN, words = wide(said, small, slanted), w = animal ? h : Math.max(LEAST, words + 2 * pad);
  const size = new Blockly.utils.Size(w, h);
  (f as unknown as { size_: Blockly.utils.Size }).size_ = size;
  text.setAttribute("x", String((w - words) / 2)); text.setAttribute("y", String(h / 2));
  for (const q of root.querySelectorAll(":scope > rect")) for (const [k, v] of Object.entries({ x: 0, width: w, height: h })) q.setAttribute(k, String(v));
  root.querySelector(":scope > .la-face")?.setAttribute("d", box(w, h));
  if (root.matches(".la-tile")) { // it is taken hold of by more than its letter; the blocks beside it lie over that
    const hit = root.querySelector(":scope > .la-hit") ?? Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.RECT, { class: "la-hit" }, root), room = Math.max(w, FINGER), high = Math.max(h, FINGER);
    for (const [k, v] of Object.entries({ x: (w - room) / 2, y: (h - high) / 2, width: room, height: high })) hit.setAttribute(k, String(v));
  }
  mark?.setAttribute("transform", `translate(${w / 2} ${h / 2}) scale(${h / 34})`);
  mark?.classList.toggle("la-away", !animal);
  return size;
}
/** Before a block is measured: whether it is print or an ordinary block. */
export function dress(b: Blockly.BlockSvg): void {
  const at = placeOf(b), inside = at > 0 && b.type !== SUBS, root = b.getSvgRoot(), was = root.classList.contains("la-paper");
  root.classList.toggle("la-paper", inside); root.classList.toggle("la-print", !!(at & PAGE));
  if (inside || !was) return;
  for (const i of b.inputList) for (const f of i.fieldRow) {
    const on = f.getSvgRoot();
    (f as unknown as { isDirty_: boolean }).isDirty_ = true; on?.classList.remove("la-script", "la-slanted"); on?.querySelector(":scope > .la-mark")?.classList.remove("la-away"); if (on?.matches(".la-tile")) on.querySelector(":scope > .la-hit")?.remove();
  }
}

/** Its axis is so much below that of the whole. */
const lowered = (b: Box, by: number): Box => ({ w: b.w, up: Math.max(0, b.up - by), down: Math.max(0, b.down + by), put: (x, axis) => b.put(x, axis + by) });

/** So much further left, over the room that a narrow letter before it has left. */
const closer = (b: Box, by: number): Box => ({ w: b.w - by, up: b.up, down: b.down, put: (x, axis) => b.put(x - by, axis) });

/** What a block is made of, by name, and what can be drawn between it. */
class Parts {
  readonly signs: Signs = { lines: "", letters: [], silent: new Set(), arrow: null };
  private readonly inputs = new Map<string, Input>();
  private readonly words = new Map<string, Word>();
  private readonly order: (Input | Word)[] = [];
  readonly small: boolean;
  /** By itself: a constant says there what it is called, and a product of nothing that it is one of matrices. */
  readonly page: boolean;
  /** In the palette, where it says all of itself. */
  readonly shelf: boolean;
  constructor(info: Info, small: boolean, under: boolean, page: boolean, shelf: boolean) { // `under`: its letter stands under a sign
    this.small = small; this.page = page; this.shelf = shelf;
    for (const e of info.inputRows.flatMap((r) => r.elements)) {
      if (Types.isInlineInput(e)) {
        const i = e as Input;
        if (!i.connectedBlock) { const own = i.input.getSourceBlock(), low = small || isSmall(own.type, i.input.name, own.type === "op_fn2" && own.getFieldValue("FN")); i.width = low ? 20 : 26; i.height = LINE[low ? 1 : 0]; }
        this.inputs.set(i.input.name, i); this.order.push(i);
      } else if (Types.isField(e)) {
        const f = (e as Word).field;
        if (f.getSvgRoot()?.matches(".la-sign")) { this.signs.silent.add(f); continue; } // one more of something and one less: in its sheet (options.ts)
        const habit = !!f.name && f.name in (HABITS[f.getSourceBlock()!.type] ?? {});
        const size = fit(f, small || habit || f.name === "INDEX" && under || !!f.name?.startsWith(AXIS_NAME) && f.getSourceBlock()?.type === TABULATE || !!f.getSvgRoot()?.matches(".la-where-seen"));
        if (size) { e.width = size.width; e.height = size.height; }
        this.signs.silent.add(f); if (f.name) this.words.set(f.name, e as Word); this.order.push(e as Word); }
    }
  }
  /** All of it, as it comes. */
  all(): Box { this.signs.silent.clear(); return row(...this.order.map(boxOf)); }
  in(name: string): Box { return boxOf(this.inputs.get(name)!); }
  word(name: string): Box { const e = this.words.get(name)!; this.signs.silent.delete(e.field); return boxOf(e); }
  /** That word, saying something shorter. It is still the menu it was. */
  as(name: string, text: string, slanted = false): Box { const e = this.words.get(name)!, size = fit(e.field, this.small || name in HABIT_LETTERS, { text, slanted }); if (size) { e.width = size.width; e.height = size.height; } return this.word(name); }
  /** One letter for each of its conventions that is not the usual one. Null: all are. */
  habits(...names: string[]): Box | null {
    const odd = names.filter((q) => this.words.has(q)); // the usual ones have hidden themselves: HabitField in block-defs.ts
    return odd.length ? row(...odd.map((q) => this.as(q, HABIT_LETTERS[q]![this.picked(q)]!))) : null;
  }
  picked(name: string): string { return String(this.words.get(name)!.field.getValue()); }
  /** The sign it is known by: tapped, it opens the list of others that can take its place. `front`: it can be hit so much further to both sides, over what is there. */
  known(b: Box, front = 0): Box {
    const e = this.words.get("SWAP");
    if (!e || e.field.getSourceBlock()?.isInFlyout && e.field.getSourceBlock()!.getParent()) return b;
    return { ...b, put: (x, axis) => { b.put(x, axis); this.signs.arrow = { field: e.field, w: b.w + 2 * front, up: b.up, down: b.down, front: front > 0 }; e.xPos = x - front; e.centerline = axis; } };
  }
  line(d: string): void { this.signs.lines += `${d} `; }
  sign(w: number, up: number, down: number, d: string): Box { return { w, up, down, put: (x, axis) => this.line(`M ${x} ${axis} ${d}`) }; }
  value(name: string): Blockly.Block | null { return this.inputs.get(name)!.connectedBlock; }
  text(text: string, small = this.small, slanted = false): Box { const h = LINE[small ? 1 : 0] / 2; return { w: wide(text, small, slanted) + PAD, up: h, down: h, put: (x, axis) => { this.signs.letters.push({ text, x: x + PAD / 2, y: axis, small, slanted }); } }; }
  /** Its rows and columns, each empty place saying what it counts as. */
  table(b: Table, info: Info): Box { return tableOnPaper(b, info.inputRows.flatMap((r) => r.elements), this.signs, this.small, LINE[1], boxOf); }
  /** Those whose name begins like this, in order, with a sign between them. */
  list(lead: string, sign: string, of: (name: string) => Box = (name) => this.in(name)): Box { return row(...[...this.inputs.keys()].filter((q) => q.startsWith(lead)).flatMap((q, i) => [...(i ? [this.text(sign)] : []), of(q)])); }
  letter(name: string): string { return this.words.get(name)!.field.getText(); }
}
/** With room on both sides of it. */
const spaced = (b: Box): Box => ({ ...b, w: b.w + 8, put: (x, axis) => b.put(x + 4, axis) });
/** One over the other, with a line between them. */
function over(p: Parts, top: Box, bottom: Box): Box {
  const w = Math.max(top.w, bottom.w) + 4, off = 1, line = p.known({ w, up: 7, down: 7, put: (x, axis) => p.line(`M ${x} ${axis} h ${w}`) });
  return {
    w, up: top.up + top.down + off, down: bottom.up + bottom.down + off,
    put: (x, axis) => { top.put(x + (w - top.w) / 2, axis - off - top.down); bottom.put(x + (w - bottom.w) / 2, axis + off + bottom.up); line.put(x, axis); },
  };
}
/** Upright lines at both ends of it. `foot`: they turn in at the bottom; `head`: at the top. */
function between(p: Parts, b: Box, foot: boolean, head: boolean): Box {
  const w = b.w + 12, up = b.up, down = b.down, bar = p.known({ w: 8, up, down, put: () => {} });
  const side = (x: number, axis: number, turn: number): string => `M ${x + (head ? turn : 0)} ${axis - up} ${head ? `h ${-turn}` : ""} v ${up + down} ${foot ? `h ${turn}` : ""}`;
  return { w, up: up + 1, down: down + 1, put: (x, axis) => { b.put(x + 6, axis); bar.put(x, axis); p.line(side(x + 3, axis, 4)); p.line(side(x + w - 3, axis, -4)); } };
}
function root(p: Parts, b: Box, degree: Box | null): Box {
  const from = degree ? Math.max(0, degree.w - 7) : 0, w = from + 15 + b.w + 2, bar = b.up + 1, sign = p.known({ w: 15, up: degree ? 4 : bar, down: b.down, put: () => {} });
  return {
    w, up: Math.max(bar + 1, degree ? degree.up + degree.down - 2 : 0), down: b.down + 1,
    put: (x, axis) => {
      degree?.put(x, axis + 2 - degree.down); b.put(x + from + 15, axis); sign.put(x + from, axis);
      p.line(`M ${x + from + 1} ${axis + 4} l 3 -2 L ${x + from + 7} ${axis + b.down - 2} L ${x + from + 13} ${axis - bar} H ${x + w}`);
    },
  };
}
/** A big sign with one thing over it and another one under it. */
function limits(sign: Box, top: Box, bottom: Box): Box {
  const w = Math.max(sign.w, top.w, bottom.w), gap = 0, mid = (b: Box, x: number): number => x + (w - b.w) / 2;
  return {
    w, up: sign.up + gap + top.up + top.down, down: sign.down + gap + bottom.up + bottom.down,
    put: (x, axis) => { sign.put(mid(sign, x), axis); top.put(mid(top, x), axis - sign.up - gap - top.down); bottom.put(mid(bottom, x), axis + sign.down + gap + bottom.up); },
  };
}
/** To the right of a sign, one up and one down. */
function upAndDown(sign: Box, top: Box, bottom: Box): Box {
  return {
    w: sign.w + Math.max(top.w + 4, bottom.w), up: Math.max(sign.up, top.up + top.down + 3), down: Math.max(sign.down, bottom.up + bottom.down + 3),
    put: (x, axis) => { sign.put(x, axis); top.put(x + sign.w + 4, axis - 3 - top.down); bottom.put(x + sign.w, axis + 3 + bottom.up); },
  };
}
/** One up and one down right at a letter, one over the other: about the height of its top and of its foot. `apart`: one of them is an empty socket, which is as large as it is drawn. */
function scripts(letter: Box, top: Box, bottom: Box, apart: boolean): Box {
  if (apart) return upAndDown(letter, { ...top, put: (x, axis) => top.put(x - 2, axis) }, bottom);
  const w = Math.max(top.w, bottom.w), high = Math.min(8, top.down - 2), low = Math.min(8, bottom.up - 2);
  return {
    w: letter.w + w - 4, up: Math.max(letter.up, top.up + high), down: Math.max(letter.down, bottom.down + low),
    put: (x, axis) => { letter.put(x, axis); top.put(x + letter.w - 3 + (w - top.w) / 2, axis - high); bottom.put(x + letter.w - 5 + (w - bottom.w) / 2, axis + low); },
  };
}
const series = (sign: string, w: number) => (p: Parts): Box => row(limits(p.known(p.sign(w, 17, 17, sign)), p.in("TO"), row(p.word("INDEX"), p.text("=", true), p.in("FROM"))), p.in("EACH"));

/** Whether one can see that this is no single number. What is in a variable one cannot. */
function many(b: Blockly.Block | null): boolean {
  if (!b) return false;
  if ([TABLE, FILLED, TABULATE, RANDOM_TABLE, WITH, "op_matmul", "op_cross", "op_kron", "op_outer", "op_linearsolve", "op_transpose", "op_adjoint", "op_inverse", "op_expm", "op_matrixfn", "op_normalize", "op_diagonal", "op_eigenvalues", "op_eigenvectors", "op_singularvalues", "op_leftsingular", "op_rightsingular", "op_polyroots", "op_sequence", RESHAPE].includes(b.type)) return true;
  return (!!calcOf(b.type) || /^op_(add|subtract|multiply|divide|negate|mod|round|real|imag|modulus|angle|conj|sum|product|complexpolar|realharmonic|complexharmonic|spinharmonic)$/.test(b.type)) && b.getChildren(false).some(many);
}
/** Whether a product can go without a sign here: what is at this end of a value does not run into what stands next to it. Two numbers do, a name of several letters does. */
function clear(b: Blockly.Block | null, end: "left" | "right"): boolean {
  if (!b) return false;
  if (within(b) & BRACKETS) return true;
  const on = (input: string): Blockly.Block | null => b.getInputTargetBlock(input);
  switch (b.type) {
    case "la_number": return end === "right" && !/[/e]/.test(String(b.getFieldValue("NUM")));
    case "op_multiply": return clear(on(end === "left" ? "A" : "B"), end);
    case "op_power": return end === "right" || clear(on("A"), end);
    case "op_divide": return end === "right";
    case "op_sqrt": case "op_abs": return true;
    case "op_sum": case "op_product": case "op_integral": case "op_derivative": return end === "left";
    case "op_constant": return b.getField("FN")!.getText().length === 1;
    case "op_physical": return symbolOf(b.getFieldValue("FN") as PhysicalName).letter.length === 1;
  }
  const field = b.inputList.length === 1 && !b.inputList[0]!.connection ? b.inputList[0]!.fieldRow[0] : undefined;
  return !!field?.getSvgRoot()?.matches(".la-dummy, .la-cell, .la-bare") && [...field.getText()].length <= 1;
}

const WRITTEN: Readonly<Record<string, (p: Parts) => Box>> = {
  op_divide: (p) => over(p, p.in("A"), p.in("B")),
  op_multiply: (p) => row(p.in("A"), p.known(eachByEach(p.value("A"), p.value("B")) ? spaced(p.text("⊙")) : many(p.value("B")) || many(p.value("A")) && !p.value("B")?.type.startsWith("la_") ? p.sign(0, 13, 13, "") : clear(p.value("A"), "right") && clear(p.value("B"), "left") ? p.sign(-3, 13, 13, "") : p.text("·"), 5), p.in("B")),
  // under the raised one is a corner that is the power's own: there it is taken hold of, and there its list opens
  op_power: (p) => {
    const base = p.in("A"), exponent = p.in("B"), whole = row(base, closer(lowered(exponent, -(Math.max(1, base.up - 13) + exponent.down)), 5)), corner = p.known({ w: Math.max(8, exponent.w - 5), up: 0, down: Math.max(8, base.down - 2), put: () => {} });
    return { ...whole, put: (x, axis) => { whole.put(x, axis); corner.put(x + base.w, axis); } };
  },
  // the one of each number, as in Julia
  op_powereach: (p) => row(p.in("A"), p.known(spaced(p.text(".^")), 3), p.in("B")),
  // a dot where one can see that it is of each number by itself; a function of the matrix as a whole has the m of SciPy
  // radians are what it is of where nothing is said; degrees are said
  op_fn1: (p) => {
    const [, word, degrees] = /^(sin|cos|tan)(d?)$/.exec(p.picked("FN")) ?? [], name = word ? p.as("FN", word) : p.word("FN"), of = degrees ? row(p.in("A"), closer(p.text("°"), 5)) : p.in("A");
    const each = many(p.value("A"));
    if (WITHOUT.has(p.picked("FN"))) return each ? row(name, closer(p.text("."), 4), closer(of, -3)) : word ? row(name, of) : p.all();
    return applied(p, each ? row(name, closer(p.text("."), 4)) : name, "A");
  },
  op_fn2: (p) => {
    const fn = p.picked("FN");
    if (fn === "besselj") { const order = p.in("A"); return applied(p, row(p.as("FN", "J", true), closer(lowered(order, 8), 7)), "B"); }
    return applied(p, p.as("FN", CALLED[fn] ?? fn), "A", "B");
  },
  op_fn3: (p) => applied(p, p.as("FN", p.picked("FN")), "A", "B", "C"),
  op_physical: (p) => { if (p.page && p.shelf) return p.all(); const { letter, low } = symbolOf(p.picked("FN") as PhysicalName), name = p.as("FN", letter, true); return low ? row(name, closer(lowered(p.text(low, true), 7), 3)) : name; },
  op_transpose: (p) => raised(p, "T"), op_adjoint: (p) => raised(p, "†"), op_inverse: (p) => raised(p, "−1"),
  // the exponential of the matrix, and not of each number in it, which is called exp
  op_expm: (p) => { const exponent = p.in("A"); return row(p.known(p.text("e")), lowered(exponent, -(3 + exponent.down))); },
  op_det: (p) => named(p, "det"), op_trace: (p) => named(p, "tr"), op_normalize: (p) => called(p, "normalize"),
  op_norm: (p) => { const b = p.in("A"), up = Math.max(b.up, 12), down = Math.max(b.down, 12), bars = `m 2 ${-up} v ${up + down} m 4 ${-up - down} v ${up + down}`; return row(p.known(p.sign(8, up, down, bars)), b, p.sign(8, up, down, bars)); },
  // the names they have in Julia
  op_eigenvalues: (p) => under(called(p, "eigvals"), p.habits("ORDER")), op_eigenvectors: (p) => under(called(p, "eigvecs"), p.habits("ORDER", "SCALE")), op_singularvalues: (p) => under(called(p, "svdvals"), p.habits("SORT")), op_diagonal: (p) => called(p, "diagm"),
  op_leftsingular: (p) => under(row(called(p, "svd"), p.text(".U")), p.habits("SORT")), op_rightsingular: (p) => under(row(called(p, "svd"), p.text(".V")), p.habits("SORT")),
  op_real: (p) => called(p, "real"), op_imag: (p) => called(p, "imag"), op_angle: (p) => under(called(p, "angle"), p.habits("RANGE")),
  // |A| of a matrix would be read as its determinant: with a dot, as everywhere where it is one number after the other
  op_modulus: (p) => (many(p.value("A")) ? called(p, "abs.") : between(p, p.in("A"), false, false)),
  op_conj: (p) => { const b = p.in("A"), bar = p.known({ w: b.w, up: b.up + 4, down: 0, put: () => {} }); return { w: b.w, up: b.up + 4, down: b.down, put: (x, axis) => { b.put(x, axis); bar.put(x, axis); p.line(`M ${x + 2} ${axis - b.up - 2} h ${b.w - 4}`); } }; },
  op_reshape: (p) => under(called(p, "reshape"), both(p.list(SIZE, "×", (q) => p.in(q)), p.habits("FILL"))),
  op_sqrt: (p) => (many(p.value("A")) ? called(p, "sqrt.") : root(p, p.in("A"), null)),
  op_root: (p) => (many(p.value("A")) ? under(called(p, "nthroot."), p.in("B")) : root(p, p.in("A"), p.in("B"))),
  op_abs: (p) => (many(p.value("A")) ? called(p, "abs.") : between(p, p.in("A"), false, false)),
  // * and .* as in Julia: the one is of matrices, the other place by place
  op_matmul: (p) => p.page && !(p.value("A") && p.value("B")) ? p.all() : row(p.in("A"), p.known(p.sign(3, 13, 13, ""), 6), p.in("B")), // one next to the other, with a little room: names may be longer than a letter
  op_dot: (p) => { const a = p.in("A"), b = p.in("B"), up = Math.max(a.up, b.up, 12), down = Math.max(a.down, b.down, 12), end = (x: number): string => `m ${x > 0 ? 2 : 8} ${-up} l ${6 * x} ${(up + down) / 2} l ${-6 * x} ${(up + down) / 2}`; return row(p.sign(10, up, down, end(-1)), a, p.known(p.sign(8, up, down, `m 4 ${-up} v ${up + down}`), 4), b, under(p.sign(10, up, down, end(1)), p.habits("LEFT"))); },
  op_cross: (p) => row(p.in("A"), p.known(spaced(p.text("×")), 3), p.in("B")),
  op_cross2: (p) => row(p.in("A"), p.known(spaced(row(p.text("×"), lowered(p.text("2", true), 8))), 3), p.in("B")),
  // the one matrix of both, and all products with the axes one after the other: ⊗ and ∘ as in Kolda and Bader 2009. The x of a x = b as in Julia
  op_kron: (p) => row(p.in("A"), p.known(spaced(p.text("⊗")), 3), p.in("B")),
  op_outer: (p) => row(p.in("A"), p.known(spaced(p.text("∘")), 3), under(p.in("B"), p.habits("RIGHT"))),
  op_linearsolve: (p) => row(p.in("A"), p.known(spaced(p.text("\\")), 3), p.in("B")),
  // one place: M[i, j], as in Julia; and a copy with something else there
  op_at: (p) => row(p.in("A"), p.text("["), p.list(INDEX_AT, ","), p.text("]")),
  op_with: (p) => row(p.in("A"), p.text("["), p.list(INDEX_AT, ","), p.text("]"), spaced(p.text("←")), p.in("VALUE")),
  // tables that are worked out: what is in every place, and lower how long the axes are
  op_filled: (p) => under(squared(p, p.in("VALUE")), p.list(SIZE, "×", (q) => p.in(q))),
  op_randomtable: (p) => under(p.word("FN"), p.list(SIZE, "×")),
  op_tabulate: (p) => under(squared(p, p.in("EACH")), p.list(SIZE, ",", (q) => row(p.word(AXIS_NAME + q.slice(SIZE.length)), p.text("<", true), p.in(q)))),
  op_complexpolar: (p) => row(p.in("A"), spaced(p.text("∠")), under(p.in("B"), p.habits("ANGLE"))),
  op_realharmonic: (p) => harmonic(p, "A", "B", "C", "D"), op_complexharmonic: (p) => harmonic(p, "A", "B", "C", "D"), op_spinharmonic: (p) => row(lowered(p.in("A"), 8), harmonic(p, "B", "C", "D", "E", "EDTH")),
  op_polyroots: (p) => under(called(p, "roots"), p.habits("COEFFICIENTS", "ORDER")),
  op_floor: (p) => (many(p.value("A")) ? called(p, "floor.") : between(p, p.in("A"), true, false)),
  op_ceil: (p) => (many(p.value("A")) ? called(p, "ceil.") : between(p, p.in("A"), false, true)),
  op_log: (p) => { const base = p.in("A"); return row(p.known(p.text("log")), closer(lowered(base, base.up - 1), 2), p.in("B")); },
  op_sum: series(SUM, 26), op_product: series(PRODUCT, 28),
  op_integral: (p) => row(upAndDown(p.known(p.sign(20, 28, 28, INTEGRAL)), p.in("TO"), p.in("FROM")), p.in("EACH"), p.text("d"), p.word("INDEX")),
  op_derivative: (p) => { const at = p.in("AT"), each = p.in("EACH"), h = Math.max(24, each.up), low = Math.max(24, each.down); return row(over(p, p.text("d"), row(p.text("d"), p.word("INDEX"))), each, p.sign(4, h, low, `m 2 ${-h} v ${h + low}`), lowered(row(p.text(`${p.letter("INDEX")} =`.trim(), true), at), Math.max(at.up, 10))); },
};
/** Y with the order over the degree, of two angles, and what it goes by small after that. */
function harmonic(p: Parts, l: string, m: string, theta: string, phi: string, ...more: string[]): Box {
  return under(row(scripts(p.known(p.text("Y", false, true)), p.in(m), p.in(l), !p.value(m) || !p.value(l)), closer(brackets(p, row(p.in(theta), closer(p.text(","), 3), p.in(phi))), 2)), p.habits("ANGLE", "NORM", "PHASE", ...more));
}
/** Whether it can only be one number: made of numbers and nothing else. A name may stand for a table. */
const single = (b: Blockly.Block | null): boolean => !b || !many(b) && b.getDescendants(false).every((q) => /^(la_number|op_(constant|physical|add|subtract|multiply|divide|negate|power|sqrt|fn1))$/.test(q.type));
/** A product of tables, number by number, and not of a table and a number: that is written as any other. */
const eachByEach = (a: Blockly.Block | null, b: Blockly.Block | null): boolean => (many(a) && !single(b)) || (many(b) && !single(a));
/** With something small at its upper right. */
function raised(p: Parts, mark: string): Box { const base = p.in("A"), high = p.known(p.text(mark, true), 3); return row(base, lowered(high, -Math.max(6, base.up - 8))); }
/** Behind an upright word: the two that have no brackets in a textbook. */
const named = (p: Parts, word: string): Box => row(p.known(p.text(word)), closer(p.in("A"), -3));
/** A function of these, in brackets. A table has its own. */
function applied(p: Parts, name: Box, ...of: string[]): Box {
  const [one] = of;
  if (of.length === 1 && p.value(one!)?.type === TABLE) return row(name, closer(p.in(one!), -1));
  return row(name, closer(brackets(p, row(...of.flatMap((q, i) => [...(i ? [closer(p.text(","), 3)] : []), p.in(q)]))), 2));
}
/** The same, by a word that is the sign it is known by. */
const called = (p: Parts, word: string): Box => applied(p, closer(p.known(p.text(word)), -3), "A");
/** Between two square brackets. */
function squared(p: Parts, b: Box): Box {
  const w = b.w + 14, up = Math.max(12, b.up), down = Math.max(12, b.down), side = (x: number, axis: number, turn: number): string => `M ${x + turn} ${axis - up} h ${-turn} v ${up + down} h ${turn}`;
  return { w, up: up + 1, down: down + 1, put: (x, axis) => { b.put(x + 7, axis); p.line(side(x + 3, axis, 4)); p.line(side(x + w - 3, axis, -4)); } };
}
/** Lower, at its right. */
const under = (b: Box, low: Box | null): Box => (low ? row(b, lowered(low, Math.max(6, b.down))) : b);
/** One after the other, as far as there is a second. */
const both = (a: Box, b: Box | null): Box => (b ? row(a, b) : a);
/** Round ones, as high as it is. */
function brackets(p: Parts, b: Box): Box {
  const w = b.w + 14, bend = 5, side = (x: number, axis: number, to: number): string => `M ${x} ${axis - b.up + 2} q ${to * bend * 1.6} ${(b.up + b.down - 4) / 2} 0 ${b.up + b.down - 4}`;
  return { w, up: b.up, down: b.down, put: (x, axis) => { b.put(x + 7, axis); p.line(side(x + 6, axis, -1)); p.line(side(x + w - 6, axis, 1)); } };
}

/** What stands on a formula stands close: between two things, around the sign of a name and its value, in front of the comma before a name. */
const NEAR = 5, EQUALS = 3, COMMA = 1, RIM = 4;
function narrow(info: Info): void {
  const isEquals = (e: Blockly.blockRendering.Measurable): boolean => Types.isField(e) && (e as Word).field.getText() === "=";
  const heads = (e: Blockly.blockRendering.Measurable): boolean => { if (!Types.isField(e)) return false; const { field } = e as Word, on = field.getParentInput(); return !!on?.connection && on.fieldRow[0] === field; };
  let w = 0;
  for (const r of info.inputRows) {
    let x = info.startX + RIM, before: Blockly.blockRendering.Measurable | null = null;
    for (const e of r.elements) {
      if (!Types.isInlineInput(e) && !Types.isField(e)) continue;
      if (before) x += isEquals(e) || isEquals(before) ? EQUALS : heads(e) ? COMMA : NEAR;
      e.xPos = x; x += e.width; before = e;
    }
    w = Math.max(w, x);
  }
  info.width = info.widthWithChildren = w + RIM + info.startX;
  for (const r of info.rows) { r.xPos = info.startX; r.width = r.widthWithConnectedBlocks = info.width - 2 * info.startX; }
}

/** After Blockly has laid it out as words side by side: where everything goes instead. Null: there are no signs on it, and only the axes may have been levelled. */
export function typeset(info: Info, b: Blockly.BlockSvg): Signs | null {
  const at = placeOf(b);
  if (b.type !== SUBS && info.outputConnection && info.inputRows.length === 1 && !b.statementInputCount) {
    const p = new Parts(info, !!(at & SCRIPT), b.type === "op_sum" || b.type === "op_product", !!(at & PAGE), b.isInFlyout), plain = (b.type === TABLE ? () => p.table(b as Table, info) : WRITTEN[b.type] ?? ((q: Parts) => q.all()))(p), box = at & BRACKETS ? brackets(p, plain) : plain, page = at & PAGE, edge = page ? SHEET.side : info.inputRows[0]!.elements.some((e) => Types.isInlineInput(e)) ? EDGE : 0;
    const spare = page ? Math.max(SHEET.top, (SHEET.high - box.up - box.down) / 2) : edge, up = box.up + spare, down = box.down + spare, w = Math.max(LEAST, box.w + 2 * edge);
    box.put((w - box.w) / 2, up);
    info.width = info.widthWithChildren = w;
    for (const r of [info.topRow, info.bottomRow]) { r.xPos = info.startX; r.width = r.widthWithConnectedBlocks = w - 2 * info.startX; }
    finish(info, up + down, up);
    return p.signs;
  }
  let more = 0, first: number | null = null;
  for (const r of info.rows) {
    r.yPos += more;
    const on = r.elements.filter((e) => Types.isInlineInput(e) || Types.isField(e)) as (Input | Word)[], boxes = on.map(boxOf), up = Math.max(0, ...boxes.map((b) => b.up)), down = Math.max(0, ...boxes.map((b) => b.down));
    if (!on.length) { for (const e of r.elements) e.centerline += more; continue; }
    const height = Math.max(r.height, up + down), axis = r.yPos + (height - up - down) / 2 + up;
    for (const [i, e] of on.entries()) boxes[i]!.put(e.xPos, axis);
    more += height - r.height;
    r.height = height;
    first ??= axis;
  }
  if (b.type === SUBS) narrow(info);
  if (info.outputConnection) finish(info, info.height + more, first ?? info.height / 2);
  return null;
}
