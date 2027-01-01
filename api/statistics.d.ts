/** `less`: 0 divides by how many there are, 1 by one less. */
export declare function summary(all: readonly number[], less: 0 | 1): {
    mean: number;
    std: number;
    count: number;
    sum: number;
    max: number;
    min: number;
};
/** y = A + B x, A + B x + C x², A + B ln x, A e^(B x), A Bˣ, A xᴮ, A + B / x. The names are written in files. */
export declare const MODELS: readonly ["line", "quadratic", "logarithmic", "exponential", "power_of_b", "power", "inverse"];
export type Model = (typeof MODELS)[number];
export interface Fit {
    a: number;
    b: number;
    c: number;
    r2: number;
}
/** Why there is none. */
export type Unfit = "fewPoints" | "logOfThese" | "zeroBelow";
export declare function unfitOf(x: readonly number[], y: readonly number[], model: Model, direct: boolean): Unfit | null;
/** `direct`: for the three with a power in them, the curve that y itself is nearest to, and R² is of y; otherwise of ln y, and so is R². */
export declare function fitted(x: readonly number[], y: readonly number[], model: Model, direct: boolean): Fit | null;
export declare function estimate({ a, b, c }: Fit, model: Model, x: number): number;
