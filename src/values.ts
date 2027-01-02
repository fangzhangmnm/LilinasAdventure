// What a value can be: a number, words, yes or no, as in Scratch; many numbers at once or a complex one, which is reckoned with in tensor/; a sprite or a custom block, which are only pointed at; a picture; and lists and dictionaries of these. And reading a number out of one.
// created 2026-12-26 by Claude Code
import { type DictValue, type Key, type Pair, atKey, isDict, isKey } from "./dictionary.ts";
import { numberText, shortText } from "./number-text.ts";
import { isApprox } from "./numeric.ts";
import { T } from "./strings.ts";
import type { Dots } from "./table-picture.ts";
import { type Complex, type Nested, type Scalar, type Tensor, complex, isApprox as manyApprox, isComplex, isEqual as same, isTensor, rows, shapeOf } from "./tensor/index.ts";

/** A complex number, or numbers along axes: a vector, a matrix. Plain numbers are never one of these. */
export type Many = Tensor | Complex;
/** One certain sprite, scene, clone or the app, whatever it is called and wherever it is. This is not that one, and has nothing of it: only the interpreter finds it (vm.ts), and holding this holds nothing by itself.
    So it can go to the page and into a file. `actor`: the id of that one alone; a sprite that is no clone has the one it has in the project. `of`: the sprite it is or was cloned from, for what it is called.
    `lost`: that one is not there: it was a clone, and clones are not in the file. Two that are lost are still told apart. */
export interface Actor { readonly actor: string; readonly of: string; readonly lost?: true }
/** The definition is looked up when called. The instance was chosen when the action was handed over. */
export interface Action { readonly action: string; readonly receiver: Actor }
/** A picture: to be looked at, worn and handed on. It is not reckoned with: that is what a table of its pixels is for, and nothing goes from one to the other by itself. It never changes.
    `picture`: which one it is, a GUID. Pixelated, and how many units of the stage a pixel is, as of a costume. `dots`: to the last pixel. Null only while it is on its way: just read from a
    file and not decoded (runtime.load), or told to a page that has it already (game-talk.ts).
    `as`: what somebody wants it written as, in a file or to be sent, `quality` from 0 to 100; without it that goes by what it is (pictures.ts).
    `image`: as it stands in the file it came from. It is written like that again, so that it loses something once and not each time. */
export interface PictureValue { readonly picture: string; readonly pixelated: boolean; readonly unitsPerPixel: number; readonly dots: Dots | null; readonly as?: Kind; readonly image?: string }
export type Kind = { readonly format: "png" } | { readonly format: "webp" | "jpeg"; readonly quality: number };
/** A value that can stand alone or be one item. Pictures and tensors are each one item. */
export type ItemValue = number | string | boolean | Many | Actor | Action | PictureValue;
/** Things one after the other, each of them whatever it is: numbers in there are numbers and no vector. No list is in a list. It is a value: two variables never have a part in the same one, and whoever
    changes what is in one of them (vm.ts) changes nothing for the other. The sprites in it are not copied with it, they are only pointed at. */
export interface ListValue { readonly items: readonly ItemValue[] }
export type Value = ItemValue | ListValue | DictValue;
export const isCollection = (v: Value): v is ListValue | DictValue => isList(v) || isDict(v);

/** Also works before the tensor prototypes in a message have been restored. */
export const isList = (v: Value): v is ListValue => typeof v === "object" && v !== null && "items" in v;

/** Runtime values only. A tensor that just crossed a thread is plain data until revived().
    A complex table has axes too, even when every imaginary part is zero. */
export function classify(v: Value) {
  if (typeof v === "number") return { kind: "number", value: v } as const;
  if (typeof v === "string") return { kind: "text", value: v } as const;
  if (typeof v === "boolean") return { kind: "boolean", value: v } as const;
  if (isDict(v)) return { kind: "dict", value: v } as const;
  if (isList(v)) return { kind: "list", value: v } as const;
  if (isTensor(v)) return { kind: "tensor", value: v } as const;
  if (isComplex(v)) return typeof v.re === "number"
    ? { kind: "complex", value: v as Complex<number> } as const
    : { kind: "tensor", value: v as Complex<Tensor> } as const;
  if (typeof v === "object" && v !== null) {
    if ("actor" in v) return { kind: "actor", value: v } as const;
    if ("action" in v) return { kind: "action", value: v } as const;
    if ("picture" in v) return { kind: "picture", value: v } as const;
  }
  v satisfies never; // Adding a member to Value must add its case here.
  return { kind: "unknown", value: v } as const;
}

type Classified = ReturnType<typeof classify>;
export const isActor = (v: Value): v is Actor => classify(v).kind === "actor";
export const isAction = (v: Value): v is Action => classify(v).kind === "action";
/** The one actor reference carried by a single value, including a bound action. */
export function actorIn(item: ItemValue): Actor | undefined {
  const { kind, value } = classify(item);
  return kind === "actor" ? value : kind === "action" ? value.receiver : undefined;
}
export const isPicture = (v: Value): v is PictureValue => classify(v).kind === "picture";
export function isMany(v: Value): v is Many {
  const { kind } = classify(v);
  return kind === "complex" || kind === "tensor";
}
/** It has axes, so it does not go where one number is asked for. */
export const hasAxes = (v: Value): v is Tensor | Complex<Tensor> => classify(v).kind === "tensor";
/** Visit each occurrence in order, without copying the collection or its items. */
export function visitIn(v: Value, visit: (one: ItemValue) => void): void {
  if (isList(v)) { for (const item of v.items) visit(item); }
  else if (isDict(v)) { for (const [key, value] of v.pairs) { visit(key); visit(value); } }
  else visit(v);
}

/** Transform every occurrence. A representation such as the project file supplies both constructors. */
function pair(key: ItemValue, value: ItemValue): Pair {
  if (!isKey(key)) throw new TypeError("a dictionary key changed kind");
  return [key, value];
}
export function mapIn<T, P, L, D>(v: Value, run: (one: ItemValue) => T, entry: (key: T, value: T) => P, list: (items: T[]) => L, dict: (pairs: P[]) => D): T | L | D {
  if (isDict(v)) return dict(v.pairs.map(([key, x]) => entry(run(key), run(x))));
  if (isList(v)) return list(v.items.map((item) => run(item)));
  return run(v);
}
export function eachIn(v: Value, run: (one: ItemValue) => ItemValue): Value {
  return mapIn(v, run, pair, (items) => ({ items }), (pairs) => ({ pairs }));
}

/** Start all the work together and keep the original order, whatever finishes first. */
export async function eachInAsync(v: Value, run: (one: ItemValue) => ItemValue | Promise<ItemValue>): Promise<Value> {
  return mapIn(v, run, async (k, x) => pair(...await Promise.all([k, x])),
    async (items) => ({ items: await Promise.all(items) }), async (pairs) => ({ pairs: await Promise.all(pairs) }));
}
/** What is written on that custom block right now; undefined: there is none any more. Whoever has the definitions says so. */
export const actions = { nameOf: (_action: string): string | undefined => undefined };
/** What that sprite is called right now; undefined: it is not in the project any more. Whoever has the project says so. */
export const actors = { nameOf: (of: string): string | undefined => of };
const actorText = ({ actor, of, lost }: Actor): string => { const name = actors.nameOf(of) ?? T.actorNameless; return actor === of ? name : lost ? T.actorLost(name) : T.actorClone(name); };

/** `write`: how each of the two parts is written. */
const complexText = (z: Complex<number>, write: (n: number) => string): string => {
  const b = write(z.im), i = b === "1" ? "i" : b === "-1" ? "-i" : /^-?[\d.]/.test(b) ? `${b}i` : `(${b})i`;
  return z.re === 0 && z.im !== 0 ? i : `${write(z.re)}${i.startsWith("-") ? "" : "+"}${i}`;
};
/** One of many as it stands in its place: that all of them are complex is said elsewhere. */
export const elementText = (x: Scalar): string => (typeof x === "number" ? numberText(x) : x.im === 0 ? numberText(x.re) : complexText(x, numberText));
/** Where there is little room for it. */
export const shortElement = (x: Scalar): string => (typeof x === "number" ? shortText(x) : x.im === 0 ? shortText(x.re) : complexText(x, shortText));
/** As it can be typed again, to the last digit. */
export const typedElement = (x: Scalar): string => (typeof x === "number" ? String(x) : complexText(x, String));
/** All its digits, to be read. */
export const exactElement = (x: Scalar): string => typedElement(typeof x !== "number" && x.im === 0 ? x.re : x);
export const sizeText = (shape: readonly number[]): string => shape.join(" × ");
const nestedText = (x: Nested): string => (Array.isArray(x) ? `[${x.map(nestedText).join(", ")}]` : elementText(x as Scalar));
/** Where there is room for a few letters only. */
export function glance(v: Value): string {
  const item = classify(v);
  if (item.kind === "dict") return item.value.pairs.length > 4 ? T.dictText(item.value.pairs.length) : dictText(item.value, glance);
  if (item.kind === "list") return item.value.items.length > 4 ? T.listText(item.value.items.length) : `[${item.value.items.map(glance).join(", ")}]`;
  if (item.kind === "tensor") {
    const shape = shapeOf(item.value);
    if (shape.reduce((n, d) => n * d, 1) > 4) return `[${sizeText(shape)}]`;
  }
  return written(item);
}

/** The width first, as of any picture; of a table the rows are first. */
const sizeAcross = ({ width, height }: Dots): string => sizeText([width, height]);
/** What it says when it is said, or put into text. */
export const keyText = (key: Key): string => typeof key === "string" ? JSON.stringify(key) : textOf(key);
export const pairText = ([key, value]: Pair, show = glance): string => `${keyText(key)} → ${show(value)}`;
const dictText = ({ pairs }: DictValue, show: (v: Value) => string): string => pairs.length ? pairs.map((pair) => pairText(pair, show)).join(", ") : T.dictText(0);
export const textOf = (v: Value): string => written(classify(v));
function written({ kind, value }: Classified): string {
  switch (kind) {
    case "number": return numberText(value);
    case "text": case "boolean": case "unknown": return String(value);
    case "complex": return complexText(value, numberText);
    case "tensor": return nestedText(rows(value));
    case "dict": return dictText(value, textOf);
    case "list": return `[${value.items.map(textOf).join(", ")}]`;
    case "actor": return actorText(value);
    case "action": {
      const name = actions.nameOf(value.action) ?? T.actionNameless;
      return value.receiver.lost ? `${name} · ${actorText(value.receiver)}` : name;
    }
    case "picture": return T.pictureText(value.dots && sizeAcross(value.dots));
  }
}
/** Where in a text another one begins, in letters (code points), the first being 1; 0: nowhere. Capitals matter, and nothing at all is at the very beginning: as in Python. */
export const findText = (text: string, what: string): number => { const at = text.indexOf(what); return at < 0 ? 0 : [...text.slice(0, at)].length + 1; };
/** How many times it is in there, none of them overlapping, and the text with something else in all those places. By letters where there is nothing to look for, as Python does. */
const between = (text: string, what: string): string[] => (what === "" ? ["", ...text, ""] : text.split(what));
export const countText = (text: string, what: string): number => between(text, what).length - 1;
export const replaceText = (text: string, what: string, by: string): string => between(text, what).join(by);

/** The number this stands for, or null when it is no number at all but words, or more than one real number. NaN is what a calculation came to, and stays that. */
export function readNumber(v: Value): number | null {
  const { kind, value } = classify(v);
  if (kind === "boolean") return Number(value);
  if (kind === "number") return value;
  if (kind !== "text") return null;
  const n = value.trim() === "" ? NaN : Number(value);
  return Number.isNaN(n) ? null : n;
}

const FRACTION = /^\s*(-?\d+(?:\.\d+)?|-?\.\d+)\s*[/／]\s*(\d+(?:\.\d+)?|\.\d+)\s*$/;
/** A number may be typed as a fraction, 7/7 or -1/10: it stays on the block as typed. Null when this is not one. */
export function readFraction(typed: string): { text: string; value: number } | null {
  const m = FRACTION.exec(typed);
  return m && Number(m[2]) !== 0 ? { text: `${m[1]}/${m[2]}`, value: Number(m[1]) / Number(m[2]) } : null;
}

const N = "(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?", COMPLEX = new RegExp(`^(?:([+-]?${N})(?=[+-]))?([+-]?)(${N})?i$`);
/** A complex number as it is typed: i, -i, 2i, 1+2i. Null when this is not one; without an i it is an ordinary number. */
export function readComplex(typed: string): { text: string; value: Complex<number> } | null {
  const text = typed.replace(/\s+/g, "").replace(/[−–]/g, "-").replace(/＋/g, "+"), m = COMPLEX.exec(text);
  return m && { text, value: complex(Number(m[1] ?? 0), Number(`${m[2] ?? ""}${m[3] ?? 1}`)) };
}

/** What somebody typed where only a number goes, as the block keeps it: a fraction and a complex number stay as they were typed. Null when it is none. */
export const typedNumber = (typed: string): number | string | null => { const kept = readFraction(typed) ?? readComplex(typed), n = kept ? null : readNumber(typed); return kept ? kept.text : n !== null && Number.isFinite(n) ? n : null; };

/** What a block with a number typed into it is worth. */
export const writtenNumber = (kept: unknown): Scalar => (typeof kept === "number" ? kept : (readFraction(String(kept)) ?? readComplex(String(kept)))?.value ?? (Number(kept) || 0));

const LITERAL = /^\s*-?(?:(?:0|[1-9]\d*)(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?\s*$/;
/** What somebody typed where numbers and words both go: 50 and 7/7 are numbers, 007 and the rest are words. What a block hands over is what it is, and does
    not come through here. */
export const readTyped = (typed: string): Value => readFraction(typed)?.value ?? (LITERAL.test(typed) && Number.isFinite(Number(typed)) ? Number(typed) : typed);

/** What the player typed: a number when it is one, as of readTyped(), so that it can be compared with one. 1/2 stays as it is, it may be a day, and so does a whole number with more digits than are kept. */
export const readAnswer = (typed: string): Value => { const n = LITERAL.test(typed) ? Number(typed) : NaN; return Number.isFinite(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER ? n : typed; };

/** To the last pixel, and shown alike. */
function samePicture(a: PictureValue, b: PictureValue): boolean {
  if (a.picture === b.picture) return true;
  if (a.pixelated !== b.pixelated || a.unitsPerPixel !== b.unitsPerPixel) return false;
  // Project files keep encoded images until the page decodes them.
  if (!a.dots || !b.dots) return a.image !== undefined && a.image === b.image;
  const x = a.dots, y = b.dots;
  return x.width === y.width && x.height === y.height && x.data.every((c, i) => c === y.data[i]);
}
const sameList = (a: ListValue, b: ListValue): boolean => a.items.length === b.items.length && a.items.every((x, i) => isEqual(x, b.items[i]!));
/** Sprites are equal when they are the same one, actions too, pictures when they look the same, lists when they are as long and have equal things in the same places, and to nothing else.
    As == in Julia: words are never a number, capitals count, true is 1 and false is 0, NaN is not even itself. Of many numbers the
    shape has to be the same as well, and nothing is stretched for it. */
export function isEqual(a: Value, b: Value): boolean {
  const left = classify(a), right = classify(b);
  switch (left.kind) {
    case "dict": return right.kind === "dict" && left.value.pairs.length === right.value.pairs.length && left.value.pairs.every(([key, value]) => {
      const other = atKey(right.value, key);
      return other !== undefined && isEqual(value, other);
    });
    case "list": return right.kind === "list" && sameList(left.value, right.value);
    case "actor": return right.kind === "actor" && left.value.actor === right.value.actor;
    case "action": return right.kind === "action" && left.value.action === right.value.action && left.value.receiver.actor === right.value.receiver.actor;
    case "picture": return right.kind === "picture" && samePicture(left.value, right.value);
    case "text": return left.value === b;
    default: return equalNumbers(left, right, false) ?? false;
  }
}

/** For comparisons only. Even words that would read as a number stay words. */
function numeric({ kind, value }: Classified): number | Many | null {
  switch (kind) {
    case "boolean": return Number(value);
    case "number": case "complex": case "tensor": return value;
    default: return null;
  }
}

function equalNumbers(left: Classified, right: Classified, approx: boolean): boolean | null {
  const x = numeric(left), y = numeric(right);
  if (x === null || y === null) return null;
  if (typeof x === "number" && typeof y === "number") return approx ? isApprox(x, y) : x === y;
  return approx ? manyApprox(x, y) : same(x, y);
}

/** As < and > in Julia: below 0 when a goes first, above 0 when b does. Words go letter by letter by code point, so capitals come before small letters and
    "10" before "9". NaN when one of them is NaN: then none goes first. Null when the two cannot be put in order. */
export const order = (a: Value, b: Value): number | null => ordered(classify(a), classify(b));
function ordered(a: Classified, b: Classified): number | null {
  if (a.kind === "text" && b.kind === "text") {
    const p = [...a.value], q = [...b.value], i = p.findIndex((c, k) => c !== q[k]);
    return i < 0 ? p.length - q.length : i >= q.length ? 1 : p[i]!.codePointAt(0)! - q[i]!.codePointAt(0)!;
  }
  const x = numeric(a), y = numeric(b);
  if (typeof x !== "number" || typeof y !== "number") return null;
  return x === y ? 0 : x < y ? -1 : x > y ? 1 : NaN;
}

export type Comparison = "approx" | ((order: number) => boolean);
/** The result, or why the comparison counts as false. Only the two values already read can affect the answer. */
export function compare(a: Value, b: Value, test: Comparison): boolean | string {
  const left = classify(a), right = classify(b);
  if (test === "approx") {
    const answer = equalNumbers(left, right, true);
    if (answer !== null) return answer;
  } else {
    const c = ordered(left, right);
    if (c !== null) return test(c);
  }
  // Keep the same priority whichever side a value is on.
  const has = (kind: Classified["kind"]) => left.kind === kind || right.kind === kind;
  if (has("dict")) return T.warnDictOrder;
  if (has("list")) return T.warnListOrder;
  if (has("actor")) return T.warnActorOrder;
  if (has("action")) return T.warnActionOrder;
  if (has("picture")) return T.warnPictureOrder;
  if (test === "approx") return T.warnNoApprox;
  return has("complex") || has("tensor") ? T.warnManyOrder : T.warnNoOrder;
}
/** Rows of numbers as a spreadsheet, a program or this app writes them. Null where one of them is none, and which. */
export function readRows(text: string): { rows: (number | string)[][] } | { odd: string } {
  const plain = text.trim().replace(/\r/g, ""), lines = plain.startsWith("[") ? plain.replace(/^\[|\]$/g, "").split(/\]\s*[,;\n]?\s*\[|;|\n/) : plain.split(/\n|;/), rows: (number | string)[][] = [];
  for (const line of lines) {
    const bare = line.replace(/[[\]]/g, "").replace(/^ +| +$/g, "");
    if (!bare.trim() && !bare.includes("\t")) continue;
    const cells = /\t/.test(bare) ? bare.split("\t") : /,/.test(bare) ? bare.replace(/,\s*$/, "").split(",") : bare.split(/\s+/), row: (number | string)[] = [];
    for (const c of cells) { const n = c.trim() ? typedNumber(c) : ""; if (n === null) return { odd: c.trim() }; row.push(n); }
    rows.push(row);
  }
  return { rows };
}
