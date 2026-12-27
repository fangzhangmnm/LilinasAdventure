import * as Blockly from "blockly/core";
export type Block = Blockly.BlockSvg;
export type Point = {
    x: number;
    y: number;
};
/** A press that moves further than this (px) before it is let go is a drag. */
export declare const DRAG = 6;
export interface How {
    /** The first block jumps to the mouse and the others keep their distance; or all of them move as the mouse does. */
    jump: boolean;
    /** The button is down already, and letting it go puts the blocks down. */
    pressed: boolean;
    /** Let go where it was pressed: they stay on the mouse until the next press. */
    clickHolds?: boolean;
    /** Something was done to the scripts for this (in the event group that is open now): giving up undoes it. */
    prepared?: boolean;
    /** The blocks as they are in the scripts: one from the palette is a copy. */
    started?: (blocks: Block[]) => void;
}
export interface Carrier {
    carry: (blocks: Block[], start: PointerEvent, how: How) => void;
    /** Puts a block from the palette down without a mouse. */
    put: (block: Block, where: Point, started?: (blocks: Block[]) => void) => void;
    /** Where the mouse is; null while it is a finger that touches the page. */
    mouse: () => PointerEvent | null;
    busy: () => boolean;
    /** Gives up: what hangs on the mouse goes back, or away. */
    giveUp: () => void;
    /** The part of the page where scripts are, without the palette. */
    ground: () => DOMRect;
    /** Over the scripts or the empty ground around them, not over a button, a scrollbar or a menu in front of them. */
    onGround: (e: PointerEvent) => boolean;
}
export declare function createCarrier(host: HTMLElement, ws: Blockly.WorkspaceSvg): Carrier;
export declare const within: (r: DOMRect, p: Point) => boolean;
