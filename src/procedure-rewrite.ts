// Turning blocks into a custom block and back, on the saved form. Pure: no Blockly, no page.
// What runs should be the same before and after; where that cannot be, the result says so and the page tells the person.
// created 2026-12-27 by Claude Code
import { ARG, CALL, DEFINITION, PARAM_BLOCK, type Param, type Procedure, TAIL_CALL, isParam, isParamBlock, paramOf, paramsOf } from "./procedures.ts";
import { type BlockState, SUMS, walkBlocks } from "./project.ts";
import { readFraction, readNumber } from "./values.ts";

type Socket = { block?: BlockState; shadow?: BlockState };
const socketsOf = (b: BlockState): [string, Socket][] => Object.entries(b.inputs ?? {});
const stackOf = (first: BlockState): BlockState[] => { const all = [first]; for (let b = first.next?.block; b; b = b.next?.block) all.push(b); return all; };

/** "Exit" ends a custom block when it is in one, and the whole script when it is not. So does "run and exit", after what it runs. */
const isPlainExit = (b: BlockState): boolean => b.type === "control_stop" && b.fields?.WHAT === "this";
const isExit = (b: BlockState): boolean => b.type === TAIL_CALL || isPlainExit(b);
export const hasExit = (first: BlockState): boolean => [...walkBlocks([first])].some(isExit);
/** Whatever is done in these blocks, the script they are in is over after them. */
export const endsInExit = (first: BlockState): boolean => isExit(stackOf(first).at(-1)!);
/** Nothing hangs below these. */
const isEnd = (b: BlockState): boolean => isExit(b) || /^control_(forever|stop|deleteclone)$/.test(b.type);
/** Without the "exit" it may end in. */
function withoutExit(first: BlockState): BlockState | null {
  const all = stackOf(first);
  if (!isPlainExit(all.at(-1)!)) return first;
  if (all.length === 1) return null;
  delete all.at(-2)!.next;
  return first;
}

// ---- blocks -> a custom block --------------------------------------------------------------------------

/** What the new custom block starts out as. `from`: for each of its parameters, the one of the definition around the blocks that has to be handed on. */
export interface Draft { procedure: Procedure; from: ReadonlyMap<string, string> }
export function draftOf(body: BlockState, around: Procedure | undefined, name: string): Draft {
  const used = new Set([...walkBlocks([body])].filter((b) => isParamBlock(b.type)).map(paramOf)), from = new Map<string, string>();
  const params = (around ? paramsOf(around) : []).filter((q) => used.has(q.param)).map((q): Param => {
    const param = crypto.randomUUID();
    from.set(param, q.param);
    return { ...q, param };
  });
  return { procedure: { id: crypto.randomUUID(), parts: [{ text: name }, ...params], warp: false }, from };
}
/** The definition with the blocks under it, and the call that goes where they were. `p`: the draft as the person left it. Blocks that end in an exit become
    a custom block that is run with "and exit": then every exit among them still ends what it ended before. */
export function extract(body: BlockState, p: Procedure, from: Draft["from"]): { definition: BlockState; call: BlockState } {
  const inside = structuredClone(body), to = new Map([...from].map(([now, was]) => [was, now]));
  for (const b of walkBlocks([inside])) if (isParamBlock(b.type) && to.has(paramOf(b))) b.extraState = { param: to.get(paramOf(b)) };
  const handed = paramsOf(p).filter((q) => from.has(q.param)), exits = endsInExit(inside);
  return {
    definition: { type: DEFINITION, extraState: structuredClone(p), next: { block: withoutExit(inside) ?? inside } },
    call: { type: exits ? TAIL_CALL : CALL, extraState: { procedure: p.id }, inputs: Object.fromEntries(handed.map((q) => [ARG + q.param, { block: { type: PARAM_BLOCK[q.kind], extraState: { param: from.get(q.param) } } }])) },
  };
}

// ---- blocks -> a message to oneself --------------------------------------------------------------------

/** The hat with the blocks under it, and the block that goes where they were. */
export function toMessage(body: BlockState, message: string): { hat: BlockState; send: BlockState } {
  const fields = { MESSAGE: message };
  return {
    hat: { type: "event_received", fields, next: { block: structuredClone(body) } },
    send: { type: "event_broadcastself", inputs: { MESSAGE: { shadow: { type: "la_message", fields: { ...fields } } } } },
  };
}

// ---- a call -> the blocks ------------------------------------------------------------------------------

export interface Inlined {
  /** What goes where the call was; null: nothing does. */
  body: BlockState | null;
  /** Sockets of the call whose contents are in the body now. */
  used: Set<string>;
  /** Parameters whose value was found once, at the call, and is now found wherever it stands, which may give something else. */
  again: string[];
}

/** Gives the same whenever it is asked, as long as the custom block around it runs. */
const steady = (arg: BlockState): boolean => [...walkBlocks([arg])].every((b) => /^(la|op|argument)_/.test(b.type) && b.type !== "op_random");
/** Asked for once, before anything in the body has been done. */
function asksOnceFirst(first: BlockState, param: string): boolean {
  if (first.type === "control_waituntil" || first.type === "control_repeatuntil") return false;
  const heads = socketsOf(first).filter(([name]) => name !== "DO" && name !== "ELSE").flatMap(([, s]) => (s.block ? [s.block] : []));
  const all = [...walkBlocks(heads)];
  return !all.some((b) => Object.hasOwn(SUMS, b.type)) && all.some((b) => isParamBlock(b.type) && paramOf(b) === param);
}

/** What stands in a socket of the body instead of the parameter. A la_text typed into a call reads "7/7" as a number, and other sockets do not. */
function fill(q: Param, given: Socket | undefined, there: Socket, fresh: (b: BlockState) => BlockState): Socket {
  const { shadow } = there, real = (block: BlockState): Socket => ({ ...(shadow ? { shadow } : {}), block });
  if (given?.block) return real(fresh(given.block));
  // nothing in a true / false socket is false; where something else can be typed, "nothing and nothing" is
  if (q.kind === "boolean") return shadow ? real({ type: "op_and" }) : {};
  const typed = given?.shadow;
  if (typed && typed.type !== "la_text") return real(structuredClone(typed));
  const text = String(typed?.fields?.TEXT ?? ""), fraction = readFraction(text), number = fraction ? null : readNumber(text);
  if (fraction || (number !== null && Number.isFinite(number) && shadow?.type === "la_number")) {
    const block: BlockState = { type: "la_number", fields: { NUM: fraction ? fraction.text : number } };
    return shadow?.type === "la_number" ? { shadow: block } : real(block);
  }
  const words: BlockState = { type: "la_text", fields: { TEXT: text } };
  return shadow?.type === "la_text" ? { shadow: words } : real(words);
}

/** `fresh` makes a copy that has nothing in common with what it was copied from. `last`: nothing of the script runs after the call. */
export function inline(under: BlockState | undefined, p: Procedure, call: BlockState, fresh: (b: BlockState) => BlockState, last: boolean): Inlined {
  const used = new Set<string>(), again: string[] = [];
  let body = under ? withoutExit(structuredClone(under)) : null;
  if (!last) { // the script goes on after a call, and is over after "run and exit"
    const end = body && stackOf(body).at(-1)!;
    if (call.type !== TAIL_CALL) { if (end?.type === TAIL_CALL) end.type = CALL; }
    else if (!end || !isEnd(end)) {
      const exit: BlockState = { type: "control_stop", fields: { WHAT: "this" } };
      if (end) end.next = { block: exit }; else body = exit;
    }
  }
  if (!body) return { body, used, again };

  const params = new Map(paramsOf(p).map((q) => [q.param, q])), times = new Map<string, number>();
  const blocks = [...walkBlocks([body])]; // before anything is put in: what is handed over may have parameters of its own
  const spots = blocks.flatMap((b) => socketsOf(b).flatMap(([name, s]) => {
    const q = s.block && isParamBlock(s.block.type) ? params.get(paramOf(s.block)) : undefined;
    return q ? [{ b, name, s, q }] : [];
  }));
  for (const { q } of spots) times.set(q.param, (times.get(q.param) ?? 0) + 1);
  for (const [id, n] of times) {
    const arg = call.inputs?.[ARG + id]?.block;
    used.add(ARG + id);
    if (arg && !steady(arg) && !(n === 1 && asksOnceFirst(body, id))) again.push(params.get(id)!.name);
  }
  for (const { b, name, s, q } of spots) {
    const now = fill(q, call.inputs?.[ARG + q.param], s, fresh);
    if (now.block || now.shadow) b.inputs![name] = now; else delete b.inputs![name];
  }
  return { body: fresh(body), used, again };
}

/** What is written on it, without the parameters. */
export const wordsOf = (p: Procedure): string => p.parts.flatMap((q) => (isParam(q) ? [] : [q.text])).join(" ");
