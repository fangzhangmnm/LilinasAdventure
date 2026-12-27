import * as Blockly from "blockly/core";
import type { BlockState } from "./project.ts";
export type PlaceList = {
    id: string;
    card: HTMLElement;
}[];
/** Replaces the places. They are measured each time a drag begins. */
export declare function createPlaces(ws: Blockly.WorkspaceSvg, isNew: (b: Blockly.BlockSvg) => boolean, give: (sprite: string, block: BlockState) => void): (list: PlaceList) => void;
