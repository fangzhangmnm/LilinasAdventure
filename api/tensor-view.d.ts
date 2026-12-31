import { type Shape, type Value } from "./tensor/index.ts";
/** `column`: null when there is one axis only. `page`: null when there is none left to turn. */
export interface View {
    readonly row: number;
    readonly column: number | null;
    readonly page: number | null;
    readonly at: readonly number[];
}
/** How much of an axis of that length is seen at a time. */
export type Reach = (length: number) => number;
/** As numbers: all of a short one. */
export declare const NUMBERS: Reach;
/** As a picture. */
export declare const DOTS: Reach;
/** The last two axes are rows and columns, as in a matrix; the one before them has the pages. */
export declare function viewOf(shape: Shape): View;
/** The same one, when that goes with this shape. */
export declare const fitted: (v: View, shape: Shape) => View;
export declare const goTo: (v: View, shape: Shape, at: readonly number[]) => View;
export declare const moved: (v: View, shape: Shape, axis: number, by: number) => View;
/** This axis has the rows from now on, or the columns. The one that had them takes its part: nothing is seen twice, and the place stays the same. */
export declare function withRole(v: View, role: "row" | "column" | "page", axis: number): View;
/** The part of an axis that is seen: from where on, and how many. */
export declare function stretchOf(length: number, i: number, reach: Reach): {
    from: number;
    count: number;
};
export interface Frame {
    top: number;
    left: number;
    rows: number;
    columns: number;
}
export declare function frameOf(v: View, shape: Shape, reach: Reach): Frame;
/** The place in that row and that column, counted along the whole axes. */
export declare const placeAt: (v: View, i: number, j: number) => number[];
export declare const rowAndColumn: (v: View, at: readonly number[]) => [number, number];
/** Whether it is on the page that is open. */
export declare const onPage: (v: View, at: readonly number[]) => boolean;
/** All that are seen, row by row. */
export declare function placesSeen(v: View, shape: Shape, reach: Reach): number[][];
/** Whether there is more than can be seen at once. */
export declare const hasMore: (shape: Shape, reach: Reach) => boolean;
/** The next page, or the one before. With two axes the pages are the stretches, one next to the other and then the ones below. At the end it stays where it is. */
export declare function turned(v: View, shape: Shape, by: 1 | -1, reach: Reach): View;
/** The index, with a stretch where there is one and ":" where there is all of an axis. */
export declare const wordsOf: (v: View, shape: Shape, reach: Reach) => string;
/** What is seen, as rows and columns. The rest is not touched. */
export declare function partOf(x: Value, v: View, reach: Reach): Value;
