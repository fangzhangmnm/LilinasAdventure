// Blocks a person makes: what a definition says, and who refers to it. Pure: no Blockly, no page.
// The definition is the only place where the words, the parameters and "all at once" are written. A call knows the
// definition by id, a piece of a parameter knows the parameter by id; names are looked up when they are shown.
// created 2026-12-26 by Claude Code
import type { BlockState } from "./project.ts";

export const DEFINITION = "procedures_definition";
export const CALL = "procedures_call";
/** "Run and exit": the custom block takes the place of whatever this stands in, so nothing is under it and nothing is come back to. */
export const TAIL_CALL = "procedures_tailcall";
/** "Do": a custom block written where it is used. It says what it is called and what it knows by name, what those are to begin with stands
    in its sockets, and the blocks are in its mouth. It changes nothing for them: an exit in it exits whatever it stands in. */
export const DO = "procedures_do";
export const MOUTH = "DO";
/** Both of them name a definition and hand things over to it. */
export const isCall = (type: string): boolean => type === CALL || type === TAIL_CALL;
/** "value": a number or words. "boolean": true or false. */
export type ParamKind = "value" | "boolean";
/** The block that gives what a parameter was called with. */
export const PARAM_BLOCK: Readonly<Record<ParamKind, string>> = { value: "argument_reporter_string_number", boolean: "argument_reporter_boolean" };
export const isParamBlock = (type: string): boolean => type === PARAM_BLOCK.value || type === PARAM_BLOCK.boolean;
/** Sockets of a call are called this and then the id of the parameter. */
export const ARG = "ARG_";

export interface Param { param: string; name: string; kind: ParamKind }
export type Part = { text: string } | Param;
export interface Procedure {
  id: string;
  /** What is written on the block, in order. */
  parts: Part[];
  /** Run without refreshing the screen: loops inside do not wait for the next frame. */
  warp: boolean;
}
export const isParam = (p: Part): p is Param => "param" in p;
export const paramsOf = (p: { parts: readonly Part[] }): Param[] => p.parts.filter(isParam);

const obj = (v: unknown): Record<string, unknown> | null => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const word = (v: unknown): v is string => typeof v === "string" && v !== "";
/** Which definition a call, of either kind, is about. */
export const calledBy = (b: BlockState): string => String(obj(b.extraState)?.procedure ?? "");
/** Which parameter a piece stands for. */
export const paramOf = (b: BlockState): string => String(obj(b.extraState)?.param ?? "");

const bad = (why: string): never => { throw new Error(`a custom block ${why}`); };
function readParts(list: unknown): Part[] {
  if (!Array.isArray(list)) return bad("is broken");
  const parts = list.map((q): Part => {
    const p = obj(q);
    if (!p) return bad("is broken");
    if (p.param === undefined) return typeof p.text === "string" ? { text: p.text } : bad("has a label that is not text");
    if (!word(p.param) || !word(p.name) || (p.kind !== "value" && p.kind !== "boolean")) return bad("has a broken parameter");
    return { param: p.param, name: p.name, kind: p.kind };
  });
  const ids = parts.filter(isParam).map((p) => p.param);
  if (new Set(ids).size !== ids.length) bad("has two parameters with the same id");
  return parts;
}
/** What a definition block says, or an error with the reason. */
export function readProcedure(b: BlockState): Procedure {
  const s = obj(b.extraState);
  if (!s || !word(s.id) || typeof s.warp !== "boolean") return bad("is broken");
  const parts = readParts(s.parts);
  if (!parts.length) bad("has nothing written on it");
  return { id: s.id, parts, warp: s.warp };
}
/** What a "do" says: it may well say nothing. */
export const readDo = (b: BlockState): Part[] => readParts(obj(b.extraState)?.parts);

/** All blocks of one sprite: definitions, calls and pieces that can be read and fit each other. A call whose definition is not here is fine: it does nothing. */
export function checkProcedures(blocks: BlockState[]): void {
  const defined = new Map<string, Procedure>();
  for (const b of blocks) if (b.type === DEFINITION) {
    const p = readProcedure(b);
    if (defined.has(p.id)) throw new Error("two custom blocks have the same id");
    defined.set(p.id, p);
  }
  for (const b of blocks) {
    if (isParamBlock(b.type) && !word(obj(b.extraState)?.param)) throw new Error(`a ${b.type} does not say which parameter`);
    if (b.type === DO) {
      const known = new Set([MOUTH, ...paramsOf({ parts: readDo(b) }).map((q) => ARG + q.param)]);
      for (const name of Object.keys(b.inputs ?? {})) if (!known.has(name)) throw new Error(`a "do" has a socket it does not speak of: ${name}`);
    }
    if (!isCall(b.type)) continue;
    if (!word(obj(b.extraState)?.procedure)) throw new Error("a call does not say which custom block");
    const p = defined.get(calledBy(b)), known = p && new Set(paramsOf(p).map((q) => ARG + q.param));
    for (const name of Object.keys(b.inputs ?? {})) if (!name.startsWith(ARG) || (known && !known.has(name))) throw new Error(`a call has a socket its custom block does not have: ${name}`);
  }
}

/** For copies, in place: a copied definition is a custom block of its own, and what a copied "do" knows by name is its own, and what is copied along with it goes with the new one. */
export function renewProcedures(blocks: BlockState[]): void {
  const fresh = new Map<string, string>(), renew = (id: string): string => { const to = crypto.randomUUID(); fresh.set(id, to); return to; };
  const own = (parts: Part[]): Part[] => parts.map((q) => (isParam(q) ? { ...q, param: renew(q.param) } : q));
  for (const b of blocks) {
    if (b.type === DEFINITION) { const p = readProcedure(b); b.extraState = { ...p, id: renew(p.id), parts: own(p.parts) }; }
    if (b.type === DO) b.extraState = { ...(b.extraState as object), parts: own(readDo(b)) };
  }
  if (!fresh.size) return;
  const to = (k: string): string => (k.startsWith(ARG) ? ARG + (fresh.get(k.slice(ARG.length)) ?? k.slice(ARG.length)) : k);
  for (const b of blocks) {
    if (isParamBlock(b.type) && fresh.has(paramOf(b))) b.extraState = { param: fresh.get(paramOf(b)) };
    const called = isCall(b.type) ? fresh.get(calledBy(b)) : undefined;
    if (b.type !== DO && called === undefined) continue;
    const { breaks } = b.extraState as { breaks?: string[] };
    b.extraState = { ...(b.extraState as object), ...(called === undefined ? {} : { procedure: called }), ...(breaks ? { breaks: breaks.map(to) } : {}) };
    if (b.inputs) b.inputs = Object.fromEntries(Object.entries(b.inputs).map(([k, v]) => [to(k), v]));
  }
}
