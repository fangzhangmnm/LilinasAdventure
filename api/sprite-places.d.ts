import * as Blockly from "blockly/core";
import type { BlockState } from "./project.ts";
export interface PlaceList {
    /** Whoever gets a copy of what is dropped on `element`. */
    holders: {
        id: string;
        element: HTMLElement;
    }[];
    /** The tabs behind the one in front. */
    tabs: {
        element: HTMLElement;
        turn: () => void;
    }[];
}
/** Replaces the places. They are measured each time a drag begins, and here if one is under way. */
export declare function createPlaces(ws: Blockly.WorkspaceSvg, isNew: (b: Blockly.BlockSvg) => boolean, give: (sprite: string, block: BlockState) => void): (list: PlaceList) => void;
