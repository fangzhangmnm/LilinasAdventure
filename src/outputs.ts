// Blocks that do something once and give several things of it: a ray says whether it met anything, how far away, and where. Each of them is an output of the block: a row of tiles along its lower edge, and what is
// dragged off one is an op_index, as the letter of a loop is. It means what came out when that block last ran in this run of the script, for the blocks after it, down to the end of the stack it stands in.
// This is the list of such blocks and of what each gives. Whoever wants one more adds a line here, what it does in many.ts or vm.ts, a block in block-defs.ts whose mutator is "la_outputs", and the words for it; how the tiles are drawn, what may be
// connected to them and what becomes of a copy is in output-blocks.ts and sum-blocks.ts, how long a result is kept in vm.ts. All of that goes by this list and by nothing else.
// Saved in extraState: { outs: { name: id } }, each with an id of its own. No Blockly in here.
// created 2026-12-31 by Claude Code
import { DATE_PARTS } from "./datetime.ts";
import type { Holds } from "./holds.ts";
import type { BlockState } from "./project.ts";

/** `name`: what it goes by in the file, and in T.outputs. `holds`: the only thing it can be. `aside`: one that is not what the block is for: its tile is in the drawer (drawer.ts), and is there as any other. */
export interface Output { name: string; holds?: Holds; aside?: true }
/** What goes by nothing but the numbers in its sockets is worked out in many.ts, TOGETHER; whatever needs more than that, as a ray needs the others on the stage, in vm.ts. */
export interface Several { outs: readonly Output[] }

export const ASK = "looks_ask", CHOOSE = "looks_choose", RAYCAST = "sensing_raycast", SVD = "linear_svd", EIGEN = "linear_eigen", UNIT = "linear_unit", OFFSET = "sensing_offset", OFFSET_XY = "sensing_offsetxy", TO_POLAR = "math_topolar", FROM_POLAR = "math_frompolar", TRAIN = "ml_train",
  FUNCTION_TABLE = "math_table", QUADRATIC = "math_quadratic", CUBIC = "math_cubic", SUMMARY = "math_summary", FIT = "math_fit";
export const SPAWNS = ["control_clone", "control_clonerelative", "control_cloneabsolute"] as const;
const APART = [{ name: "distance" }, { name: "direction" }, { name: "dx" }, { name: "dy" }] as const;
/** By the type of the block. */
export const SEVERAL = new Map<string, Several>([
  ["datetime_parts", { outs: DATE_PARTS.map((name) => ({ name, holds: "number" })) }],
  [RAYCAST, { outs: [{ name: "hit", holds: "boolean" }, { name: "distance" }, { name: "x", aside: true }, { name: "y", aside: true }, { name: "actor" }] }],
  [OFFSET, { outs: APART }], [OFFSET_XY, { outs: APART }],
  [TO_POLAR, { outs: [{ name: "r" }, { name: "theta" }] }], [FROM_POLAR, { outs: [{ name: "x" }, { name: "y" }] }],
  [FUNCTION_TABLE, { outs: [{ name: "table" }, { name: "x", aside: true }, { name: "y", aside: true }] }],
  [QUADRATIC, { outs: [{ name: "x1" }, { name: "x2" }] }], [CUBIC, { outs: [{ name: "x1" }, { name: "x2" }, { name: "x3" }] }],
  [SUMMARY, { outs: [{ name: "mean" }, { name: "std" }, { name: "count", aside: true }, { name: "sum", aside: true }, { name: "max" }, { name: "min" }] }],
  [FIT, { outs: [{ name: "a" }, { name: "b" }, { name: "c" }, { name: "r2", aside: true }, { name: "estimate", aside: true }] }],
  [UNIT, { outs: [{ name: "unit" }, { name: "length", aside: true }] }],
  // systems that go on by themselves (SYSTEMS in timed.ts), in the order they give them there
  ["system_spring", { outs: [{ name: "position" }, { name: "velocity" }] }], ["system_neuron", { outs: [{ name: "voltage" }, { name: "spikes" }] }], ["system_vanderpol", { outs: [{ name: "x" }, { name: "velocity" }] }],
  ["system_predation", { outs: [{ name: "prey" }, { name: "predators" }] }], ["system_epidemic", { outs: [{ name: "susceptible" }, { name: "infected" }, { name: "recovered" }] }],
  ["system_rlc", { outs: [{ name: "voltage" }, { name: "current" }] }], ["system_pll", { outs: [{ name: "wave" }, { name: "frequency" }] }], ["system_lockin", { outs: [{ name: "amplitude" }, { name: "phase" }] }],
  ...SPAWNS.map((type) => [type, { outs: [{ name: "actor" }] }] as const),
  [TRAIN, { outs: [{ name: "loss" }] }],
  ["crypto_hash", { outs: [{ name: "digest", holds: "text" }] }], ["crypto_key", { outs: [{ name: "publicKey", holds: "text" }] }], ["crypto_sign", { outs: [{ name: "signature", holds: "text" }] }],
  ["crypto_verify", { outs: [{ name: "valid", holds: "boolean" }] }], ["crypto_encrypt", { outs: [{ name: "encrypted", holds: "text" }] }], ["crypto_decrypt", { outs: [{ name: "decrypted", holds: "text" }] }],
  [ASK, { outs: [{ name: "answer" }] }], [CHOOSE, { outs: [{ name: "choice" }] }],
  ["ai_ask", { outs: [{ name: "answer", holds: "text" }] }], ["ai_draw", { outs: [{ name: "picture" }] }],
  [SVD, { outs: [{ name: "u" }, { name: "s" }, { name: "vh" }] }],
  [EIGEN, { outs: [{ name: "values" }, { name: "vectors" }] }],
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
  const ids = Object.values(outs), odd = Object.keys(outs).find((k) => !names.includes(k)) ?? names.find((k) => !(k in outs));
  if (odd !== undefined) return `outputs are not those it has: ${odd}`;
  return ids.every((q) => typeof q === "string" && q) && new Set(ids).size === ids.length ? null : "outputs do not have an id each";
}
