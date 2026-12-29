import * as Blockly from "blockly/core";
import { type BlockState } from "./project.ts";
/** Filled in by the app. */
export declare const boards: {
    /** The variables that belong to whoever's scripts are open and to nobody else, by id: the name, and what the one that is looked at has for it right now, in words. */
    own: () => ReadonlyMap<string, {
        name: string;
        value: string;
    }>;
    /** Whose they are, and which one of them is looked at. */
    whose: () => string;
    /** A value was tapped: ask for another. */
    edit: (_variable: string) => void;
    /** The plus was tapped. Resolves to a name that is free, or null. The variable made next is that sprite's own. */
    name: () => Promise<string | null>;
};
export type Board = Blockly.BlockSvg & {
    /** In order. One that is no variable of this sprite (any more) is not shown and not saved; it is kept for when deleting it is undone. */
    cells?: string[];
    /** What the lines were last made for. */
    laid?: string | undefined;
};
/** Checks of the two sockets that only a block that names a variable fits into: the one on a block that does something to it, and the foot of a board. */
export declare const NAMES = "la_cell";
export declare const boardsOf: (ws: Blockly.Workspace) => Board[];
/** The variables on a board, in order. */
export declare const cellsOn: (b: Board) => string[];
/** The variables that are on a board of these scripts. The others are in the palette. */
export declare const onBoards: (ws: Blockly.Workspace) => Set<string>;
/** The block that names this variable. */
export declare const nameBlock: (variable: string) => BlockState;
/** Every frame in which something may have changed: whose they are, and what each is. Not while a block is in the hand. The one in the palette is only there to be taken. */
export declare function paintBoards(ws: Blockly.WorkspaceSvg): void;
/** After blocks or variables came, went or changed. Returns whether the palette has other variables to offer now. */
export declare function syncBoards(ws: Blockly.WorkspaceSvg): boolean;
/** Once per workspace. */
export declare function setUpBoards(ws: Blockly.WorkspaceSvg): void;
/** Copies of blocks, about to be put somewhere. A copy of a board is empty: its variables are on the board it was copied from. */
export declare function emptyBoards(blocks: BlockState[]): void;
export declare function registerBoardBlocks(): void;
