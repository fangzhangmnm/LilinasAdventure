import { type Value as Numeric } from "./tensor/index.ts";
/** What a block that takes one thing asks it to be, said when it is not: rows and columns; as many rows as columns; anything but a single number. */
export type Asked = "matrix" | "square" | "axes";
/** Why one of them has no result although the shapes are right: its determinant is 0; it is 0 long. */
export type Lost = "singular" | "directionless";
/** What is to be known of an answer that stands: the least change in what was given would make another one of it; there are fewer directions than columns. */
export type Unsure = "nearlySingular" | "defective";
/** `axes`: what has axes is welcome as well. */
interface How {
    run: (...x: Numeric[]) => Numeric;
    axes: boolean;
    asks?: Asked;
    lost?: Lost;
    unsure?: (x: readonly Numeric[], y: Numeric) => Unsure | null;
}
/** The products of vectors and matrices. */
export declare const PRODUCTS: Readonly<Record<string, How>>;
/** What is asked of a matrix, or a vector, as a whole. */
export declare const LINEAR: Readonly<Record<string, How>>;
/** Of each number by itself. */
export declare const PARTS: Readonly<Record<string, How>>;
export declare const manyOf: (type: string, fn?: unknown) => How | undefined;
/** An angle the way a menu RANGE says. */
export declare const ranged: (v: number, range: string) => number;
export declare function withHabits(type: string, is: (field: string) => string): How | undefined;
/** What a block with several outputs (outputs.ts) makes of the numbers in its sockets, `takes`, in order: as many as it has outputs, in that order. `is`: what is picked in a menu of it. */
export interface Together {
    takes: readonly string[];
    asks?: Asked;
    axes?: false;
    lost?: Lost;
    run: (x: readonly Numeric[], is: (field: string) => string) => readonly Numeric[];
    unsure?: (x: readonly Numeric[], y: readonly Numeric[]) => Unsure | null;
}
export declare const TOGETHER: Map<string, Together>;
/** The numbers of x as they are in another shape: along rows, the last axis fastest, or along columns, the first one fastest. */
export declare function reshaped(x: Numeric, shape: readonly number[], byColumns: boolean): Numeric;
/** Whether something in it has no value. */
export declare const hasNaN: (x: Numeric) => boolean;
export {};
