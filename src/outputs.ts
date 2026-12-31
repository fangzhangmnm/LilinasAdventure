// Blocks that do something once and give several things of it: a ray says whether it met anything, how far away, and where. Each of them is an output of the block: a row of tiles along its lower edge, and what is
// dragged off one is an op_index, as the letter of a loop is. It means what came out when that block last ran in this run of the script, for the blocks after it, down to the end of the stack it stands in.
// This is the list of such blocks and of what each gives. Whoever wants one more adds a line here, a block in block-defs.ts whose mutator is "la_outputs", and the words for it; how the tiles are drawn, what may be
// connected to them and what becomes of a copy is in output-blocks.ts and sum-blocks.ts, how long a result is kept in vm.ts. All of that goes by this list and by nothing else.
// Saved in extraState: { outs: { name: id } }, every name of the block with an id of its own. No Blockly in here.
// created 2026-12-31 by Claude Code
import type { Holds } from "./holds.ts";
import type { Asked } from "./many.ts";
import type { BlockState } from "./project.ts";
import type { Value as Numeric } from "./tensor/index.ts";

/** `name`: what it goes by in the file, and in T.outputs. `holds`: the only thing it can be. */
export interface Output { name: string; holds?: Holds }
/** `run`: what a block does that goes by nothing but the numbers in its sockets, which are `takes`, in order; it gives as many as there are `outs`, in that order. `field`: what is picked in a menu of the block.
    Whatever needs more than that, as a ray needs the others on the stage, is done in vm.ts. `asks`: what its first number has to be. */
export interface Several { outs: readonly Output[]; takes?: readonly string[]; asks?: Asked; run?: (x: readonly Numeric[], field: (name: string) => string) => readonly Numeric[] }

export const RAYCAST = "sensing_raycast";
/** By the type of the block. */
export const SEVERAL = new Map<string, Several>([
  [RAYCAST, { outs: [{ name: "hit", holds: "boolean" }, { name: "distance" }, { name: "x" }, { name: "y" }] }],
]);

export type Outs = Readonly<Record<string, string>>;
const NONE: Outs = {};
/** The ids of what a block gives, by name. One that was run from the palette has none: nothing can ask for it. */
export const outsOf = (b: BlockState): Outs => (SEVERAL.has(b.type) ? (b.extraState as { outs?: Outs } | undefined)?.outs ?? NONE : NONE);
export const freshOuts = (type: string): Outs => Object.fromEntries(SEVERAL.get(type)!.outs.map((q) => [q.name, crypto.randomUUID()]));
/** What is wrong with those of one, if anything is. */
export function wrongOuts(b: BlockState): string | null {
  const { outs } = (b.extraState ?? {}) as { outs?: unknown }, names = SEVERAL.get(b.type)!.outs.map((q) => q.name);
  if (typeof outs !== "object" || outs === null || Array.isArray(outs)) return "outputs have no ids";
  const ids = Object.values(outs), odd = Object.keys(outs).find((k) => !names.includes(k)) ?? names.find((k) => !Object.hasOwn(outs, k));
  if (odd !== undefined) return `outputs are not those it has: ${odd}`;
  return ids.every((q) => typeof q === "string" && q) && new Set(ids).size === ids.length ? null : "outputs do not have an id each";
}
