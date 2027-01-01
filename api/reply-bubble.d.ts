import { type Many } from "./values.ts";
interface More {
    image?: {
        src: string;
        pixelated: boolean;
    }; /** How many things there are to read. */
    parts?: number;
    open?: () => void;
}
/** There is one at a time. */
export declare const hush: () => void;
export declare function answer(what: string | HTMLElement, at: DOMRect, { image, parts, open }?: More): void;
/** A table with one axis or more, said in a bubble. `open`: it was pressed. */
export declare function answerTable(value: Many, at: DOMRect, open: () => void): void;
export {};
