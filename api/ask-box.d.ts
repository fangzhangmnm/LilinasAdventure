import type { Field } from "./game-talk.ts";
export interface AskBox {
    /** `unit`: CSS pixels for one unit of the stage. null: nothing is asked. */
    show: (at: Field | null, unit: number) => void;
}
/** Next to the canvas, in what it stands in, which is as it is for a full screen. `mayFocus`: nobody is typing anywhere else, so what is typed from now on can be for this. */
export declare function createAskBox(canvas: HTMLCanvasElement, mayFocus: () => boolean, typed: (n: number, text: string) => void, done: (n: number, text: string) => void): AskBox;
