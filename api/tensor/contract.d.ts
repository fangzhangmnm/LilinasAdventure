import { type Value } from "./tensor.ts";
/** The name of a leg: a text, a number, an object. Two are the same leg when they are the same as keys of a Map. */
export type Leg = unknown;
export interface Term {
    readonly value: Value; /** One for each axis of the value. */
    readonly legs: readonly Leg[];
}
/** The network as a whole: legs of the same name joined, and those of the answer in the order asked for. A leg twice on one tensor: only where both indices are
    equal. A leg on three tensors, or on two and in the answer as well: the same index in all of them. No terms: 1.
    Which two go together first changes how long it takes, and the last digits, and nothing else: here always the two that leave the least behind. */
export declare function contract(terms: readonly Term[], answer: readonly Leg[]): Value;
/** Rows of a times columns of b, over the last two axes; the axes in front of these stretch as everywhere. A single axis is a vector: a row on the left, a
    column on the right, and gone from the answer. As @ in NumPy. */
export declare function matmul(a: Value, b: Value): Value;
/** a₀b₀ + a₁b₁ + … along the last axis, with nothing conjugated. The name is that of BLAS. */
export declare function dotu(a: Value, b: Value): Value;
/** ⟨a|b⟩ along the last axis: the left one is conjugated, as in Julia, so that a with itself is its length squared. Of real ones the same as `dotu`. */
export declare const dot: (a: Value, b: Value) => Value;
/** At right angles to both, by the right-hand rule: x × y = z. Along the last axis, which is 3 long; those in front stretch, so a whole field of vectors goes
    with one. */
export declare function cross(a: Value, b: Value): Value;
/** In the plane: a₀b₁ - a₁b₀, one number for each pair of vectors, the z of the cross product in space. With x to the right and y up it is above 0 when b lies to
    the left of a, below 0 to the right, 0 when they are on one line; its size is the area between them. */
export declare function cross2(a: Value, b: Value): Value;
/** Every element of a with every element of b: the axes of a, then those of b. */
export declare function outer(a: Value, b: Value): Value;
/** The same of two matrices, as one matrix: b written out in the place of each element of a, times that element. Of two vectors, one vector. */
export declare function kron(a: Value, b: Value): Value;
/** The sum down the diagonal of the last two axes. */
export declare function trace(x: Value): Value;
