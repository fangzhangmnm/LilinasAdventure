import { type BlockState, type SpriteState, type Variable } from "./project.ts";
import { type Actual, type Param, type Procedure } from "./procedures.ts";
/** Update the other implementations on edits, undo and redo. Tell the VM only about affected sprites. */
export declare function syncDeclarations(current: SpriteState, sprites: readonly SpriteState[], changed: (s: SpriteState) => void, previous?: BlockState[]): void;
/** Facts about a reporter that do not depend on executing it. List items and mutable cells stay dynamic. */
export declare function knownKind(b: BlockState, q: Param, names: ReadonlyMap<string, Actual>): Actual | undefined;
/** The declarations seen by dragged pieces and by existing wires after a signature edit. */
export declare function knownNames(blocks: BlockState[], commands?: ReadonlyMap<string, Procedure>): Map<string, Actual>;
export declare function checkWires(blocks: BlockState[], variables: ReadonlyMap<string, Variable>, warn: (b: BlockState, key: string, why: string) => void, sprites?: readonly SpriteState[]): void;
