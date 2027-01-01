// A piece of a script can be written in several ways: the blocks themselves, a "do", a custom block and its call, a message to oneself.
// Each way is read into a Segment and written out of one, so that any can become any other, and a new way is one reader and one writer.
// On the saved form. Pure: no Blockly, no page.
// What runs should be the same before and after; where that cannot be, the result says so and the page tells the person.
// created 2026-12-27 by Claude Code
import { ARG, CALL, DEFINITION, DO, MOUTH, PARAM_BLOCK, type Param, type Part, type Procedure, RETURN, TAIL_CALL, TRUTH, shadowFor, isParam, isParamBlock, paramOf, paramsOf, readDo } from "./procedures.ts";
import { BREAK, type BlockState, FOR, INDEX_BLOCK, goesThrough, headOf, indexOf, isBranching, isLoop, walkBlocks } from "./project.ts";
import { readFraction, readNumber, readTyped, textOf } from "./values.ts";

type Socket = { block?: BlockState; shadow?: BlockState };
const socketsOf = (b: BlockState): [string, Socket][] => Object.entries(b.inputs ?? {});
const stackOf = (first: BlockState): BlockState[] => { const all = [first]; for (let b = first.next?.block; b; b = b.next?.block) all.push(b); return all; };

/** "Exit" ends a custom block when it is in one, and the whole script when it is not. A tail call hands the rest of that turn to its destination. */
const isPlainExit = (b: BlockState): boolean => b.type === "control_stop" && b.fields?.WHAT === "this";
const isExit = (b: BlockState): boolean => b.type === TAIL_CALL || b.type === RETURN || isPlainExit(b);
export const hasExit = (first: BlockState): boolean => [...walkBlocks([first])].some(isExit);
export const hasTailCall = (first: BlockState): boolean => [...walkBlocks([first])].some((b) => b.type === TAIL_CALL);
const plainExit = (): BlockState => ({ type: "control_stop", fields: { WHAT: "this" } });
/** Whatever is done in these blocks, the script they are in is over after them. */
export function endsInExit(first: BlockState): boolean {
  const last = stackOf(first).at(-1)!, inside = last.type === DO ? last.inputs?.[MOUTH]?.block : undefined;
  return isExit(last) || (inside !== undefined && endsInExit(inside));
}
/** It is over for a loop that is not among these blocks. */
export function breaksOut(first: BlockState): boolean {
  return stackOf(first).some((b) => b.type === BREAK || (!isLoop(b.type) && socketsOf(b).some(([, s]) => s.block !== undefined && breaksOut(s.block))));
}
/** What a piece stands for, a parameter or the letter of a loop. */
export const nameIn = (b: BlockState): string | undefined => (isParamBlock(b.type) ? paramOf(b) : b.type === INDEX_BLOCK ? indexOf(b) : undefined);
/** Nothing hangs below these. */
const isEnd = (b: BlockState): boolean => isExit(b) || b.type === BREAK || /^control_(forever|stop|deleteclone)$/.test(b.type);
/** Without the "exit" it may end in. */
function withoutExit(first: BlockState): BlockState | null {
  const all = stackOf(first);
  if (!isPlainExit(all.at(-1)!)) return first;
  if (all.length === 1) return null;
  delete all.at(-2)!.next;
  return first;
}

// ---- the middle ---------------------------------------------------------------------------------------

export interface Segment {
  /** What it is called, and what it knows by name. */
  parts: Part[];
  /** What those names are, worked out where the segment stands: sockets called ARG_ and the parameter. */
  given: Record<string, Socket>;
  body: BlockState | null;
}
const givenOf = (b: BlockState): Record<string, Socket> => Object.fromEntries(socketsOf(b).filter(([name]) => name.startsWith(ARG)));
/** What is written on it, without the parameters. */
export const wordsOf = (p: { parts: readonly Part[] }): string => p.parts.flatMap((q) => (isParam(q) ? [] : [q.text])).join(" ");

// ---- reading -------------------------------------------------------------------------------------------

export const fromBlocks = (body: BlockState): Segment => ({ parts: [], given: {}, body });
export const fromDo = (b: BlockState): Segment => ({ parts: readDo(b), given: givenOf(b), body: b.inputs?.[MOUTH]?.block ?? null });
/** `under`: what the custom block does. `last`: nothing of the script runs after the call, and it stands in nothing that can be interrupted. In its place, an exit ends more than it did in a custom
    block; what can be done about that without changing the blocks in the middle is done here. */
export function fromCall(under: BlockState | undefined, p: Procedure, call: BlockState, last: boolean): Segment {
  let body = under ? withoutExit(structuredClone(under)) : null;
  if (!last) { // the script goes on after a call, and ends here after a tail call
    const end = body && stackOf(body).at(-1)!;
    if (call.type !== TAIL_CALL) { if (end?.type === TAIL_CALL) end.type = CALL; }
    else if (!end || !isEnd(end)) {
      const exit = plainExit();
      if (end) end.next = { block: exit }; else body = exit;
    }
  }
  return { parts: p.parts, given: givenOf(call), body };
}

// ---- writing: a "do" -----------------------------------------------------------------------------------

export const toDo = (s: Segment): BlockState => ({ type: DO, extraState: { parts: s.parts.map((q) => { if (!isParam(q)) return { ...q }; const { default: _, ...rest } = q; return rest; }) }, inputs: structuredClone({ ...s.given, ...(s.body ? { [MOUTH]: { block: s.body } } : {}) }) });

// ---- writing: a custom block ---------------------------------------------------------------------------

/** What the new custom block starts out as. `from`: for each of its parameters that is known around the segment and not by it, the one there: it has to be handed on. */
export interface Draft { procedure: Procedure; from: ReadonlyMap<string, string> }
/** `scope`: what is known by name where the segment stands. `name`: what to call it if it has no name. */
export function draftOf(s: Segment, scope: readonly Param[], name: string): Draft {
  const used = new Set(s.body ? [...walkBlocks([s.body])].map(nameIn) : []), from = new Map<string, string>();
  const params = scope.filter((q) => used.has(q.param)).map((q): Param => {
    const param = crypto.randomUUID();
    from.set(param, q.param);
    return { ...q, param };
  });
  const own: Part[] = wordsOf(s).trim() ? s.parts : [{ text: name }, ...s.parts];
  return { procedure: { id: crypto.randomUUID(), parts: structuredClone([...own, ...params]) }, from };
}
/** The definition with the blocks under it, and the call that goes where they were. `p`: the draft as the person left it. Blocks that end in an exit become
    a custom block that is run with "and exit": then every exit among them still ends what it ended before. `held`: they stand in something that can be
    interrupted, which "and exit" would leave before they run; there the exit comes after the call, as a block of its own. */
export function toProcedure(s: Segment, p: Procedure, from: Draft["from"], held = false): { definition: BlockState; call: BlockState } {
  const inside = s.body && structuredClone(s.body), to = new Map([...from].map(([now, was]) => [was, now]));
  const letters = new Set<string>(), kinds = new Map(paramsOf(p).map((q) => [q.param, q.kind])); // those are parameters in there
  if (inside) for (const b of walkBlocks([inside])) {
    const was = nameIn(b), now = was === undefined ? undefined : to.get(was);
    if (now === undefined) continue;
    if (b.type === INDEX_BLOCK) { letters.add(was!); b.type = PARAM_BLOCK[kinds.get(now) ?? "value"]; }
    b.extraState = { param: now };
  }
  const exits = inside !== null && endsInExit(inside), under = inside && (withoutExit(inside) ?? inside), inputs: Record<string, Socket> = {};
  for (const q of paramsOf(p)) {
    const outer = from.get(q.param), own = s.given[ARG + q.param];
    if (outer !== undefined) inputs[ARG + q.param] = { block: letters.has(outer) ? { type: INDEX_BLOCK, extraState: { index: outer } } : { type: PARAM_BLOCK[q.kind], extraState: { param: outer } } };
    else if (own) inputs[ARG + q.param] = structuredClone(own);
  }
  return {
    definition: { type: DEFINITION, extraState: structuredClone(p), ...(under ? { next: { block: under } } : {}) },
    call: { type: exits && !held ? TAIL_CALL : CALL, extraState: { procedure: p.id }, inputs, ...(exits && held ? { next: { block: plainExit() } } : {}) },
  };
}

// ---- writing: a message to oneself ---------------------------------------------------------------------

/** The hat with the blocks under it, and the block that goes where they were. What the segment knows by name it goes on knowing, under the hat. */
export function toMessage(s: Segment, message: string): { hat: BlockState; send: BlockState } {
  const fields = { MESSAGE: message }, under = paramsOf(s).length ? toDo(s) : s.body && structuredClone(s.body);
  return {
    hat: { type: "event_received", fields, ...(under ? { next: { block: under } } : {}) },
    send: { type: "event_broadcastself", inputs: { MESSAGE: { shadow: { type: "la_message", fields: { ...fields } } } } },
  };
}

// ---- writing: the blocks themselves --------------------------------------------------------------------

export interface Inlined {
  /** What goes in the place; null: nothing does. */
  body: BlockState | null;
  /** Sockets whose contents are in the body now. */
  used: Set<string>;
  /** Names whose value was found once, at the beginning, and is now found wherever it stands, which may give something else. */
  again: string[];
}

/** Gives the same whenever it is asked, as long as the custom block around it runs. */
const steady = (arg: BlockState): boolean => [...walkBlocks([arg])].every((b) => /^(la|op|argument)_/.test(b.type) && !b.type.startsWith("op_random"));
/** Asked for once, before anything in the body has been done. */
function asksOnceFirst(first: BlockState, param: string): boolean {
  if (["control_waituntil", "control_while", "control_dountil", FOR].includes(first.type)) return false;
  const heads = socketsOf(first).filter(([name]) => (isBranching(first.type) ? name !== "DO" && headOf(first.type).includes(name) : name !== "DO")).flatMap(([, s]) => (s.block ? [s.block] : []));
  const all = [...walkBlocks(heads)];
  return !all.some((b) => goesThrough(b.type)) && all.some((b) => isParamBlock(b.type) && paramOf(b) === param);
}

/** What stands in a socket of the body instead of the parameter. What is typed into a call is read as in a comparison, and in other sockets it is not. */
function fill(q: Param, said: Socket | undefined, there: Socket, fresh: (b: BlockState) => BlockState): Socket {
  const given = said ?? (q.default === undefined ? undefined : { shadow: shadowFor(q.default) });
  const { shadow } = there, real = (block: BlockState): Socket => ({ ...(shadow ? { shadow } : {}), block });
  if (given?.block) return real(fresh(given.block));
  // nothing in a true / false socket is false; where something else can be typed, "nothing and nothing" is
  if (given?.shadow?.type === TRUTH) return real(structuredClone(given.shadow));
  if (q.kind === "boolean") return shadow ? real({ type: "op_and" }) : {};
  const typed = given?.shadow;
  if (q.kind === "text" && typed?.type === "la_text") return real(structuredClone(typed));
  if (typed && typed.type !== "la_text") return real(structuredClone(typed));
  const text = String(typed?.fields?.TEXT ?? ""), fraction = readFraction(text), number = fraction ? null : readNumber(text);
  if (fraction || (number !== null && Number.isFinite(number) && (shadow?.type === "la_number" || (typeof readTyped(text) === "number" && !(shadow && textOf(number) === text))))) {
    const block: BlockState = { type: "la_number", fields: { NUM: fraction ? fraction.text : number } };
    return shadow?.type === "la_number" ? { shadow: block } : real(block);
  }
  const words: BlockState = { type: "la_text", fields: { TEXT: text } };
  return shadow?.type === "la_text" ? { shadow: words } : real(words);
}

/** `fresh` makes a copy that has nothing in common with what it was copied from. */
export function toBlocks(s: Segment, fresh: (b: BlockState) => BlockState): Inlined {
  const used = new Set<string>(), again: string[] = [];
  if (!s.body) return { body: null, used, again };
  const body = structuredClone(s.body), params = new Map(paramsOf(s).map((q) => [q.param, q])), times = new Map<string, number>();
  const blocks = [...walkBlocks([body])]; // before anything is put in: what is handed over may have parameters of its own
  const spots = blocks.flatMap((b) => socketsOf(b).flatMap(([name, at]) => {
    const q = at.block && isParamBlock(at.block.type) ? params.get(paramOf(at.block)) : undefined;
    return q ? [{ b, name, at, q }] : [];
  }));
  for (const { q } of spots) times.set(q.param, (times.get(q.param) ?? 0) + 1);
  for (const [id, n] of times) {
    const arg = s.given[ARG + id]?.block;
    used.add(ARG + id);
    if (arg && !steady(arg) && !(n === 1 && asksOnceFirst(body, id))) again.push(params.get(id)!.name);
  }
  for (const { b, name, at, q } of spots) {
    const now = fill(q, s.given[ARG + q.param], at, fresh);
    if (now.block || now.shadow) b.inputs![name] = now; else delete b.inputs![name];
  }
  return { body: fresh(body), used, again };
}
