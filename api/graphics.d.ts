/** Up from 0 to `length` and down again, over and over; fractions stay. As Mathf.PingPong of Unity and pingpong of Godot; with a length of 0 it is 0, as in the latter. */
export declare function pingpong(x: number, length: number): number;
/** From the range a…b to the range c…d, in proportion, and further on outside of it: Remap of Shader Graph, remap of Godot, efit of Houdini. Both ends come out exactly. */
export declare function remap(x: number, a: number, b: number, c: number, d: number): number;
/** The same, and no further than its ends: fit of Houdini, Map Range Clamped of Unreal. Either range may run downwards. */
export declare function remapClamped(x: number, a: number, b: number, c: number, d: number): number;
/** From 0 to 1, slow at first. `both`: for the one that is slow at both ends, where two of them are a little different. */
declare const EASE_IN: {
    sine: (x: number) => number;
    quad: (x: number) => number;
    cubic: (x: number) => number;
    quart: (x: number) => number;
    quint: (x: number) => number;
    expo: (x: number) => number;
    circ: (x: number) => number;
    back: (x: number, both: boolean) => number;
    bounce: (x: number) => number;
    elastic: (x: number, both: boolean) => number;
};
export declare const EASES: (keyof typeof EASE_IN)[];
export declare const EASE_WAYS: readonly ["in", "out", "inout"];
/** What is before the beginning is the beginning, and what is after the end is the end. */
export declare function ease(shape: keyof typeof EASE_IN, way: (typeof EASE_WAYS)[number], x: number): number;
/** The plane z = 0 of his noise in three dimensions. From -1 to 1, and 0 wherever x and y are both whole. It begins again after 256. */
export declare function perlin(x: number, y: number): number;
export declare const MOST_LAYERS = 64;
/** Fractional Brownian motion: each layer is twice as fine as the one before and 2^-h times as high, h being the Hurst exponent. All of it is divided by the sum of the heights, so it stays
    within -1 and 1. One layer is `perlin`. No result for less than one layer, or for more than there can be anything in: the 64th is too fine for numbers this long. */
export declare function noise(x: number, y: number, layers: number, h: number): number;
export {};
