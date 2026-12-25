import { type Vm } from "./vm.ts";
export interface StageHooks {
    vm: () => Vm;
    image: (costumeId: string) => CanvasImageSource;
    /** Sprites can be dragged while editing, not while the stage is enlarged. */
    draggable: () => boolean;
    /** A sprite was moved by hand; `done` on release. */
    moved: (spriteId: string, done: boolean) => void;
}
export interface Stage {
    draw: () => void;
    resize: () => void;
    dragging: () => string | null;
}
export declare function createStage(canvas: HTMLCanvasElement, hooks: StageHooks): Stage;
