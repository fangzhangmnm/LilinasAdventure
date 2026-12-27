import { type BlockState, type BlocksState } from "./project.ts";
import { type PlaceList } from "./sprite-places.ts";
export interface EditorHooks {
    /** Whether nested mathematics starts out as formulas. */
    formulas: boolean;
    /** Whether a loop or an if starts out with a bar that closes it. */
    bars: boolean;
    /** Scripts of the open sprite changed. */
    scripts: (scripts: BlocksState) => void;
    /** The "new variable" button. Resolves to a free name, or null. */
    newVariable: () => Promise<string | null>;
    /** Variables were made, renamed or deleted. Return false to refuse; the editor then undoes it. */
    variables: (list: {
        id: string;
        name: string;
    }[]) => boolean;
    /** Blocks were dropped on the card of another sprite. */
    give: (spriteId: string, block: BlockState) => void;
    /** A stack was double-tapped. One tap only selects. */
    runStack: (topId: string) => void;
    /** A block in the palette was double-tapped. */
    runPalette: (block: BlockState) => void;
    /** A reporter was double-tapped; `at` is where to show the answer. */
    runReporter: (block: BlockState, at: DOMRect) => void;
}
export interface Editor {
    open: (spriteId: string, scripts: BlocksState, variables: {
        id: string;
        name: string;
    }[]) => void;
    setRunning: (tops: ReadonlySet<string>) => void;
    /** Blocks that had something to complain about. */
    setWarned: (ids: ReadonlySet<string>) => void;
    /** Bring a block of the open sprite into view. */
    reveal: (blockId: string) => void;
    /** Show nested mathematics as formulas, or leave it as blocks. */
    setFormulas: (on: boolean) => void;
    /** Close loops and ifs with a bar, as in Scratch, or only move their inside in. */
    setBars: (on: boolean) => void;
    /** The cards of the other sprites, where blocks can be dropped. */
    setPlaces: (list: PlaceList) => void;
    /** Find a block by typing. */
    find: () => void;
    undo: () => void;
    redo: () => void;
    resize: () => void;
    /** What the menus in the palette can offer has changed. */
    refreshPalette: () => void;
    /** True while a block or the workspace is being dragged. */
    busy: () => boolean;
}
export declare function createEditor(host: HTMLElement, hooks: EditorHooks): Editor;
