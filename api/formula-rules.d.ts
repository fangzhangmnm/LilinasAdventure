/** Which sockets are written small, and with them all that is in there. */
export declare const SMALL: Readonly<Record<string, readonly string[]>>;
/** A name that ends in _ stands for all that begin like it. `fn`: what is picked on it, if its type says too little. */
export declare const isSmall: (type: string, input: string, fn?: unknown) => boolean;
/** How firmly a value holds together, from a comparison to something that is closed by its own signs. */
export declare const HOLDS: Readonly<Record<string, number>>;
/** Functions with a name that goes in front of what it is of without brackets, as in a textbook: sin x, ln x. Every other one has them: Γ(x), erf(x), exp(x). */
export declare const WITHOUT: ReadonlySet<string>;
/** Of those with several values: what they are called in a formula, if it is not the name in calc.ts. */
export declare const CALLED: Readonly<Record<string, string>>;
/** What a socket asks for: less than that is put in brackets. Those that are not here stand apart from everything, as what is over a line does. */
export declare const ASKS: Readonly<Record<string, Readonly<Record<string, number>>>>;
/** Units of the workspace. Normal and small: the letters, the height of a line of them. */
/** What a convention that is not the usual one leaves on a block: one letter, lower, and nothing where it is the usual one (HABITS in project.ts). Written out it is in the sheet of the block (options.ts) and in the list that opens at the letter.
    F: the order of Fortran, as in NumPy. C: Condon and Shortley. R: Racah. T: transposed and no more. s: the standard deviation of a sample. D: fitted directly. ∞: the largest is 1, the norm of that name. */
export declare const HABIT_LETTERS: Readonly<Record<string, Readonly<Record<string, string>>>>;
export declare const LETTER: readonly [22, 15], LINE: readonly [28, 20];
export declare const FAMILY = "\"STIX Two Text\", \"Times New Roman\", Times, serif";
/** On both sides of a number or a name, of a word, of a sign between two values. */
export declare const PAD = 2, WORD = 4, SIGN = 5;
/** Around a value that has others in it: so much of its layer is seen. */
export declare const EDGE = 2;
/** Around what stands by itself on the ground or in an ordinary block: there is a line inside its edge, and a finger takes hold of it there. `high`: at least as high as any other value. */
export declare const SHEET: {
    readonly side: 9;
    readonly top: 5;
    readonly high: 40;
};
/** What is no layer to the eye: where its parts stand says enough. */
export declare const FLAT: ReadonlySet<string>;
/** From the axis at their left end. */
export declare const SUM = "m 24 -10 v -6 h -24 l 13 16 l -13 16 h 24 v -6", PRODUCT = "m 0 -16 h 26 m -22 0 v 32 m 18 0 v -32";
export declare const INTEGRAL = "m 20 -20 c -1 -8 -8 -8 -10 1 l -4 38 c -2 9 -7 9 -8 1";
