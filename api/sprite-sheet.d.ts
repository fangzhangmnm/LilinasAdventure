import type { Costume, Sound, SpriteKind } from "./project.ts";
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
export interface SpriteSheetHooks {
    /** A scene and the app have no picture; the app also keeps its name and stays. */
    kind: SpriteKind;
    name: string;
    rename: (name: string) => void;
    /** Where it can be, by id (null: right under the app), and where it is; null: there is nothing to choose. */
    scenes: {
        list: {
            id: string | null;
            name: string;
        }[];
        now: string | null;
        moveTo: (id: string | null) => void;
    } | null;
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
    setUnits: (id: string, units: number) => Promise<void>;
    /** Open the sheet for its collision shapes. */
    collision: (id: string, done: () => void) => void;
    removeCostume: (id: string) => void;
    addCostumes: (files: File[]) => Promise<void>;
    /** `seconds` is null when this device cannot play it. */
    sounds: () => {
        sound: Sound;
        seconds: number | null;
    }[];
    hear: (s: Sound) => void;
    renameSound: (id: string, name: string) => void;
    removeSound: (id: string) => void;
    addSounds: (files: File[]) => Promise<void>;
    addBuiltInSound: (index: number) => Promise<void>;
    builtInSounds: readonly Sound[];
    /** Stop what `hear` started. */
    hush: () => void;
    /** Resolves to true when it is gone. */
    removeSprite: () => Promise<boolean>;
}
export declare function spriteSheet(h: SpriteSheetHooks): void;
