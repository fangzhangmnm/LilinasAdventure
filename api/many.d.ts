import { type Value as Numeric } from "./tensor/index.ts";
import { type Unfit } from "./statistics.ts";
/** What a block that takes one thing asks it to be, said when it is not: rows and columns; as many rows as columns; anything but a single number; for a power,
    one matrix, above or below, and one number; numbers in a row; two rows, one as long as the other. */
export type Asked = "matrix" | "square" | "axes" | "power" | "onePower" | "row" | "twoRows";
/** Why one of them has no result although the shapes are right: its determinant is 0; it is 0 long; there is no such root of it; there is no logarithm of it.
    Or of numbers: there are fewer roots than asked for; nothing in it has an x; no curve of that kind goes with these. */
export type Lost = "singular" | "directionless" | "rootless" | "logless" | "fewRoots" | "noUnknown" | Unfit;
/** What is to be known of an answer that stands: the least change in what was given would make another one of it; there are fewer directions than columns. */
export type Unsure = "nearlySingular" | "defective";
/** `axes`: what has axes is welcome as well. `real`: nothing complex is. */
interface How {
    run: (...x: Numeric[]) => Numeric;
    axes: boolean;
    real?: true;
    asks?: Asked | ((x: readonly Numeric[]) => Asked);
    lost?: Lost | ((x: readonly Numeric[]) => Lost | undefined);
    unsure?: (x: readonly Numeric[], y: Numeric) => Unsure | null;
}
/** The products of vectors and matrices. */
export declare const PRODUCTS: Readonly<Record<string, How>>;
/** What is asked of a matrix, or a vector, as a whole. */
export declare const LINEAR: Readonly<Record<string, How>>;
/** Of each number by itself. */
export declare const PARTS: Readonly<Record<string, How>>;
/** A function of the matrix as a whole, by the names of SciPy. That of exp is a block of its own, op_expm. */
export declare const MATRIX_FNS: Readonly<Record<string, How>>;
export declare function manyOf(type: string, fn?: unknown): How | undefined;
/** All of them together, or multiplied one after the other, the first on the left; two that have axes as matrices, as prod does in Julia. */
export declare const joined: (add_: boolean, all: Numeric, next: Numeric) => Numeric;
/** Whether every number in it is whole, or none. */
export declare const isWhole: (x: Numeric) => boolean;
/** An angle the way a menu RANGE says. */
export declare const ranged: (v: number, range: string) => number;
export declare function withHabits(type: string, is: (field: string) => string): How | undefined;
/** What a block with several outputs (outputs.ts) makes of the numbers in its sockets, `takes`, in order: as many as it has outputs, in that order. `is`: what is picked in a menu of it. */
/** `lists`: a list is as good as a vector. */
export interface Together {
    takes: readonly string[];
    asks?: Asked;
    axes?: false;
    real?: true;
    lists?: true;
    lost?: Lost | ((x: readonly Numeric[], is: (field: string) => string) => Lost | null);
    run: (x: readonly Numeric[], is: (field: string) => string) => readonly Numeric[];
    unsure?: (x: readonly Numeric[], y: readonly Numeric[]) => Unsure | null;
}
export declare const TOGETHER: Map<string, Together>;
/** The numbers of x as they are in another shape: along rows, the last axis fastest, or along columns, the first one fastest. */
export declare function reshaped(x: Numeric, shape: readonly number[], byColumns: boolean): Numeric;
/** Whether something in it has no value. */
export declare const hasNaN: (x: Numeric) => boolean;
export {};
