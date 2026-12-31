/** How long each axis is. No axes, []: a plain number. */
export type Shape = readonly number[];
export interface Layout {
    readonly shape: Shape;
    readonly strides: readonly number[];
    readonly offset: number;
}
/** One axis of one of the tensors that were handed in, both counted from 0. */
export interface AxisAt {
    readonly operand: number;
    readonly axis: number;
    readonly length: number;
}
/** The shapes do not go with what was asked. `axes` are the ones that do not fit, so that whoever shows it can point at them. */
export declare class ShapeError extends Error {
    readonly axes: readonly AxisAt[];
    constructor(message: string, axes?: readonly AxisAt[]);
}
export declare const sizeOf: (shape: Shape) => number;
/** The last axis lies closest together, as in NumPy and C. */
export declare function rowMajor(shape: Shape): number[];
export declare function checkShape(shape: Shape): void;
export declare function checkAxis(axis: number, rank: number): void;
/** In order and equally far apart: read on from the offset, every so many, and there is every element. How many that is; null: they do not lie like that. 1: without a gap; 2: half of a complex one (`pair` in tensor.ts). */
export declare function spacing({ shape, strides }: Layout): number | null;
/** What to keep of one axis. A number: only that index, and the axis is gone. from, count, step: so many of them, every step-th (below 0: backwards), and the
    axis stays, even with one left on it. null: all of it. */
export type Cut = number | {
    readonly from: number;
    readonly count: number;
    readonly step?: number;
} | null;
/** Axes that no cut is given for stay whole. */
export declare function cut(layout: Layout, cuts: readonly Cut[]): Layout;
/** Axis d of what comes out is axis order[d] of what goes in. */
export declare function permuted({ shape, strides, offset }: Layout, order: readonly number[]): Layout;
/** The shape they all stretch to. They are lined up at the last axis; an axis of length 1, or none at all, goes along with any length: as in NumPy. */
export declare function commonShape(shapes: readonly Shape[]): number[];
/** Stretched: along an axis that was not there or had length 1, the same element again and again, none of them copied. */
export declare function stretched({ shape, strides, offset }: Layout, to: Shape): Layout;
type Row = (at: readonly number[], steps: readonly number[], count: number) => void;
/** Goes over every index of the shape, the last axis fastest, in several layouts at once. `row` is told where a run of elements begins in each of them, how
    far apart they are there, and how many: the loop over the elements is its own. Axes that follow on from each other in all the layouts are one run. */
export declare function walk(shape: Shape, layouts: readonly Pick<Layout, "strides" | "offset">[], row: Row): void;
export {};
