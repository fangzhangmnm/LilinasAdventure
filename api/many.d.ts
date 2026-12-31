import { type Value as Numeric } from "./tensor/index.ts";
/** `axes`: what has axes is welcome as well. */
interface How {
    run: (...x: Numeric[]) => Numeric;
    axes: boolean;
}
/** The products of vectors and matrices. */
export declare const PRODUCTS: Readonly<Record<string, How>>;
export declare const manyOf: (type: string, fn?: unknown) => How | undefined;
/** Whether something in it has no value. */
export declare const hasNaN: (x: Numeric) => boolean;
export {};
