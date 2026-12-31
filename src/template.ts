// Text with holes, written like Python's str.format: {name}, {} , {name:.1f}, {{ and }} for the braces themselves.
// Only a small part of Python's format spec is taken over; anything else is refused while it is being written.
// created 2026-12-26 by Claude Code
import { T } from "./strings.ts";
import { numberText } from "./number-text.ts";
import { type Value, readNumber, textOf } from "./values.ts";

export interface Spec { fill: string; align: "<" | ">" | "^" | null; sign: "+" | " " | "-"; width: number; comma: boolean; digits: number | null; kind: "f" | "%" | null; numeric: boolean }
export type Piece = string | { slot: string; spec: Spec | null };
export interface Template { pieces: Piece[]; /** One per name, in the order they first come up. A nameless hole is called #1, #2, ... */ slots: string[] }
export class TemplateError extends Error {}

const SPEC = /^(?:(.)?([<>^]))?([+\- ])?(0)?(\d{1,3})?(,)?(?:\.(\d{1,2}))?([f%])?$/su;
function readSpec(text: string): Spec | null {
  if (text === "") return null;
  const m = SPEC.exec(text);
  if (!m) throw new TemplateError(T.template.spec(text));
  const [, fill, align, sign, zero, width, comma, digits, kind] = m;
  if (digits !== undefined && !kind) throw new TemplateError(T.template.digits(text));
  if (Number(digits ?? 0) > 20) throw new TemplateError(T.template.spec(text));
  return {
    fill: fill ?? (zero && !align ? "0" : " "), align: (align as Spec["align"]) ?? null, sign: (sign as Spec["sign"]) ?? "-", width: Number(width ?? 0),
    comma: !!comma, digits: digits === undefined ? null : Number(digits), kind: (kind as Spec["kind"]) ?? null, numeric: !!(sign || zero || comma || kind),
  };
}

/** One character, or one whole hole, and where it stands in what was written: `{{` is one character that takes two places. */
export type Mark = { from: number; to: number } & ({ char: string } | { slot: string; spec: Spec | null; /** As written, with its colon. */ format: string });

export function readMarks(text: string): Mark[] {
  const marks: Mark[] = [];
  let nameless = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (c !== "{" && c !== "}") { marks.push({ from: i, to: i + 1, char: c }); continue; }
    if (text[i + 1] === c) { marks.push({ from: i, to: i + 2, char: c }); i++; continue; }
    if (c === "}") throw new TemplateError(T.template.stray);
    const end = text.indexOf("}", i), inside = text.slice(i + 1, end < 0 ? undefined : end);
    if (end < 0 || inside.includes("{")) throw new TemplateError(T.template.open);
    const colon = inside.indexOf(":"), name = (colon < 0 ? inside : inside.slice(0, colon)).trim();
    if (/[.[\]!#]/.test(name)) throw new TemplateError(T.template.name(name));
    const slot = name || `#${++nameless}`;
    const format = colon < 0 ? "" : inside.slice(colon);
    marks.push({ from: i, to: end + 1, slot, spec: readSpec(format.slice(1)), format });
    i = end;
  }
  return marks;
}

export function readTemplate(text: string): Template {
  const pieces: Piece[] = [], slots: string[] = [];
  for (const m of readMarks(text)) {
    if ("slot" in m) {
      if (!slots.includes(m.slot)) slots.push(m.slot);
      pieces.push({ slot: m.slot, spec: m.spec });
    } else if (typeof pieces.at(-1) === "string") pieces[pieces.length - 1] += m.char;
    else pieces.push(m.char);
  }
  return { pieces, slots };
}

/** The text with one more hole at `at`, called after `name` as far as a hole can be. The slot of that name is used when `fits`
    says so; when it is taken by something else the new one is called name2, name3, ... */
export function withHole(text: string, at: number, name: string, fits: (slot: string) => boolean): { text: string; slot: string } {
  const { slots } = readTemplate(text), plain = name.replace(/[{}:.[\]!#\n]/g, "_").trim() || "_";
  let slot = plain;
  for (let n = 2; slots.includes(slot) && !fits(slot); n++) slot = `${plain}${n}`;
  return { text: `${text.slice(0, at)}{${slot}}${text.slice(at)}`, slot };
}

const length = (s: string): number => [...s].length;
function format(v: Value, spec: Spec, notNumber: () => void): string {
  const n = typeof v === "boolean" ? null : readNumber(v);
  let sign = "", body: string;
  if (n === null && !spec.numeric) body = textOf(v);
  else {
    if (n === null && typeof v !== "boolean") notNumber();
    const x = n ?? Number(v === true), size = Math.abs(x);
    const minus = x < 0 || Object.is(x, -0);
    sign = minus ? "-" : spec.sign === "-" ? "" : spec.sign;
    body = !Number.isFinite(x) || !spec.kind ? (spec.comma ? String(size) : numberText(size)) : spec.kind === "f" ? size.toFixed(spec.digits ?? 6) : (size * 100).toFixed(spec.digits ?? 6);
    if (spec.comma) body = body.replace(/^\d+/, (d) => d.replace(/\B(?=(\d{3})+$)/g, ","));
    if (spec.kind === "%") body += "%";
  }
  const gap = spec.width - length(sign + body);
  if (gap <= 0) return sign + body;
  if (spec.fill === "0" && !spec.align && (n !== null || spec.numeric)) return sign + "0".repeat(gap) + body;
  const align = spec.align ?? (n === null && !spec.numeric ? "<" : ">"), left = align === "<" ? 0 : align === ">" ? gap : gap >> 1;
  return spec.fill.repeat(left) + sign + body + spec.fill.repeat(gap - left);
}

/** `notNumber`: a hole that wants a number got words; it is written as 0, like everywhere in Scratch. */
export function fill(t: Template, value: (slot: string) => Value, notNumber: (slot: string, got: Value) => void = () => {}): string {
  const got = new Map(t.slots.map((s) => [s, value(s)]));
  return t.pieces.map((p) => {
    if (typeof p === "string") return p;
    const v = got.get(p.slot)!;
    return p.spec ? format(v, p.spec, () => notNumber(p.slot, v)) : textOf(v);
  }).join("");
}
