// Blocks a person makes: what a definition says, and who refers to it. Pure: no Blockly, no page.
// The definition is the only place where the words, the parameters and "all at once" are written. A call knows the
// definition by id, a piece of a parameter knows the parameter by id; names are looked up when they are shown.
// created 2026-12-26 by Claude Code
import type { BlockState, Variable } from "./project.ts";
import { type Value, classify, readTyped } from "./values.ts";
import { T } from "./strings.ts";

export const DEFINITION = "procedures_definition";
/** A receiver has its own body and shares the command declaration with the other receivers. */
export const RECEIVE = "procedures_receive", TELL = "procedures_tell", CAN = "procedures_can", WHO = "WHO";
/** No condition means the ordinary, strict call. Only the "is" form has a TARGET field. */
export type CommandCondition = "is" | "try";
export interface CommandOptions { condition?: CommandCondition; otherwise?: true }
export const isDeclaration = (type: string): boolean => type === DEFINITION || type === RECEIVE;
export const isDirected = (type: string): boolean => type === TELL || type === CAN;
export const recipient = (): Param => ({ param: WHO, name: T.recipient, kind: "actor" });
export const CALL = "procedures_call";
export const RETURN = "procedures_return";
/** The two blocks that can deliver a row to the stack below them. */
export const hasCallRow = (type: string): boolean => type === CALL || type === TELL;
/** "Jump to" replaces the current call. Its destination returns directly to the caller. */
export const TAIL_CALL = "procedures_tailcall";
/** "Do": a custom block written where it is used. It says what it is called and what it knows by name, what those are to begin with stands
    in its sockets, and the blocks are in its mouth. It changes nothing for them: an exit in it exits whatever it stands in. */
export const DO = "procedures_do";
export const MOUTH = "DO";
/** Both of them name a definition and hand things over to it. */
export const isCall = (type: string): boolean => type === CALL || type === TAIL_CALL;
/** A custom block that is not called but handed over, to be called later by whoever gets it: a value (values.ts Action). It comes off the definition. */
export const ACTION = "procedures_action";
/** All that name a definition. */
export const isUse = (type: string): boolean => isCall(type) || type === ACTION || type === RETURN || isDirected(type);
/** Calls the action in its socket WHICH, whatever that is at that moment, with what stands in WITH and 1, 2 …: the first is for the first parameter and so on. */
export const CALL_ACTION = "procedures_callaction";
export const WHICH = "ACTION", WITH = "WITH_";
/** How many values a CALL_ACTION hands over. */
export const givesOf = (b: BlockState): number => Number(obj(b.extraState)?.gives);
/** Kinds the author can declare on either side of the call. */
export const PORT_TYPES = ["number", "text", "boolean", "actor", "list", "dict"] as const;
export type PortType = (typeof PORT_TYPES)[number];
/** A general input accepts any value. Outputs are always named and typed. */
export type ParamKind = "value" | PortType;
const isPortType = (kind: unknown): kind is PortType => PORT_TYPES.some((k) => k === kind);
/** Values other than booleans share the round parameter reporter. */
const ROUND = "argument_reporter_string_number";
export const PARAM_BLOCK: Readonly<Record<ParamKind, string>> = { value: ROUND, number: ROUND, text: ROUND, actor: ROUND, list: ROUND, dict: ROUND, boolean: "argument_reporter_boolean" };
export const isParamBlock = (type: string): boolean => type === PARAM_BLOCK.value || type === PARAM_BLOCK.boolean;
/** Sockets of a call are called this and then the id of the parameter. */
export const ARG = "ARG_";

/** A read-only local per call site and output field. The call frame supplies the invocation. */
const RESULT = "return:";
export const callOutputId = (site: string, field: string): string => RESULT + JSON.stringify([site, field]);
export const isCallOutput = (index: string): boolean => index.startsWith(RESULT + "[");

/** `default`: what it is called with unless the call says something else. Such a one is a keyword, in the sense of keywords.ts: it is not written on the call, and is in its drawer. */
export interface Param { param: string; name: string; kind: ParamKind; default?: string | boolean }
/** What stands for yes or no in the socket of one that has a default. */
export const TRUTH = "la_truth";
/** What is in the socket of a call as long as it says nothing else. */
export const shadowFor = (v: string | boolean): BlockState => (typeof v === "boolean" ? { type: TRUTH, fields: { IS: String(v) } } : { type: "la_text", fields: { TEXT: v } });
export const isKeyword = (p: Param): boolean => p.default !== undefined;
/** Values that come without names, in the order of the definition: first for those that have to be said, and what is left for the others. */
export const byOrder = (params: readonly Param[]): Param[] => [...params.filter((q) => !isKeyword(q)), ...params.filter(isKeyword)];
export type Part = { text: string } | Param;
export interface Answer extends Param { kind: PortType; default?: never }
export interface Procedure {
  id: string;
  /** What is written on the block, in order. */
  parts: Part[];
  /** Out parameters use the same socket convention as inputs, on a return. */
  outputs?: Answer[];
}
export const isParam = (p: Part): p is Param => "param" in p;
export const paramsOf = (p: { parts: readonly Part[] }): Param[] => p.parts.filter(isParam);

/** A bare socket for actors, collections and a truth value without a default. */
export function editorFor(q: Param): BlockState | undefined {
  if (q.default !== undefined) return shadowFor(q.default);
  return q.kind === "value" || q.kind === "text" || q.kind === "number" ? shadowFor("") : undefined;
}
/** An existing numeric literal also fits the ordinary typing slot. Preserve its exact state on undo. */
export const editorKind = (type?: string): string | undefined => type === "la_number" ? "la_text" : type;

export const fieldsOf = (p: Procedure, type: string): Param[] => type === RETURN ? p.outputs ?? [] : paramsOf(p);
export const usualOf = (q: Param): Value | undefined => typeof q.default === "string" && q.kind !== "text" ? readTyped(q.default) : q.default;
/** A text socket that accepts both numbers and words is parsed only at that socket. */
export const readsNumber = (q: Param): boolean => q.kind === "number" || q.kind === "value";
export type Actual = ReturnType<typeof classify>["kind"] | "missing";
export const portProblem = (p: Procedure, q: Param, actual: Actual): string | undefined =>
  (q.kind === "value" && actual !== "missing") || q.kind === actual ? undefined : T.wrongPort(titleOf(p, T.actionGap), q.name, T.portKinds[q.kind], T.portKinds[actual]);

/** A parameter wired straight to a declared receiver must also fit the receiver. */
export function receiverProblem(v: Variable, actual: Actual): string | undefined {
  return v.holds && v.holds !== actual ? T.wrongReceiver(v.name, T.portKinds[v.holds], T.portKinds[actual]) : undefined;
}

/** Read a row once, accepting only a complete set. A caller may deliver the map as a unit. */
export function checkedRow(p: Procedure, fields: readonly Param[], read: (q: Param) => Value | undefined, reject: (q: Param, why: string) => void): Map<string, Value> | undefined {
  const row = new Map<string, Value>();
  for (const q of fields) {
    const v = read(q), why = portProblem(p, q, v === undefined ? "missing" : classify(v).kind);
    if (why !== undefined) { reject(q, why); return undefined; }
    row.set(q.param, v!);
  }
  return row;
}

const obj = (v: unknown): Record<string, unknown> | null => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const word = (v: unknown): v is string => typeof v === "string" && v !== "";
export function commandOptions(b: BlockState): CommandOptions {
  const state = obj(b.extraState), condition = state?.condition, otherwise = state?.otherwise;
  if (condition !== undefined && (b.type !== TELL || (condition !== "try" && condition !== "is"))) throw new Error("unknown command condition");
  if (otherwise !== undefined && (!condition || otherwise !== true)) throw new Error("unexpected command branch");
  if (condition === "is" ? !word(b.fields?.TARGET) : b.fields?.TARGET !== undefined) throw new Error("wrong sprite field for this command condition");
  return { condition, otherwise };
}
/** Which definition a call, of either kind, or an action is about. */
export const calledBy = (b: BlockState): string => String(obj(b.extraState)?.procedure ?? "");
/** Blockly may omit or replace block ids in a copy. The site travels with a call and is renewed with its wires. */
export const callSiteOf = (b: BlockState): string | undefined => (b.extraState as { site?: string } | undefined)?.site ?? b.id;
export function callOutputOf(b: BlockState): [string, string] | undefined {
  if (b.type !== "op_index") return;
  const id = obj(b.extraState)?.index;
  if (typeof id !== "string" || !isCallOutput(id)) return;
  try {
    const pair: unknown = JSON.parse(id.slice(RESULT.length));
    if (Array.isArray(pair) && pair.length === 2 && word(pair[0]) && word(pair[1])) return [pair[0], pair[1]];
  } catch { /* An unrecognised index has no source. */ }
}
/** Which parameter a piece stands for. */
export const paramOf = (b: BlockState): string => String(obj(b.extraState)?.param ?? "");

const bad = (why: string): never => { throw new Error(`a custom block ${why}`); };
export function readParts(list: unknown): Part[] {
  if (!Array.isArray(list)) return bad("is broken");
  const parts = list.map((q): Part => {
    const p = obj(q);
    if (!p) return bad("is broken");
    if (p.param === undefined) return typeof p.text === "string" ? { text: p.text } : bad("has a label that is not text");
    if (!word(p.param) || !word(p.name) || !p.name.trim() || (p.kind !== "value" && !isPortType(p.kind))) return bad("has a broken parameter");
    const usual = p.default;
    if (usual !== undefined && (typeof usual !== (p.kind === "boolean" ? "boolean" : "string") || usual === "" || p.kind === "actor" || p.kind === "list" || p.kind === "dict" || (p.kind === "number" && typeof readTyped(String(usual)) !== "number"))) return bad("has a parameter whose default is not one");
    return { param: p.param, name: p.name, kind: p.kind, ...(usual === undefined ? {} : { default: usual as string | boolean }) };
  });
  const ids = parts.filter(isParam).map((p) => p.param);
  if (new Set(ids).size !== ids.length) bad("has two parameters with the same id");
  return parts;
}
/** What is written on it, where nothing can be put into it. */
export const titleOf = (p: { parts: readonly Part[] }, gap: (name: string) => string): string => p.parts.map((q) => (isParam(q) ? gap(q.name) : q.text)).join("").replace(/\s+/g, " ").trim();
/** What a definition block says, or an error with the reason. */
export function readProcedure(b: BlockState): Procedure {
  const s = obj(b.extraState);
  if (!s || !word(s.id)) return bad("is broken");
  const parts = readParts(s.parts);
  if (!parts.length) bad("has nothing written on it");
  if (s.outputs === undefined) return { id: s.id, parts };
  const outputs = readParts(s.outputs).map((q): Answer => {
    if (!isParam(q) || !isPortType(q.kind) || isKeyword(q)) return bad("has a broken output");
    return { param: q.param, name: q.name, kind: q.kind };
  });
  const ids = [...parts.filter(isParam), ...outputs].map((q) => q.param);
  if (new Set(ids).size !== ids.length) bad("uses one id for input and output");
  return { id: s.id, parts, outputs };
}
/** What a "do" says: it may well say nothing. */
export const readDo = (b: BlockState): Part[] => readParts(obj(b.extraState)?.parts);

export const withsOf = (gives: number): string[] => Array.from({ length: gives }, (_, i) => WITH + (i + 1));

/** All blocks of one sprite: definitions, calls and pieces that can be read and fit each other. A call whose definition is not here is fine: it does nothing. */
export function checkProcedures(blocks: BlockState[], commands: ReadonlyMap<string, Procedure> = new Map()): void {
  const defined = new Map<string, Procedure>(), sites = new Set<string>();
  for (const b of blocks) if (b.type === DEFINITION) {
    const p = readProcedure(b);
    if (defined.has(p.id)) throw new Error("two custom blocks have the same id");
    defined.set(p.id, p);
  }
  for (const b of blocks) {
    if (b.type === RECEIVE) {
      readProcedure(b);
      if (Object.keys(b.inputs ?? {}).length) throw new Error("a command receiver has unexpected sockets");
    }
    if (hasCallRow(b.type)) {
      const p = (b.type === TELL ? commands : defined).get(calledBy(b));
      const written = obj(b.extraState)?.site;
      if (written !== undefined && !word(written)) throw new Error("invalid call site id");
      const site = written ?? (p?.outputs?.length ? b.id : undefined);
      if (site !== undefined && (!word(site) || sites.has(site))) throw new Error("calls need distinct site ids");
      if (site) sites.add(site);
    }
    if (isDirected(b.type)) {
      if (!word(obj(b.extraState)?.procedure)) throw new Error("a directed call does not say which command");
      const p = commands.get(calledBy(b)), { otherwise } = commandOptions(b);
      for (const key of Object.keys(b.inputs ?? {})) {
        if (key === WHO || (otherwise && key === "ELSE")) continue;
        if (b.type === CAN || !key.startsWith(ARG) || (p && !paramsOf(p).some((q) => ARG + q.param === key))) throw new Error(`a directed call has an unknown socket: ${key}`);
      }
    }
    if (isParamBlock(b.type) && !word(obj(b.extraState)?.param)) throw new Error(`a ${b.type} does not say which parameter`);
    if (b.type === DO) {
      const known = new Set([MOUTH, ...paramsOf({ parts: readDo(b) }).map((q) => ARG + q.param)]);
      for (const name of Object.keys(b.inputs ?? {})) if (!known.has(name)) throw new Error(`a "do" has a socket it does not speak of: ${name}`);
    }
    if (b.type === ACTION && !word(obj(b.extraState)?.procedure)) throw new Error("an action does not say which custom block");
    if (b.type === CALL_ACTION) {
      const gives = obj(b.extraState)?.gives;
      if (!Number.isSafeInteger(gives) || (gives as number) < 0) throw new Error("a call of an action does not say how many values it hands over");
      for (const name of Object.keys(b.inputs ?? {})) if (name !== WHICH && !withsOf(gives as number).includes(name)) throw new Error(`a call of an action has a socket it does not have: ${name}`);
    }
    if (!isCall(b.type) && b.type !== RETURN) continue;
    if (!word(obj(b.extraState)?.procedure)) throw new Error("a call does not say which custom block");
    const p = defined.get(calledBy(b)) ?? (b.type === RETURN ? commands.get(calledBy(b)) : undefined);
    const known = p && new Set(fieldsOf(p, b.type).map((q) => ARG + q.param));
    for (const name of Object.keys(b.inputs ?? {})) if (!name.startsWith(ARG) || (known && !known.has(name))) throw new Error(`a call has a socket its custom block does not have: ${name}`);
  }
}

/** For copies, in place: a copied definition is a custom block of its own, and what a copied "do" knows by name is its own, and what is copied along with it goes with the new one. */
export function renewProcedures(blocks: BlockState[]): void {
  const definitions = new Map<string, string>(), fresh = new Map<string, string>();
  const renew = (map: Map<string, string>, id: string): string => { const to = crypto.randomUUID(); map.set(id, to); return to; };
  const own = (parts: Part[]): Part[] => parts.map((q) => (isParam(q) ? { ...q, param: renew(fresh, q.param) } : q));
  for (const b of blocks) {
    if (b.type === DEFINITION) { const p = readProcedure(b); b.extraState = { ...p, id: renew(definitions, p.id), parts: own(p.parts), ...(p.outputs ? { outputs: own(p.outputs) } : {}) }; }
    if (b.type === DO) b.extraState = { ...(b.extraState as object), parts: own(readDo(b)) };
  }
  // No-output calls need no site. A script made outside Blockly can use the block id directly.
  const calls = new Map<string, BlockState>(), sites = new Map<string, string>();
  const copySite = (call: BlockState, was: string): string => {
    const site = renew(sites, was);
    call.extraState = { ...(call.extraState as object), site };
    return site;
  };
  for (const b of blocks) if (hasCallRow(b.type)) {
    const site = callSiteOf(b);
    if (!site) continue;
    calls.set(site, b);
    if (obj(b.extraState)?.site) copySite(b, site);
  }
  for (const b of blocks) {
    const pair = callOutputOf(b);
    if (!pair) continue;
    const [was, field] = pair, call = calls.get(was);
    if (!call) continue; // a copied read of an outside call
    const site = sites.get(was) ?? copySite(call, was);
    const id = definitions.has(calledBy(call)) ? fresh.get(field) ?? field : field;
    b.extraState = { index: callOutputId(site, id) };
  }
  if (!fresh.size && !definitions.size) return;
  const to = (k: string): string => (k.startsWith(ARG) ? ARG + (fresh.get(k.slice(ARG.length)) ?? k.slice(ARG.length)) : k);
  for (const b of blocks) {
    if (isParamBlock(b.type) && fresh.has(paramOf(b))) b.extraState = { param: fresh.get(paramOf(b)) };
    // Copies of a receiver and its callers still speak the same public command.
    const called = isUse(b.type) && !isDirected(b.type) ? definitions.get(calledBy(b)) : undefined;
    if (b.type !== DO && called === undefined) continue;
    const { breaks } = b.extraState as { breaks?: string[] };
    b.extraState = { ...(b.extraState as object), ...(called === undefined ? {} : { procedure: called }), ...(breaks ? { breaks: breaks.map(to) } : {}) };
    if (b.inputs) b.inputs = Object.fromEntries(Object.entries(b.inputs).map(([k, v]) => [to(k), v]));
  }
}
