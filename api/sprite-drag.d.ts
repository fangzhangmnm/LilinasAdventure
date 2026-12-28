import { type Point } from "./carry.ts";
export interface SpriteDragHooks {
    /** Something else has the hand. */
    busy: () => boolean;
    /** The tab of a sprite: its scene, or null right under the director. */
    tabOf: (sprite: string) => string | null;
    /** Let go over the tab of another scene, or of the director (null). */
    moveTo: (sprite: string, tab: string | null) => void;
    /** What it will look like where it is held, middle on `at`; null: it cannot be put down there. */
    preview: (sprite: string, at: Point) => HTMLElement | null;
    /** Let go anywhere else on the page. */
    drop: (sprite: string, at: Point) => void;
}
/** `box` holds the sprites (`.card[data-id]`), `tabs` the tabs (`data-tab`: a scene, or "" for the director). */
export declare function createSpriteDrag(box: HTMLElement, tabs: HTMLElement, h: SpriteDragHooks): void;
