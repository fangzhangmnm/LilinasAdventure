// How values are written inside a formula block: as LaTeX would print them, and as small. A fraction stands over a line, a power is raised, a root has its bar; numbers and names are
// letters on the paper, without frames. They are the same blocks as outside, with the same sockets. Since no outline is seen, brackets are put where the order needs them.
// A finger takes hold of a value by its sign: the line of a fraction, the plus of a sum, a bracket. Everything there belongs to the block it stands for.
// Every value in there has an axis, the height the line of a fraction is at; what stands side by side has its axes level.
// Works on what Blockly has measured (block-look.ts asks for it); knows types of blocks and nothing about what they do.
// created 2026-12-30 by Claude Code
import * as Blockly from "blockly/core";
import { type Box, type Info, type Input, type Signs, type Word, boxOf, finish, row } from "./boxes.ts";
import { calcOf } from "./calc.ts";
import { ASKS, FAMILY, FLAT, HOLDS, INTEGRAL, LETTER, LINE, PAD, EDGE, PRODUCT, SIGN, SUM, WORD, isSmall } from "./formula-rules.ts";
import { AXIS_NAME, FILLED, FORMULA, HABITS, INDEX_AT, RANDOM_TABLE, RESHAPE, SIZE, TABLE, TABULATE, WITH } from "./project.ts";
import { T } from "./strings.ts";
import { type Table, tableOnPaper } from "./table-look.ts";

const Types = Blockly.blockRendering.Types;

// ---- brackets --------------------------------------------------
function bracketed(b: Blockly.Block, parent: Blockly.Block, input: string): boolean {
  if (parent.type === FORMULA || parent.type === TABLE || b.type === FORMULA) return false;
  const number = b.type === "la_number" ? String(b.getFieldValue("NUM")) : null, signed = number !== null && /^[-−]|[^e][-+]/i.test(number), leaf = !b.inputList.some((i) => i.connection);
  const holds = number !== null ? (signed ? 2 : /[/i]/.test(number) && number !== "i" ? 5 : 9) : leaf ? 9 : HOLDS[b.type] ?? 4;
  const asks = WRITTEN[parent.type] || ASKS[parent.type] ? ASKS[parent.type]?.[input] ?? 0 : 5; // words around it: anything but the plainest is put in brackets
  if (b.type === parent.type && b.type === "op_matmul") return false; // which of two goes first makes no difference
  return holds < asks || holds === 2 && (signed || b.type === "op_negate") && input === "B" && (parent.type === "op_add" || parent.type === "op_subtract"); // no two signs in a row
}

// ---- where a block is --------------------------------------------------
/** Zero outside of a formula; else a sum of these. */
const IN = 1, SCRIPT = 2, BRACKETS = 4;
const drawn = new WeakMap<Blockly.Block, number>();
function within(b: Blockly.Block): number {
  let at = 0, small = 0;
  for (let q: Blockly.Block | null = b; q && !at; ) {
    if (q.type === FORMULA) { at = IN; break; }
    const up: Blockly.Block | null = q.outputConnection?.targetBlock() ?? null, input = up?.getInputWithBlock(q)?.name;
    if (up && input && isSmall(up.type, input)) small = SCRIPT;
    q = up;
  }
  const parent = at ? b.outputConnection?.targetBlock() : null;
  return at && at + small + (parent && within(parent) && bracketed(b, parent, parent.getInputWithBlock(b)?.name ?? "") ? BRACKETS : 0);
}
function placeOf(b: Blockly.BlockSvg): number {
  const was = drawn.get(b), now = was !== undefined && b.getRootBlock().isDragging() ? was : within(b);
  drawn.set(b, now);
  return now;
}
/** Whether it is a formula or in one. What the hand holds stays as it was drawn until it is put down. */
export const onPaper = (b: Blockly.BlockSvg): boolean => placeOf(b) > 0;
/** Which layers of a formula are a shade darker: every other one, counted from the outside. Numbers and names lie on them without a face of their own, and so does what is FLAT. */
export const flat = (b: Blockly.Block): boolean => FLAT.has(b.type);
export function shaded(b: Blockly.BlockSvg): boolean {
  let n = 0;
  for (let q: Blockly.Block | null = b; q && q.type !== FORMULA; q = q.outputConnection?.targetBlock() ?? null) if (!FLAT.has(q.type)) n++;
  return n % 2 === 1 && !FLAT.has(b.type) && b.inputList.some((i) => i.connection);
}
/** Whether it is a number or a name in small letters: a finger needs more room than those take. */
export const tiny = (b: Blockly.BlockSvg): boolean => !!(placeOf(b) & SCRIPT) && !b.inputList.some((i) => i.connection);
/** Whether it, or something in it, is somewhere else in a formula, or in or out of one, than when it was drawn. */
export const misdrawn = (b: Blockly.BlockSvg): boolean => !b.getRootBlock().isDragging() && b.getRootBlock().getDescendants(false).some((d) => drawn.has(d) && drawn.get(d) !== within(d));

// ---- letters --------------------------------------------------
/** The two ends of a block need this much (ENDS in block-look.ts). */
const LEAST = 17;
let pen: CanvasRenderingContext2D | null = null;
function wide(text: string, small: boolean, slanted = false): number { pen ??= document.createElement("canvas").getContext("2d")!; pen.font = `${slanted ? "italic " : ""}${LETTER[small ? 1 : 0]}px ${FAMILY}`; return pen.measureText(text).width; }
const box = (w: number, h: number): string => `M 0 0 h ${w} v ${h} h ${-w} z`;

/** Makes a field as large as its letters, or as `short` if it is to say that instead. After Blockly has measured it: what is typed into is laid out anew each time its size is asked for. */
function fit(f: Blockly.Field, small: boolean, short?: string): Blockly.utils.Size | null {
  const root = f.getSvgRoot(), text = root?.querySelector<SVGTextElement>(":scope > text");
  if (root?.querySelector(":scope > .la-icon") && !text) return (f as unknown as { size_: Blockly.utils.Size }).size_ = new Blockly.utils.Size(0, LINE[small ? 1 : 0]); // nothing but a picture, and there are none in print
  if (!root || !text) return null;
  const said = (short ?? text.textContent ?? "").replace(/(^|[^e])-(?=$|[\d.i])/gi, "$1−"), h = LINE[small ? 1 : 0], slanted = root.matches(".la-dummy, .la-cell, .la-bare") && f.getSourceBlock()?.type !== "op_constant";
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
  mark?.setAttribute("transform", `translate(${w / 2} ${h / 2}) scale(${h / 34})`);
  mark?.classList.toggle("la-away", !animal);
  return size;
}
/** Before a block is measured: whether it is print or an ordinary block. */
export function dress(b: Blockly.BlockSvg): void {
  const at = placeOf(b), inside = at > 0 && b.type !== FORMULA, root = b.getSvgRoot(), was = root.classList.contains("la-paper");
  root.classList.toggle("la-paper", inside);
  if (inside || !was) return;
  for (const i of b.inputList) for (const f of i.fieldRow) {
    const on = f.getSvgRoot();
    (f as unknown as { isDirty_: boolean }).isDirty_ = true; on?.classList.remove("la-script", "la-slanted"); on?.querySelector(":scope > .la-mark")?.classList.remove("la-away");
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
  constructor(info: Info, small: boolean, under: boolean) { // `under`: its letter stands under a sign
    this.small = small;
    for (const e of info.inputRows.flatMap((r) => r.elements)) {
      if (Types.isInlineInput(e)) {
        const i = e as Input;
        if (!i.connectedBlock) { i.width = 26; i.height = LINE[small ? 1 : 0]; }
        this.inputs.set(i.input.name, i); this.order.push(i);
      } else if (Types.isField(e)) {
        const f = (e as Word).field, habit = !!f.name && f.name in (HABITS[f.getSourceBlock()!.type] ?? {}), size = fit(f, small || habit || f.name === "INDEX" && under || !!f.name?.startsWith(AXIS_NAME) && f.getSourceBlock()?.type === TABULATE, habit ? T.shortHabits[f.name!]?.[String(f.getValue())] : undefined);
        if (size) { e.width = size.width; e.height = size.height; }
        this.signs.silent.add(f); if (f.name) this.words.set(f.name, e as Word); this.order.push(e as Word); }
    }
  }
  /** All of it, as it comes. */
  all(): Box { this.signs.silent.clear(); return row(...this.order.map(boxOf)); }
  in(name: string): Box { return boxOf(this.inputs.get(name)!); }
  word(name: string): Box { const e = this.words.get(name)!; this.signs.silent.delete(e.field); return boxOf(e); }
  /** The sign it is known by: tapped, it opens the list of others that can take its place. `front`: it can be hit so much further to both sides, over what is there. */
  known(b: Box, front = 0): Box {
    const e = this.words.get("SWAP");
    if (!e || e.field.getSourceBlock()?.isInFlyout) return b;
    return { ...b, put: (x, axis) => { b.put(x, axis); this.signs.arrow = { field: e.field, w: b.w + 2 * front, up: b.up, down: b.down, front: front > 0 }; e.xPos = x - front; e.centerline = axis; } };
  }
  line(d: string): void { this.signs.lines += `${d} `; }
  sign(w: number, up: number, down: number, d: string): Box { return { w, up, down, put: (x, axis) => this.line(`M ${x} ${axis} ${d}`) }; }
  value(name: string): Blockly.Block | null { return this.inputs.get(name)!.connectedBlock; }
  text(text: string, small = this.small): Box { const h = LINE[small ? 1 : 0] / 2; return { w: wide(text, small) + PAD, up: h, down: h, put: (x, axis) => { this.signs.letters.push({ text, x: x + PAD / 2, y: axis, small }); } }; }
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
  }
  const field = b.inputList.length === 1 && !b.inputList[0]!.connection ? b.inputList[0]!.fieldRow[0] : undefined;
  return !!field?.getSvgRoot()?.matches(".la-dummy, .la-cell, .la-bare") && [...field.getText()].length <= 1;
}

const WRITTEN: Readonly<Record<string, (p: Parts) => Box>> = {
  op_divide: (p) => over(p, p.in("A"), p.in("B")),
  op_multiply: (p) => row(p.in("A"), p.known(many(p.value("A")) || many(p.value("B")) ? spaced(p.text(".∗")) : clear(p.value("A"), "right") && clear(p.value("B"), "left") ? p.sign(-3, 13, 13, "") : p.text("·"), 5), p.in("B")),
  // under the raised one is a corner that is the power's own: there it is taken hold of, and there its list opens
  op_power: (p) => {
    const base = p.in("A"), exponent = p.in("B"), whole = row(base, closer(lowered(exponent, -(Math.max(1, base.up - 13) + exponent.down)), 5)), corner = p.known({ w: Math.max(8, exponent.w - 5), up: 0, down: Math.max(8, base.down - 2), put: () => {} });
    return { ...whole, put: (x, axis) => { whole.put(x, axis); corner.put(x + base.w, axis); } };
  },
  // the one of each number, as in Julia
  op_powereach: (p) => row(p.in("A"), p.known(spaced(p.text(".^")), 3), p.in("B")),
  // a dot where one can see that it is of each number by itself; a function of the matrix as a whole has the m of SciPy
  op_fn1: (p) => (many(p.value("A")) ? row(p.word("FN"), closer(p.text("."), 4), closer(p.in("A"), -3)) : p.all()),
  op_transpose: (p) => raised(p, "T"), op_adjoint: (p) => raised(p, "†"), op_inverse: (p) => raised(p, "−1"),
  // the exponential of the matrix, and not of each number in it, which is called exp
  op_expm: (p) => { const exponent = p.in("A"); return row(p.known(p.text("e")), lowered(exponent, -(3 + exponent.down))); },
  op_det: (p) => named(p, "det"), op_trace: (p) => named(p, "tr"), op_normalize: (p) => named(p, "normalize"),
  op_norm: (p) => { const b = p.in("A"), up = Math.max(b.up, 12), down = Math.max(b.down, 12), bars = `m 2 ${-up} v ${up + down} m 4 ${-up - down} v ${up + down}`; return row(p.known(p.sign(8, up, down, bars)), b, p.sign(8, up, down, bars)); },
  // the names they have in Julia
  op_eigenvalues: (p) => under(named(p, "eigvals"), p.word("ORDER")), op_eigenvectors: (p) => under(named(p, "eigvecs"), stacked(p.word("ORDER"), p.word("SCALE"))), op_singularvalues: (p) => under(named(p, "svdvals"), p.word("SORT")), op_diagonal: (p) => named(p, "diagm"),
  op_leftsingular: (p) => under(row(named(p, "svd"), p.text(".U")), p.word("SORT")), op_rightsingular: (p) => under(row(named(p, "svd"), p.text(".V")), p.word("SORT")),
  op_real: (p) => named(p, "real"), op_imag: (p) => named(p, "imag"), op_angle: (p) => under(named(p, "angle"), p.word("RANGE")),
  // |A| of a matrix would be read as its determinant: with a dot, as everywhere where it is one number after the other
  op_modulus: (p) => (many(p.value("A")) ? named(p, "abs.") : between(p, p.in("A"), false, false)),
  op_conj: (p) => { const b = p.in("A"), bar = p.known({ w: b.w, up: b.up + 4, down: 0, put: () => {} }); return { w: b.w, up: b.up + 4, down: b.down, put: (x, axis) => { b.put(x, axis); bar.put(x, axis); p.line(`M ${x + 2} ${axis - b.up - 2} h ${b.w - 4}`); } }; },
  op_reshape: (p) => under(named(p, "reshape"), stacked(p.list(SIZE, "×", (q) => p.in(q)), p.word("FILL"))),
  op_sqrt: (p) => (many(p.value("A")) ? named(p, "sqrt.") : root(p, p.in("A"), null)),
  op_root: (p) => (many(p.value("A")) ? under(named(p, "nthroot."), p.in("B")) : root(p, p.in("A"), p.in("B"))),
  op_abs: (p) => (many(p.value("A")) ? named(p, "abs.") : between(p, p.in("A"), false, false)),
  // * and .* as in Julia: the one is of matrices, the other place by place
  op_matmul: (p) => row(p.in("A"), p.known(spaced(p.text("∗")), 3), p.in("B")),
  op_dot: (p) => { const a = p.in("A"), b = p.in("B"), up = Math.max(a.up, b.up, 12), down = Math.max(a.down, b.down, 12), end = (x: number): string => `m ${x > 0 ? 2 : 8} ${-up} l ${6 * x} ${(up + down) / 2} l ${-6 * x} ${(up + down) / 2}`; return row(p.sign(10, up, down, end(-1)), a, p.known(p.sign(8, up, down, `m 4 ${-up} v ${up + down}`), 4), b, under(p.sign(10, up, down, end(1)), p.word("LEFT"))); },
  op_cross: (p) => row(p.in("A"), p.known(spaced(p.text("×")), 3), p.in("B")),
  op_cross2: (p) => row(p.in("A"), p.known(spaced(row(p.text("×"), lowered(p.text("2", true), 8))), 3), p.in("B")),
  // the one matrix of both, and all products with the axes one after the other: ⊗ and ∘ as in Kolda and Bader 2009. The x of a x = b as in Julia
  op_kron: (p) => row(p.in("A"), p.known(spaced(p.text("⊗")), 3), p.in("B")),
  op_outer: (p) => row(p.in("A"), p.known(spaced(p.text("∘")), 3), under(p.in("B"), p.word("RIGHT"))),
  op_linearsolve: (p) => row(p.in("A"), p.known(spaced(p.text("\\")), 3), p.in("B")),
  // one place: M[i, j], as in Julia; and a copy with something else there
  op_at: (p) => row(p.in("A"), p.text("["), p.list(INDEX_AT, ","), p.text("]")),
  op_with: (p) => row(p.in("A"), p.text("["), p.list(INDEX_AT, ","), p.text("]"), spaced(p.text("←")), p.in("VALUE")),
  // tables that are worked out: what is in every place, and lower how long the axes are
  op_filled: (p) => under(squared(p, p.in("VALUE")), p.list(SIZE, "×", (q) => p.in(q))),
  op_randomtable: (p) => under(p.word("FN"), p.list(SIZE, "×")),
  op_tabulate: (p) => under(squared(p, p.in("EACH")), p.list(SIZE, ",", (q) => row(p.word(AXIS_NAME + q.slice(SIZE.length)), p.text("<", true), p.in(q)))),
  op_complexpolar: (p) => row(p.in("A"), spaced(p.text("∠")), under(p.in("B"), p.word("ANGLE"))),
  op_realharmonic: (p) => harmonic(p, "A", "B", "C", "D"), op_complexharmonic: (p) => harmonic(p, "A", "B", "C", "D"), op_spinharmonic: (p) => row(lowered(p.in("A"), 8), harmonic(p, "B", "C", "D", "E", "EDTH")),
  op_polyroots: (p) => under(named(p, "roots"), stacked(p.word("COEFFICIENTS"), p.word("ORDER"))),
  op_floor: (p) => (many(p.value("A")) ? named(p, "floor.") : between(p, p.in("A"), true, false)),
  op_ceil: (p) => (many(p.value("A")) ? named(p, "ceil.") : between(p, p.in("A"), false, true)),
  op_log: (p) => { const base = p.in("A"); return row(p.known(p.text("log")), closer(lowered(base, base.up - 1), 2), p.in("B")); },
  op_sum: series(SUM, 26), op_product: series(PRODUCT, 28),
  op_integral: (p) => row(upAndDown(p.known(p.sign(20, 28, 28, INTEGRAL)), p.in("TO"), p.in("FROM")), p.in("EACH"), p.text("d"), p.word("INDEX")),
  op_derivative: (p) => { const at = p.in("AT"), each = p.in("EACH"), h = Math.max(24, each.up), low = Math.max(24, each.down); return row(over(p, p.text("d"), row(p.text("d"), p.word("INDEX"))), each, p.sign(4, h, low, `m 2 ${-h} v ${h + low}`), lowered(row(p.text(`${p.letter("INDEX")} =`.trim(), true), at), Math.max(at.up, 10))); },
};
/** Y with the order over the degree, of two angles, and what it goes by small after that. */
function harmonic(p: Parts, l: string, m: string, theta: string, phi: string, ...more: string[]): Box {
  return under(row(upAndDown(p.known(p.text("Y")), p.in(m), p.in(l)), brackets(p, row(p.in(theta), p.text(","), p.in(phi)))), row(...["ANGLE", "NORM", "PHASE", ...more].map((q) => p.word(q))));
}
/** With something small at its upper right. */
function raised(p: Parts, mark: string): Box { const base = p.in("A"), high = p.known(p.text(mark, true), 3); return row(base, lowered(high, -Math.max(6, base.up - 8))); }
/** Behind an upright word. */
const named = (p: Parts, word: string): Box => row(p.known(p.text(word)), closer(p.in("A"), -3));
/** Between two square brackets. */
function squared(p: Parts, b: Box): Box {
  const w = b.w + 14, up = Math.max(12, b.up), down = Math.max(12, b.down), side = (x: number, axis: number, turn: number): string => `M ${x + turn} ${axis - up} h ${-turn} v ${up + down} h ${turn}`;
  return { w, up: up + 1, down: down + 1, put: (x, axis) => { b.put(x + 7, axis); p.line(side(x + 3, axis, 4)); p.line(side(x + w - 3, axis, -4)); } };
}
/** Lower, at its right. */
const under = (b: Box, low: Box): Box => row(b, lowered(low, Math.max(6, b.down)));
/** One below the other, both from the same edge. */
const stacked = (top: Box, low: Box): Box => ({ w: Math.max(top.w, low.w), up: top.up, down: top.down + low.up + low.down, put: (x, axis) => { top.put(x, axis); low.put(x, axis + top.down + low.up); } });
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
  if (b.type !== FORMULA && info.outputConnection && info.inputRows.length === 1 && !b.statementInputCount) {
    const p = new Parts(info, !!(at & SCRIPT), b.type === "op_sum" || b.type === "op_product"), plain = (b.type === TABLE ? () => p.table(b as Table, info) : WRITTEN[b.type] ?? ((q: Parts) => q.all()))(p), box = at & BRACKETS ? brackets(p, plain) : plain, edge = info.inputRows[0]!.elements.some((e) => Types.isInlineInput(e)) ? EDGE : 0, up = box.up + edge, down = box.down + edge, w = Math.max(LEAST, box.w + 2 * edge);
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
  if (b.type === FORMULA) narrow(info);
  if (info.outputConnection) finish(info, info.height + more, first ?? info.height / 2);
  return null;
}
