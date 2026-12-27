import type { CollisionShape } from "./geometry.ts";
import type { CollisionCategory } from "./project.ts";
/** By its place in the project's list; the stage and the sheet show the same one. */
export declare const categoryColour: (list: readonly CollisionCategory[], id: string) => string;
export interface CollisionSheetHooks {
    costumeName: string;
    png: string;
    /** Of the picture, in its pixels; `box` is the opaque part, null when there is nothing to see. */
    width: number;
    height: number;
    unitsPerPixel: number;
    box: {
        x0: number;
        y0: number;
        x1: number;
        y1: number;
    } | null;
    shapes: () => readonly CollisionShape[];
    set: (shapes: CollisionShape[]) => void;
    categories: () => readonly CollisionCategory[];
    /** Asks for a name. The id of the category to use, or null. */
    newCategory: () => Promise<string | null>;
    renameCategory: (id: string) => Promise<void>;
    removeCategory: (id: string) => void;
    /** Null when the sprite has no other costume. */
    useForAll: (() => Promise<void>) | null;
}
export declare function collisionSheet(h: CollisionSheetHooks): void;
