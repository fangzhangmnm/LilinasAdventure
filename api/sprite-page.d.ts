import type { Costume, Sound, SpriteKind } from "./project.ts";
import type { PictureValue } from "./values.ts";
export declare function icon(id: string): SVGSVGElement;
/** The file chooser has to open from the tap itself, so the pictures are picked in here. */
export declare function addSpriteSheet(builtIn: readonly {
    name: string;
    costumes: Costume[];
}[], add: {
    builtIn: (index: number) => void;
    blank: () => void;
    pictures: (files: File[]) => void;
}): void;
export interface SpritePageHooks {
    /** A scene and the app have no picture; the app also stays. */
    kind: SpriteKind;
    /** Its costumes as they are now; `width` and `height` in stage units at size 100. */
    costumes: () => {
        costume: Costume;
        current: boolean;
        blank: boolean;
        width: number;
        height: number;
        shapes: number;
    }[];
    use: (id: string) => void;
    turnRound: (id: string) => Promise<void>;
    /** Ask how large it is and whether it is pixel art. */
    resize: (id: string) => Promise<void>;
    /** Open the sheet for its collision shapes. */
    collision: (id: string, done: () => void) => void;
    removeCostume: (id: string) => void;
    addCostumes: (files: File[]) => Promise<void>;
    /** The table it wears as its costume just now, as pixels; null: none. */
    painted: () => Promise<PictureValue | null>;
    /** Makes a costume of its own of that. */
    keepPainted: (p: PictureValue) => Promise<void>;
    /** `seconds` is null when this device cannot play it. */
    sounds: () => {
        sound: Sound;
        seconds: number | null;
    }[];
    hear: (s: Sound) => void;
    renameSound: (id: string, name: string) => void;
    /** Open the sheet for where it loops. */
    loop: (id: string, done: () => void) => void;
    removeSound: (id: string) => void;
    addSounds: (files: File[]) => Promise<void>;
    addBuiltInSound: (index: number) => Promise<void>;
    builtInSounds: readonly Sound[];
    /** Stop what `hear` started. */
    hush: () => void;
    /** Of a sprite: its own variables, and which of them can be given to a new one of it. */
    births?: () => {
        id: string;
        name: string;
        on: boolean;
    }[];
    /** Returns whether it is so now. */
    setBirth?: (id: string, on: boolean) => boolean;
    /** Of the app: what belongs to the project, and the collision categories of all of it. */
    project?: () => HTMLElement[];
    categories?: {
        list: () => {
            id: string;
            name: string;
            colour: string;
        }[];
        add: () => Promise<void>;
        rename: (id: string) => Promise<void>;
        remove: (id: string) => void;
    };
    /** Of a scene. */
    colour?: {
        now: string;
        set: (colour: string) => void;
    };
    /** Why it cannot be deleted, where that is so. */
    stays?: string;
    removeSprite: () => void;
}
export interface SpritePage {
    box: HTMLElement;
    /** It wears this one now: scripts may change it while the page is there. */
    wears: (costumeId: string) => void;
    /** Look whether it wears a table. */
    look: () => void;
}
/** `page`: one of the two beside the scripts. */
export declare function spritePage(h: SpritePageHooks, page: "looks" | "sounds"): SpritePage;
