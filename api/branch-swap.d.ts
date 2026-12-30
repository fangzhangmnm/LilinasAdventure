import { type BlockState } from "./project.ts";
type Input = NonNullable<BlockState["inputs"]>[string];
/** `aside`: the inputs of the old one whose blocks have no place. `copy`: of a block that is there already. */
export declare function rewriteBranches(old: BlockState, to: string, copy: (b: BlockState) => BlockState): {
    inputs: Record<string, Input>;
    extraState: Record<string, unknown>;
    aside: string[];
};
export {};
