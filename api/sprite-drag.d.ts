import { type Point } from "./carry.ts";
export interface CardDragHooks {
    /** Something else has the hand. */
    busy: () => boolean;
    /** Let go among the others: the ids of all of them as they are now. */
    sorted: (order: string[]) => void;
    /** The rest is for sprites. The scene one is in. */
    tabOf?: (id: string) => string | undefined;
    /** Let go over the card of another scene. */
    moveTo?: (id: string, tab: string) => void;
    /** What it will look like where it is held, middle on `at`; null: it cannot be put down there. */
    preview?: (id: string, at: Point) => HTMLElement | null;
    /** Where it is thrown away. */
    bin?: {
        element: HTMLElement;
        drop: (id: string) => void;
    };
    /** Let go anywhere else on the page. */
    drop?: (id: string, at: Point) => void;
}
/** `box` holds the cards that change places (`[data-sort]`, with `data-id`), `tabs` those of the scenes (`data-tab`). */
export declare function createCardDrag(box: HTMLElement, tabs: HTMLElement, h: CardDragHooks): void;
