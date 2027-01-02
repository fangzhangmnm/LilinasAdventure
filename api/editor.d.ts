import type { PalettePlace, View } from "./view.ts";
import { type BlockState, type BlocksState } from "./project.ts";
import type { Read, Showing } from "./game-talk.ts";
import { type PlaceList } from "./sprite-places.ts";
/** A variable as Blockly has it. type: CONSTANT (board-blocks.ts), or nothing. */
export interface Listed {
    id: string;
    name: string;
    type: string;
}
export interface EditorHooks {
    /** How scripts are drawn to begin with. */
    view: View;
    /** The palette was made this wide (CSS pixels) by hand; null: as usual again. */
    palette: (width: number | null) => void;
    /** The palette was scrolled to here. Told all the while it moves. */
    shelf: (at: PalettePlace) => void;
    /** The suppliers whose stands are unfolded now. */
    unfolded: (keys: readonly string[]) => void;
    /** Scripts of the open sprite changed. */
    scripts: (scripts: BlocksState) => void;
    /** Variables were made, renamed or deleted. Return false to refuse; the editor then undoes it. */
    variables: (list: Listed[]) => boolean;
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
    /** `director`: the palette goes without what needs a scene. */
    open: (spriteId: string, scripts: BlocksState, variables: Listed[], director: boolean) => void;
    setRunning: (tops: ReadonlySet<string>) => void;
    /** Blocks that had something to complain about. */
    setWarned: (ids: ReadonlySet<string>) => void;
    /** Bring a block of the open sprite into view. */
    reveal: (blockId: string) => void;
    /** What stands in the open scripts for this block now; null: it is not there. */
    written: (blockId: string) => BlockState | null;
    /** Shows and picks what was written for this place of a table: that is what a block is or what a variable is given. "whole": it was worked out, and what is shown is all of that. Of several places that give the variable something, the next one each time. */
    showWritten: (of: {
        block: string;
    } | {
        variable: string;
    }, at: readonly number[] | null) => "found" | "whole" | "gone";
    /** Puts down a block where it is seen, and picks it. */
    put: (block: BlockState) => void;
    /** The block as it is drawn, in the open scripts or in the palette; null: it is in neither. */
    drawn: (blockId: string) => Element | null;
    /** Draw the scripts another way. Also when the editor has moved on the page. */
    setView: (view: View) => void;
    /** Where else blocks can be dropped: the other sprites, and the tabs. */
    setPlaces: (list: PlaceList) => void;
    /** Find a block by typing. */
    find: () => void;
    /** Keep a placement on the same undo stack as the open scripts. */
    placed: (apply: (forward: boolean) => void, undone?: boolean) => void;
    undo: () => void;
    redo: () => void;
    resize: () => void;
    /** What the menus in the palette can offer has changed. */
    messagesChanged: () => void;
    refreshPalette: () => void;
    /** True while a block or the workspace is being dragged. */
    busy: () => boolean;
    /** Include a just-blurred field in a synchronous file snapshot. */
    commitFields: () => void;
    /** The shared variables that the open scripts import, as they stand right now. */
    imports: () => ReadonlySet<string>;
    /** The boards show whose variables they are and what each is right now. */
    paintBoards: () => void;
    paintScopes: () => void;
    /** The game began, or was stopped. `clone`: one was looked at, and is gone with that. */
    playScopes: (on: boolean, clone?: boolean) => void;
    /** scope-blocks.ts. */
    scopeReads: () => Omit<Showing["reads"], "list">;
    feedScopes: (who: string, rate: number, of: Showing["reads"]["of"], rows: readonly Read[]) => void;
}
export declare function createEditor(host: HTMLElement, hooks: EditorHooks): Editor;
