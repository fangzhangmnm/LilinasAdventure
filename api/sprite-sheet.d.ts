import type { Costume } from "./project.ts";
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
    name: string;
    rename: (name: string) => void;
    /** Its costumes as they are now; `width` and `height` in stage units at size 100. */
    costumes: () => {
        costume: Costume;
        current: boolean;
        blank: boolean;
        width: number;
        height: number;
    }[];
    use: (id: string) => void;
    turnRound: (id: string) => Promise<void>;
    setUnits: (id: string, units: number) => Promise<void>;
    removeCostume: (id: string) => void;
    addCostumes: (files: File[]) => Promise<void>;
    /** Resolves to true when it is gone. */
    removeSprite: () => Promise<boolean>;
}
export declare function spriteSheet(h: SpriteSheetHooks): void;
