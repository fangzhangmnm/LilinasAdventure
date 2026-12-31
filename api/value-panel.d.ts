import { type Many } from "./values.ts";
/** One axis or two. `still`: whether what it came from is as it was. `source`: shows the block that this place was written in; says what it found. `take`: puts down a table with these in it. */
export interface Shown {
    value: Many;
    /** Whose it is and when, in words. */
    says: (time: string) => string;
    still: () => boolean;
    source: (at: readonly number[]) => "found" | "whole" | "gone";
    take: (shape: readonly number[], cells: ReadonlyMap<string, number | string>) => void;
}
export declare function closePanel(): void;
/** Something has changed: is it what this was worked out from? */
export declare function lookAgain(): void;
/** As they would be typed into a table; null: that cannot be. One that is complex stays complex, though nothing in it has an i to show: then the first says + 0i. */
export declare function cellsFor(value: Many): Map<string, number | string> | null;
export declare function showValue({ value, says, still, source, take }: Shown, near: DOMRect): void;
