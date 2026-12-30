// An "if" written as a "switch", and the other way round. What is done in each branch stays with it, in the same order, and so does the "else".
// Conditions become cases when all of them ask whether the same thing equals something; other conditions have no place in a switch. Every case becomes
// such a condition, so what the switch looked at once is then there once for each of them. No Blockly in here. created 2026-12-29 by Claude Code
import { type BlockState, type Branches, CASE, CASE_DO, ELSE, IF_ELSE, SWITCH, walkBlocks } from "./project.ts";

type Input = NonNullable<BlockState["inputs"]>[string];
interface Branch { id: string; asks?: Input; does?: Input }

const EQUALS = "op_equals", text = (TEXT: string): Input => ({ shadow: { type: "la_text", fields: { TEXT } } }) as Input;
/** The ids of the blocks, and not those of the variables on them. */
function withoutIds(q: Input): Input {
  const made = structuredClone(q);
  for (const b of walkBlocks([made.block, made.shadow].filter((x) => x !== undefined) as BlockState[])) delete b.id;
  return made;
}
const alike = (a: Input, b: Input): boolean => JSON.stringify(withoutIds(a)) === JSON.stringify(withoutIds(b));
/** What all of them ask about, and what it has to be in each; null when that is not what they ask. */
function sameQuestion(asks: readonly (Input | undefined)[]): { value: Input; is: Input[] } | null {
  const sides = asks.map((q) => (q?.block?.type === EQUALS ? (q.block.inputs ?? {}) : null)), value = sides[0]?.A;
  if (!value || !sides.every((q) => q?.A && alike(q.A, value))) return null;
  return { value, is: sides.map((q) => q!.B ?? text("")) };
}

/** `aside`: the inputs of the old one whose blocks have no place. `copy`: of a block that is there already. */
export function rewriteBranches(old: BlockState, to: string, copy: (b: BlockState) => BlockState): { inputs: Record<string, Input>; extraState: Record<string, unknown>; aside: string[] } {
  const { cases = [], default: said, ...rest } = (old.extraState ?? {}) as Branches & Record<string, unknown>, has = old.inputs ?? {};
  const given = Object.fromEntries(Object.entries(has).filter(([, v]) => v !== undefined));
  const otherwise = said || old.type === IF_ELSE, was = old.type === SWITCH, aside: string[] = [];
  const later: Branch[] = cases.map((id) => ({ id, asks: given[CASE + id], does: given[CASE_DO + id] }));
  let branches: Branch[] = was ? later : [{ id: crypto.randomUUID(), asks: given.COND, does: given.DO }, ...later];
  const inputs: Record<string, Input> = {}, put = (name: string, q: Input | undefined): void => { if (q) inputs[name] = q; };
  if (was && to !== SWITCH) {
    const value = given.VALUE ?? text(""), again = (first: boolean): Input => (first ? value : withoutIds({ ...value, ...(value.block ? { block: copy(value.block) } : {}) } as Input));
    if (!branches.length) { aside.push("VALUE"); branches = [{ id: "" }]; }
    else branches = branches.map((q, i) => ({ ...q, asks: { block: { type: EQUALS, inputs: { A: again(i === 0), B: q.asks ?? text("") } } } as Input }));
  } else if (!was && to === SWITCH) {
    const same = sameQuestion(branches.map((q) => q.asks));
    put("VALUE", same?.value ?? text(""));
    if (!same) aside.push("COND", ...cases.map((id) => CASE + id));
    branches = branches.map((q, i) => ({ ...q, asks: same?.is[i] ?? text("") }));
  }
  if (to !== SWITCH) { const first = branches.shift()!; put("COND", first.asks); put("DO", first.does); }
  for (const q of branches) { put(CASE + q.id, q.asks); put(CASE_DO + q.id, q.does); }
  put(ELSE, given[ELSE]);
  return { inputs, extraState: { ...rest, ...(branches.length ? { cases: branches.map((q) => q.id) } : {}), ...(otherwise ? { default: true } : {}) }, aside };
}
