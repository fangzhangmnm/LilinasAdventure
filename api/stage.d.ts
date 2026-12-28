import { type Point } from "./geometry.ts";
import type { Variable } from "./project.ts";
import { type Vm, type VmSprite } from "./vm.ts";
export interface StageHooks {
    vm: () => Vm;
    image: (costumeId: string) => CanvasImageSource;
    /** What to call a variable in its readout. */
    label: (v: Variable) => string;
    can: (action: "playPointer" | "dragSprite" | "moveEye") => boolean;
    /** The camera of the scene that is being put together. */
    camera: () => Point;
    /** How strongly this one is drawn, 0 to 1; 0: it is not here, and cannot be picked up. */
    presence: (s: VmSprite) => number;
    /** What is drawn on top for whoever is putting things in place; null: only what the player sees. */
    marks: () => Marks | null;
    /** The pointer was let go of the sprite (or the clone of it) it went down on, dragged or not. */
    picked: (spriteId: string) => void;
    /** A sprite was moved by hand; `done` on release. */
    moved: (done: boolean) => void;
    /** Nothing in the project changed, but the picture or where() did. */
    looked: () => void;
}
export interface Marks {
    /** The sprite whose scripts are open; null: they are those of a scene or of the app. */
    sprite: VmSprite | null;
    /** The colour of a collision category while collision shapes are shown, else null. */
    shapeColour: ((category: string) => string) | null;
}
export interface Stage {
    draw: () => void;
    /** The same picture on another canvas, at that canvas's own size. */
    drawOn: (other: HTMLCanvasElement) => void;
    resize: () => void;
    /** Look where the project's camera looks, and go on doing so until the view is moved by hand. */
    follow: () => void;
    following: () => boolean;
    /** How many screens are looked at, across: 1, 2, 3 or 4. */
    screens: () => number;
    /** One more or one less. Nothing else zooms: not the wheel, not two fingers. */
    setScreens: (n: number) => void;
    /** Where in the world the pointer is, while things are put in place; null: it is not on the stage. */
    where: () => Point | null;
}
/** Screens across, one step at a time: enough to find what is off the stage, and never bigger than in the game. */
export declare const MOST_SCREENS = 4;
export declare function createStage(canvas: HTMLCanvasElement, hooks: StageHooks): Stage;
