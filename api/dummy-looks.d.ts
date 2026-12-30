/** Everything is white, and about 20 units high; `c` is what shows through, the colour it stands on. (x, m) is the middle. */
type Draw = (x: number, m: number, c: string) => string;
/** `animal`: a number from 1. `spot`: how many around it have the same name, from 0. */
export type Mark = {
    animal: number;
} | {
    spot: number;
};
/** In the order of T.animals. */
export declare const ANIMALS: readonly Draw[];
/** From the outside in; what is further in than that has the last one. */
export declare const SPOTS: readonly Draw[];
/** Which of the animals a number is. After the last one it begins again. */
export declare const animalOf: (n: number) => number;
export declare const drawingOf: (mark: Mark) => Draw;
/** The number for a new one: the least that none of the others has. */
export declare function freeNumber(taken: ReadonlySet<number>): number;
export {};
