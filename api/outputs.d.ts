import type { Holds } from "./holds.ts";
import type { BlockState } from "./project.ts";
/** `name`: what it goes by in the file, and in T.outputs. `holds`: the only thing it can be. `aside`: one that is not what the block is for: its tile is in the drawer (drawer.ts), and is there as any other. */
export interface Output {
    name: string;
    holds?: Holds;
    aside?: true;
}
/** What goes by nothing but the numbers in its sockets is worked out in many.ts, TOGETHER; whatever needs more than that, as a ray needs the others on the stage, in vm.ts. */
export interface Several {
    outs: readonly Output[];
}
export declare const ASK = "looks_ask", CHOOSE = "looks_choose", RAYCAST = "sensing_raycast", SVD = "linear_svd", EIGEN = "linear_eigen", UNIT = "linear_unit", OFFSET = "sensing_offset", OFFSET_XY = "sensing_offsetxy", TO_POLAR = "math_topolar", FROM_POLAR = "math_frompolar", TRAIN = "ml_train", FUNCTION_TABLE = "math_table", QUADRATIC = "math_quadratic", CUBIC = "math_cubic", SUMMARY = "math_summary", FIT = "math_fit";
export declare const SPAWNS: readonly ["control_clone", "control_clonerelative", "control_cloneabsolute"];
/** By the type of the block. */
export declare const SEVERAL: Map<string, Several>;
export type Outs = Readonly<Record<string, string>>;
/** The ids of what a block gives, by name. One that was run from the palette has none: nothing can ask for it. */
export declare const outsOf: (b: BlockState) => Outs;
export declare const freshOuts: (type: string) => Outs;
/** What is wrong with those of one, if anything is. */
export declare function wrongOuts(b: BlockState): string | null;
