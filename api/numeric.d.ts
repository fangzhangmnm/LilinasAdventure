/** How many times b goes into a, rounded down: with mod it makes a whole again, a = b × quotient + mod. */
export declare function quotient(a: number, b: number): number;
export declare function gcd(a: number, b: number): number;
export declare const lcm: (a: number, b: number) => number;
/** Half goes up, as with op_round. By way of the digits as they are written: 1.005 to two places is 1.01. */
export declare function roundTo(x: number, places: number): number;
/** n × (n − by) × (n − 2 by) … down to what is left above 0. */
export declare function factorial(n: number, by: number): number;
export declare function permutations(n: number, r: number): number;
export declare function combinations(n: number, r: number): number;
export declare const BITS: {
    and: (a: number, b: number) => number;
    or: (a: number, b: number) => number;
    xor: (a: number, b: number) => number;
    xnor: (a: number, b: number) => number;
};
export declare const bitNot: (a: number) => number;
/** A minus sign for a negative one, not its bits. */
export declare const toBase: (x: number, base: number) => string | number;
export declare function fromBase(text: string, base: number): number;
/** Degrees, minutes and seconds; a minus sign on the degrees is for all three. */
export declare const fromDms: (d: number, m: number, s: number) => number;
/** To a hundredth of a second. */
export declare function toDms(x: number): string | number;
export declare const erf: (x: number) => number;
export declare function erfc(x: number): number;
/** The area under the standard normal curve: up to t, between 0 and t, from t on. */
export declare const NORMAL: {
    P: (t: number) => number;
    Q: (t: number) => number;
    R: (t: number) => number;
};
export declare function gamma(x: number): number;
export declare function beta(a: number, b: number): number;
/** The Bessel function of the first kind Jn(x), for a whole n: Bessel's own integral, which adding up at even steps gives to the last digits. */
export declare function besselJ(n: number, x: number): number;
/** What there is more than one habit for. `signed`: with (-1)^m for m above 0, and for the real ones below it as well, as in SciPy and quantum mechanics (Condon and Shortley); computer graphics goes without.
    `norm`: what its square comes to over the whole sphere: 1, 4π, or 4π / (2l + 1), which is that of Racah and Schmidt, and is 1 at the pole for m = 0. */
export interface HarmonicHabits {
    signed: boolean;
    norm: "one" | "fourPi" | "racah";
}
/** The real spherical harmonic: with cos mφ for m above 0 and sin |m|φ below. θ from the z axis, φ around it, radians. */
export declare function realHarmonic(l: number, m: number, theta: number, phi: number, how: HarmonicHabits): number;
/** The complex one, with e^(imφ), its real part and its imaginary one. */
export declare function complexHarmonic(l: number, m: number, theta: number, phi: number, how: HarmonicHabits): [number, number];
/** The spherical harmonic of spin weight s, its real part and its imaginary one: of s = 0 the complex one, and ð takes it from s to s + 1 (Newman and Penrose 1966, Goldberg and others 1967).
    `minus`: whether ð = -(∂θ + …), as it is there and with gravitational waves, or without that sign: then those of odd s are the other way round. */
export declare function spinHarmonic(s: number, l: number, m: number, theta: number, phi: number, how: HarmonicHabits, minus: boolean): [number, number];
type F = (x: number) => number;
/** So many numbers for one, always as many: the places of a vector, the two parts of a complex number. Each of them is as close as it would be alone. */
export type Several = (x: number) => ArrayLike<number>;
export declare function integrals(f: Several, from: number, to: number, unsure?: () => void): Float64Array;
export declare function integral(f: F, from: number, to: number, unsure?: () => void): number;
/** How far off a number is beside its size: one that is reckoned, and one that is itself a slope, an area or a root of something else. */
export declare const SHARP: number, ROUGH: number;
/** From two points on each side: first very near for the size of x, then farther out, as long as that takes away noise and nothing else. `off`: how much of that is in what f gives, asked after f was. */
export declare function derivatives(f: Several, x: number, off?: () => number): Float64Array;
export declare const derivative: (f: F, x: number) => number;
type Many = (x: readonly number[]) => ArrayLike<number>;
type Over = (slopes: readonly (readonly number[])[], left: ArrayLike<number>) => ArrayLike<number>;
/** Where all that f gives is 0; null: none was found. There may be others. f takes and gives as many numbers. `over`: the step that the slopes, one row for each of them by one x after the other,
    say for what is left. First by Newton's way from `start`. When that leads nowhere: of one number, out from `start` on both sides until the sign changes, and in between; of several, by the same way
    with steps so short that less is left each time. */
export declare function zeros(f: Many, start: readonly number[], over: Over, off?: () => number): number[] | null;
export declare const solve: (f: F, start: number) => number;
/** Whether they are the same but for the last half of their digits: Julia's isapprox, with what it starts from. Measured by the larger of the two alone,
    so that a very small number is not taken for 0. */
export declare const isApprox: (a: number, b: number) => boolean;
export {};
