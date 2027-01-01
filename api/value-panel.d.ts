import { type Many } from "./values.ts";
/** As many numbers can be put into a table by hand or taken into one: each of them is a block. */
export declare const MOST_TAKEN = 256;
/** What is put down as a table: its size, by the name of the place what is typed there, and what is in all other places if that is not 0. */
export interface Taken {
    shape: readonly number[];
    cells: ReadonlyMap<string, number | string>;
    fill?: number | string;
}
/** One axis or more. `still`: whether what it came from is as it was. `source`: shows the block that this place was written in, or without a place the one for all of them; says what it found. `take`: puts down a table with these in it. */
export interface Shown {
    value: Many;
    /** Whose it is and when, in words. */
    says: (time: string) => string;
    /** When it was worked out, if that is not now. */
    then?: Date;
    still: () => boolean;
    source: (at: readonly number[] | null) => "found" | "whole" | "gone";
    take: (taken: Taken) => void;
}
export declare function closePanel(): void;
/** Something has changed: is it what this was worked out from? */
export declare function lookAgain(): void;
/** As they would be typed into a table; null: that cannot be. Of a large one only what is different from what most places have. One that is complex stays complex, though nothing in it has an i to show: then the first says + 0i. */
export declare function takenFrom(value: Many): Taken | null;
export declare function showValue({ value, says, then, still, source, take }: Shown, near: DOMRect): void;
