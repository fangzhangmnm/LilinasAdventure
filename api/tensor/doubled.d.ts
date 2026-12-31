/** High and low. */
export type Pair = readonly [number, number];
/** Exactly a times b. */
export declare function product(a: number, b: number): Pair;
export declare function plus(a: Pair, b: Pair): Pair;
export declare const minus: (a: Pair, b: Pair) => Pair;
/** By an ordinary number. */
export declare function times(a: Pair, b: number): Pair;
