import { ContinuousCategory, ContinuousToolbox } from "@blockly/continuous-toolbox";
import * as Blockly from "blockly/core";
import type { PalettePlace } from "./view.ts";
export declare const PALETTE = "LilinaPalette", SHELF_LIST = "LilinaShelfList", SUPPLIER_NAME = "supplier";
/** The bar over the list and the palette (shelf-top.ts): both begin under it. The list is told in styles.css. */
export declare const TOP = 46;
/** What the small line over it says. `row`: it is the first of several. */
export declare function captionOf(b: Blockly.Block, row?: readonly string[]): string | undefined;
/** The names on the left. The palette never closes, so one of them is always the one it shows: pressing that one goes back to where it begins. */
declare class ShelfList extends ContinuousToolbox {
    /** Every supplier with its stands, as they are in the list. */
    suppliers(): {
        name: string;
        stands: StandButton[];
    }[];
    /** To where a stand begins. Of one that is folded up, its supplier is what is seen in the list. */
    goTo(stand: StandButton): void;
    /** The names of the suppliers are in the palette as well; of one that is a single stand it is the name of that. The plugin calls this without `this`. */
    protected convertToolboxItemToFlyoutItems(item: Blockly.IToolboxItem): Blockly.utils.toolbox.FlyoutItemInfoArray;
    /** Each supplier that can be folded up, with its stands. */
    private folds;
    /** What is folded up is still in the palette, and can be scrolled to: then its supplier is the one that is lit. Only a press opens one or shuts it, for what is under it moves. */
    private showFolds;
    render(what: Blockly.utils.toolbox.ToolboxInfo): void;
    protected selectItem_(before: Blockly.ISelectableToolboxItem | null, now: Blockly.ISelectableToolboxItem): void;
    /** Not after every change to a block, as the plugin has it: what is in the palette does not follow from that, and making all of it again takes long enough to be felt. */
    refreshSelection(): void;
    /** Made again: what is in it is not the same any more. */
    refresh(): void;
    clearSelection(): void;
    protected onClick_(e: PointerEvent): void;
}
/** A button: the picture of the stand on its colour, and its name, which is shorter here if it has to be. */
declare class StandButton extends ContinuousCategory {
    private get stand();
    /** Its picture and its name once more, to press. */
    again(): HTMLButtonElement;
    /** The only one of its supplier. */
    get alone(): boolean;
    createIconDom_(): Element;
    createLabelDom_(name: string): Element;
    protected createDom_(): HTMLDivElement;
}
/** After the page gave the scripts more room, or less. */
export declare function resizeWithPalette(ws: Blockly.WorkspaceSvg): void;
/** Before all blocks get another look: those off the page cannot be measured. */
export declare function dropKept(ws: Blockly.WorkspaceSvg): void;
export declare function refreshPalette(ws: Blockly.WorkspaceSvg): void;
/** Before the workspace is made. `width`: null, as usual; `at`: null, from the top. `open`: the suppliers that are unfolded. `told.shelf` is told where it is after every scroll, `told.unfolded` what is open after every press. */
export declare function registerPalette(width: number | null, at: PalettePlace | null, open: readonly string[], told: {
    shelf: (at: PalettePlace) => void;
    unfolded: (keys: readonly string[]) => void;
}): void;
/** For the bar over it and what is shown in its place (shelf-top.ts). `moved` is told where it is, and how wide, in CSS pixels. */
export declare function overPalette(ws: Blockly.WorkspaceSvg, told: {
    moved: (left: number, width: number) => void;
    filled: () => void;
    listPressed: () => void;
}): ShelfList;
/** The edge to take hold of. Twice on it: as wide as usual again. `changed` is told once, on letting go. */
export declare function letPaletteWiden(host: HTMLElement, ws: Blockly.WorkspaceSvg, label: string, changed: (width: number | null) => void): void;
export {};
