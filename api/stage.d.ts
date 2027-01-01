import { type Camera, type Point } from "./geometry.ts";
import { type Pen, type Sheet } from "./canvas.ts";
import type { Field, Touch } from "./game-talk.ts";
import type { Variable } from "./project.ts";
import { type Eye } from "./stage-eye.ts";
import type { Vm, VmSprite } from "./vm.ts";
export interface StageHooks {
    vm: () => Vm;
    image: (costumeId: string) => ImageBitmap;
    pixelated: (costumeId: string) => boolean;
    /** What to call a variable in its readout. */
    label: (v: Variable) => string;
    /** What to call whoever says something; nothing: it is told, by a scene. */
    nameOf: (spriteId: string) => string;
    /** Whether variables, or messages, have their readouts at all, on the stage and in the film of it (view.ts). */
    readouts: (of: "variables" | "messages") => boolean;
    /** playPointer: the pointer is the game's. The others are for putting things in place. With dragSprite as well, one that is dragged is put somewhere, and one that is only pressed is clicked in the game once it is let go. */
    can: (action: "playPointer" | "dragSprite" | "moveEye") => boolean;
    /** The scene that is being put together. Each is looked at in its own way. */
    scene: () => string;
    /** Its camera. */
    camera: () => Camera;
    /** Whether this one is here: drawn, and to be picked up. */
    present: (s: VmSprite) => boolean;
    /** What is drawn on top for whoever is putting things in place; null: only what the player sees. */
    marks: () => Marks | null;
    /** The pointer was let go of the sprite, or the clone of one, it went down on, dragged or not. */
    picked: (sprite: VmSprite) => void;
    /** The sprite is in the hand; null: it is in no hand any more. */
    carried: (s: VmSprite | null) => void;
    /** A sprite was moved by hand, and let go. */
    moved: () => void;
    /** It was let go over the box, there on the page, and is back where it stood before. */
    boxed: (s: VmSprite, at: Point) => void;
    /** Nothing in the project changed, but the picture or where() did. */
    looked: () => void;
}
export interface Marks {
    /** The sprite whose scripts are open, or the clone of it that is looked at; null: they are those of a scene or of the app. */
    sprite: VmSprite | null;
    /** The colour of a collision category while collision shapes, and rays, are shown, else null. */
    shapeColour: ((category: string) => string) | null;
}
export interface Stage {
    draw: () => void;
    /** What the player sees, whatever is on the screen here, on another canvas, at that canvas's own size. */
    drawOn: (sheet: Sheet, pen: Pen) => void;
    /** So wide it is on the page, in CSS pixels, with so many real ones to each. */
    room: (width: number, dpr: number) => void;
    touch: (t: Touch) => void;
    /** Where the player types, in the picture that was drawn last; null: nothing is to be typed, or whoever asks is not here. */
    field: () => Field | null;
    /** Look where the camera of the scene looks, and go on doing so until the view is moved by hand. */
    follow: () => void;
    /** Put this one in the middle of the view, and let its frame blink. */
    find: (s: VmSprite) => void;
    /** What the scene that is put together is looked at with. */
    eye: () => Eye;
    following: () => boolean;
    /** One screen more to be looked at across, or one less, from 1 to MOST_SCREENS. Nothing else zooms: not the wheel, not two fingers. */
    zoom: (by: 1 | -1) => void;
    /** Where in the world the pointer is, while things are put in place; null: it is not on the stage. */
    where: () => Point | null;
}
export declare function createStage(canvas: Sheet, hooks: StageHooks): Stage;
