import { type Scalar, type Value } from "./tensor/index.ts";
interface Found {
    real: number[]; /** As many as its degree. */
    all: Scalar[];
}
/** Of the second or the third degree, by as many coefficients, the highest power first. Empty where one of them is no number, or nothing has an x in it. */
export declare function rootsOf(coefficients: readonly number[]): Found;
/** Every root of a polynomial of any degree, as often as it is there. `coefficients`: the highest power first. Null: nothing in it has an x. */
export declare function polynomialRoots(coefficients: readonly Scalar[]): Value | null;
export {};
