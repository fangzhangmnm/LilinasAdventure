import { type Point } from "./geometry.ts";
import type { Variable } from "./project.ts";
import type { Vm, VmSprite } from "./vm.ts";
export interface StageHooks {
    vm: () => Vm;
    image: (costumeId: string) => HTMLImageElement;
    /** What to call a variable in its readout. */
    label: (v: Variable) => string;
    /** What to call whoever says something; nothing: it is told, by a scene. */
    nameOf: (spriteId: string) => string;
    /** Whether variables, or messages, have their readouts at all, on the stage and in the film of it (view.ts). */
    readouts: (of: "variables" | "messages") => boolean;
}
/** Of the editor: putting things in place. */
export interface Editing {
    can: (action: "playPointer" | "dragSprite" | "moveEye") => boolean;
    /** The scene that is being put together. Each is looked at in its own way. */
    scene: () => string;
    /** Its camera. */
    camera: () => Point;
    /** Whether this one is here: drawn, and to be picked up. */
    present: (s: VmSprite) => boolean;
    /** What is drawn on top for whoever is putting things in place; null: only what the player sees. */
    marks: () => Marks | null;
    /** The pointer was let go of the sprite, or the clone of one, it went down on, dragged or not. */
    picked: (sprite: VmSprite) => void;
    /** A sprite was moved by hand; `done` on release. */
    moved: (done: boolean) => void;
    /** The sprite is in the hand, which is there on the page (null: it is in no hand any more). true: that is over its box. */
    overBox: (s: VmSprite, at: Point | null) => boolean;
    /** It was let go there, over the box, and is back where it stood before. */
    boxed: (s: VmSprite, at: Point) => void;
    /** Nothing in the project changed, but the picture or where() did. */
    looked: () => void;
}
export interface Marks {
    /** The sprite whose scripts are open, or the clone of it that is looked at; null: they are those of a scene or of the app. */
    sprite: VmSprite | null;
    /** The colour of a collision category while collision shapes are shown, else null. */
    shapeColour: ((category: string) => string) | null;
}
export interface Stage {
    draw: () => void;
    /** The same picture on another canvas, at that canvas's own size. */
    drawOn: (other: HTMLCanvasElement) => void;
    resize: () => void;
    /** Look where the camera of the scene looks, and go on doing so until the view is moved by hand. */
    follow: () => void;
    /** The same for every scene: another project is here. */
    forget: () => void;
    /** Put this one in the middle of the view, and let its frame blink. */
    find: (s: VmSprite) => void;
    /** Where in the world that place on the page is, while things are put in place; null: it is not on the stage. */
    at: (client: Point) => Point | null;
    /** Where on the page that place in the world is, on the stage or past its edge. */
    onPage: (p: Point) => Point;
    /** CSS pixels for one unit of the world, while things are put in place. */
    unit: () => number;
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
export declare function createStage(canvas: HTMLCanvasElement, game: StageHooks, editing?: Editing): Stage;
