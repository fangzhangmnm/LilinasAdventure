import type { Variable } from "./project.ts";
import { type Vm } from "./vm.ts";
export interface StageHooks {
    vm: () => Vm;
    image: (costumeId: string) => CanvasImageSource;
    /** What to call a variable in its readout. */
    label: (v: Variable) => string;
    /** Whether a sprite may be dragged right now. While it may, a click is one only once the pointer is let go without having moved. */
    draggable: () => boolean;
    /** The colour of a collision category while collision shapes are shown, else null. */
    shapeColour: () => ((category: string) => string) | null;
    /** The pointer was let go of the sprite (or the clone of it) it went down on, dragged or not. */
    picked: (spriteId: string) => void;
    /** A sprite was moved by hand; `done` on release. */
    moved: (done: boolean) => void;
}
export interface Stage {
    draw: () => void;
    /** The same picture on another canvas, at that canvas's own size. */
    drawOn: (other: HTMLCanvasElement) => void;
    resize: () => void;
}
export declare function createStage(canvas: HTMLCanvasElement, hooks: StageHooks): Stage;
