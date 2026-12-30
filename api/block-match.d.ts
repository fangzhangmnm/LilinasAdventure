/** What is compared: no spaces, no capitals, full-width letters and signs as the plain ones, and signs as the blocks write them. */
export declare function plain(text: string): string;
/** Smaller fits better; null does not fit. All of it, then the beginning, then a piece, then (if `apart`) the same letters
    further apart. What only sounds like it (pinyin) comes after what is written like it. Both sides have been through plain(). */
export declare function fit(typed: string, words: string, apart?: boolean): number | null;
export interface Named<R> {
    /** What is always on the block, then other names for it: any one of these may fit. */
    names: string[];
    /** The row for the block as the palette has it. */
    row: R;
    /** The block with something else picked in a menu. Offered when the name alone does not fit: "sin", a sprite, a variable. */
    picks: {
        names: string[];
        row: R;
    }[];
}
/** The rows that fit, best first; those that fit equally well stay in the order of the palette. Nothing typed: every block once. */
export declare function search<R>(typed: string, all: Named<R>[]): R[];
