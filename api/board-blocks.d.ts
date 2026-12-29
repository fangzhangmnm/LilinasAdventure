import * as Blockly from "blockly/core";
import { type BlockState } from "./project.ts";
/** What Blockly calls the type of a constant. A variable has none. */
export declare const CONSTANT = "constant";
/** Filled in by the app. */
export declare const boards: {
    /** The variables and constants that belong to whoever's scripts are open and to nobody else, by id: the name, and what the one that is looked at has for it right now, in words. */
    own: () => ReadonlyMap<string, {
        name: string;
        value: string;
        constant: boolean;
    }>;
    /** Whose they are, and which one of them is looked at. */
    whose: () => string;
    /** A value was tapped: ask for another. */
    edit: (_variable: string) => void;
    /** The plus was tapped. Resolves to a name that is free, or null. The variable made next is that sprite's own. */
    name: (_constant: boolean) => Promise<string | null>;
    /** Another name for a constant. Resolves to one that is free, or null. */
    rename: (_constant: string) => Promise<string | null>;
};
export type Board = Blockly.BlockSvg & {
    /** In order. One that is no variable of this sprite (any more) is not shown and not saved; it is kept for when deleting it is undone. */
    cells?: string[];
    /** Made at least this wide by hand, in units of the workspace. */
    asked?: number | undefined;
    /** What the lines were last made for. */
    laid?: string | undefined;
};
/** Checks of the two sockets that only a block that names a variable fits into: the one on a block that does something to it, and the foot of a board. */
export declare const NAMES = "la_cell";
export declare const boardsOf: (ws: Blockly.Workspace) => Board[];
/** The variables on a board, or the constants, in order. */
export declare const cellsOn: (b: Board) => string[];
/** What names this one, which is on a board of that type. */
export declare const nameBlock: (variable: string, board: string) => BlockState;
/** After blocks or variables came, went or changed, and every frame in which something may have: whose they are, and what each is. Not while a block is in the hand. The one in the palette is only there to be taken. */
export declare function paintBoards(ws: Blockly.WorkspaceSvg): void;
/** Once per workspace. */
export declare function setUpBoards(host: HTMLElement, ws: Blockly.WorkspaceSvg): void;
/** Copies of blocks, about to be put somewhere. A copy of a board is empty: its variables are on the board it was copied from. */
export declare function emptyBoards(blocks: BlockState[]): void;
export declare function registerBoardBlocks(): void;
