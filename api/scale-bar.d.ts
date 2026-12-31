import { type Scale } from "./tensor-colours.ts";
/** `most`: what has the full colour right now. */
export type Now = Scale & {
    most: number;
};
/** In a few letters, with how many tables have it together. */
export declare const scaleText: ({ decades, lock, most }: Now, together?: number) => string;
/** `beside`: what else is in the first row. */
export declare function scaleBar(now: () => Now, change: (to: Scale) => void, beside?: HTMLElement[]): {
    box: HTMLElement;
    show: () => void;
};
