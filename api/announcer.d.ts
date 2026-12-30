import type { Diagnostic } from "./diagnostics.ts";
/** Something that can be seen: how big it is, and a point where nothing lies over it. */
export interface Spot {
    box: DOMRect;
    x: number;
    y: number;
}
export interface AnnouncerHooks {
    /** The block, if it is in sight. */
    block: (d: Diagnostic) => Spot | null;
    /** The card of the director, if it is in sight. */
    director: () => Spot | null;
    /** The words together with whose they are: for those who do not see the block. */
    told: (d: Diagnostic) => string;
    /** Goes to the block; null: there is nowhere to go. */
    show: (d: Diagnostic) => (() => void) | null;
    /** What bubbles of blocks stay inside of. */
    scripts: HTMLElement;
    /** Something is being dragged: nobody speaks. */
    busy: () => boolean;
}
export interface Announcer {
    hear: (all: readonly Diagnostic[]) => void;
    look: () => void;
}
/** Where `e` can be seen, if it can; `face`: the part of it to point at. What is said here is not in the way. */
export declare function inSight(e: Element, face?: Element): Spot | null;
export declare function createAnnouncer(hooks: AnnouncerHooks): Announcer;
