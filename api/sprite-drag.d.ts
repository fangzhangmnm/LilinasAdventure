export interface SpriteDragHooks {
    /** Something else has the hand. */
    busy: () => boolean;
    /** The row of a sprite: its scene, or null right under the app. */
    rowOf: (sprite: string) => string | null;
    moveTo: (sprite: string, row: string | null) => void;
}
/** `list` holds, one after another, the heads of the rows (`data-row`: a scene, or "" for the app), each followed by its cards (`.cell .card[data-id]`). */
export declare function createSpriteDrag(list: HTMLElement, h: SpriteDragHooks): void;
