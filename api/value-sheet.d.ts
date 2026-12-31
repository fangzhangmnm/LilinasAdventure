import { type Frame, type View } from "./tensor-view.ts";
import { type Scalar, type Value } from "./tensor/index.ts";
import { type Many } from "./values.ts";
/** `picked`: the place in the view was pressed, or gone to. */
/** `dot`: how large a dot is, null for as large as shows all of it, or as much as there can be. */
export interface Look {
    view: View;
    picked: boolean;
    pixels: boolean;
    dot: number | null;
}
export interface Doing {
    pick: (at: number[]) => void;
    /** A finger went sideways over what is all there. */
    turn: (by: 1 | -1) => void;
    /** The window stands somewhere else. */
    slid: () => void;
    dots: (part: Value) => {
        width: number;
        height: number;
        data: Uint8ClampedArray<ArrayBuffer>;
    };
}
export interface Sheet {
    box: HTMLElement;
    /** `to`: the picked place has to be in sight. */
    draw: (look: Look, to: boolean) => void;
    /** Puts the corner of the window at this row and column. */
    slideTo: (row: number, column: number) => void;
    frame: () => Frame;
    /** How large a dot is right now, and how large when nobody makes it larger. */
    dot: () => number;
    fit: () => number;
    /** There is something in making it larger: with a few numbers the dots are large as they are. */
    zooms: () => boolean;
    /** All rows and columns are there. */
    whole: () => boolean;
}
/** What a place says of itself: all its digits; in a picture also what its colour stands for. */
export declare function readingOf(at: readonly number[], x: Scalar, pixels: boolean): string;
export declare function createSheet(value: Many, room: () => {
    width: number;
    height: number;
}, doing: Doing): Sheet;
