import { type Frame, type View } from "./tensor-view.ts";
import { type Value } from "./tensor/index.ts";
import { type Many } from "./values.ts";
/** `picked`: the place in the view was pressed, or gone to. */
export interface Look {
    view: View;
    picked: boolean;
    pixels: boolean;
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
    /** All rows and columns are there. */
    whole: () => boolean;
}
export declare function createSheet(value: Many, room: () => {
    width: number;
    height: number;
}, doing: Doing): Sheet;
