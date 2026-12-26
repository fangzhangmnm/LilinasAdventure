// Text with holes, written like Python's str.format: {name}, {} , {name:.1f}, {{ and }} for the braces themselves.
// Only a small part of Python's format spec is taken over; anything else is refused while it is being written.
// created 2026-12-26 by Claude Code
import { T } from "./strings.ts";
import { type Value, readNumber } from "./values.ts";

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

export function readTemplate(text: string): Template {
  const pieces: Piece[] = [], slots: string[] = [];
  let plain = "", nameless = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (c !== "{" && c !== "}") { plain += c; continue; }
    if (text[i + 1] === c) { plain += c; i++; continue; }
    if (c === "}") throw new TemplateError(T.template.stray);
    const end = text.indexOf("}", i), inside = text.slice(i + 1, end < 0 ? undefined : end);
    if (end < 0 || inside.includes("{")) throw new TemplateError(T.template.open);
    const colon = inside.indexOf(":"), name = (colon < 0 ? inside : inside.slice(0, colon)).trim();
    if (/[.[\]!#]/.test(name)) throw new TemplateError(T.template.name(name));
    const slot = name || `#${++nameless}`;
    if (!slots.includes(slot)) slots.push(slot);
    if (plain) pieces.push(plain);
    plain = "";
    pieces.push({ slot, spec: readSpec(colon < 0 ? "" : inside.slice(colon + 1)) });
    i = end;
  }
  if (plain) pieces.push(plain);
  return { pieces, slots };
}

const length = (s: string): number => [...s].length;
function format(v: Value, spec: Spec, notNumber: () => void): string {
  const n = typeof v === "boolean" ? null : readNumber(v);
  let sign = "", body: string;
  if (n === null && !spec.numeric) body = String(v);
  else {
    if (n === null && typeof v !== "boolean") notNumber();
    const x = n ?? Number(v === true), size = Math.abs(x);
    const minus = x < 0 || Object.is(x, -0);
    sign = minus ? "-" : spec.sign === "-" ? "" : spec.sign;
    body = !Number.isFinite(x) || !spec.kind ? String(size) : spec.kind === "f" ? size.toFixed(spec.digits ?? 6) : (size * 100).toFixed(spec.digits ?? 6);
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
    return p.spec ? format(v, p.spec, () => notNumber(p.slot, v)) : String(v);
  }).join("");
}
